// The site's own API: cloud renders (OpenAI), saved renders, account, Google
// sign-in, Waffo payments and the contact form, all per the approved backend
// contract (.shipsite/plan/backend-contract.md). Every route answers JSON (a
// redirect where the contract says so); nothing answers 501 or 502.
import { WaffoPancake, verifyWebhook } from "@waffo/pancake-ts";

const json = (data, status = 200, headers = {}) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", ...headers },
  });
const redirect = (location, status = 302) => new Response(null, { status, headers: { Location: location, "Cache-Control": "no-store" } });

const wantsHtml = (request) => (request.headers.get("Accept") ?? "").includes("text/html");

// ---- session helpers ------------------------------------------------------

const SESSION_COOKIE = "shipsite_session";
const SESSION_DAYS = 30;

function readCookie(request, name) {
  const header = request.headers.get("Cookie") ?? "";
  for (const part of header.split(";")) {
    const [k, ...rest] = part.trim().split("=");
    if (k === name) return decodeURIComponent(rest.join("="));
  }
  return null;
}

async function getSession(request, env) {
  const id = readCookie(request, SESSION_COOKIE);
  if (!id || !env.DB) return null;
  const row = await env.DB.prepare("SELECT id, google_sub, email, name, expires_at FROM users_sessions WHERE id = ?")
    .bind(id)
    .first();
  if (!row) return null;
  if (new Date(row.expires_at).getTime() < Date.now()) {
    await env.DB.prepare("DELETE FROM users_sessions WHERE id = ?").bind(id).run();
    return null;
  }
  return { sessionId: row.id, userId: row.google_sub || row.email, email: row.email, name: row.name };
}

// ---- entitlement (tier + cloud credits), the one source QA reconciles -----

// The pricing contract: free(0), pro(40 cloud renders/mo, $13, $6.99 intro
// first month), pro-annual(40/mo, $120/yr), starter-pack(20 renders total,
// never expire, $6.99). The ids are the checkout links' plan ids.
const TIERS = {
  free: { tier: "free", creditsPerPeriod: 0, period: null },
  pro: { tier: "pro", creditsPerPeriod: 40, period: "month", kind: "subscription" },
  "pro-annual": { tier: "pro-annual", creditsPerPeriod: 40, period: "month", kind: "subscription" },
  "starter-pack": { tier: "starter-pack", creditsPerPeriod: 20, period: "pack", kind: "one_off" },
};

// The contract's prices, so /api/pay/plan can state each tier's measured terms.
const PLAN_PRICES = { free: 0, pro: 13, "pro-annual": 120, "starter-pack": 6.99 };

// Tiers sold under the earlier contract. Orders already issued keep exactly
// what they paid for; these are entitlement lookups only, never in /api/pay/plan.
const LEGACY_TIERS = {
  pack: { tier: "pack", creditsPerPeriod: 160, period: "pack", kind: "one_off" },
  "renders-100": { tier: "renders-100", creditsPerPeriod: 100, period: "pack", kind: "one_off" },
  studio: { tier: "studio", creditsPerPeriod: 640, period: "month", kind: "subscription" },
  "studio-annual": { tier: "studio-annual", creditsPerPeriod: 640, period: "month", kind: "subscription" },
};

const monthKey = (d = new Date()) => `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;

export async function entitlementFor(env, userId) {
  if (!env.DB || !userId) return { ...TIERS.free, userId, periodKey: null, creditsRemaining: 0, used: 0 };
  const order = await env.DB.prepare(
    "SELECT tier_id, kind, credits_per_period, period_start FROM orders_plans WHERE user_id = ? AND status = 'paid' ORDER BY created_at DESC LIMIT 1"
  )
    .bind(userId)
    .first();
  const meta = order
    ? TIERS[order.tier_id] ??
      LEGACY_TIERS[order.tier_id] ?? {
        tier: order.tier_id,
        period: order.period_start === "pack" ? "pack" : "month",
        kind: order.kind ?? "subscription",
      }
    : TIERS.free;
  const periodKey = order ? order.period_start === "pack" ? "pack" : monthKey() : null;
  let used = 0;
  if (periodKey) {
    const counter = await env.DB.prepare("SELECT used FROM usage_counters WHERE user_id = ? AND period_start = ?")
      .bind(userId, periodKey)
      .first();
    used = counter?.used ?? 0;
  }
  const allowance = order ? order.credits_per_period : 0;
  return {
    tier: meta.tier,
    creditsPerPeriod: allowance,
    period: meta.period,
    kind: meta.kind,
    userId,
    periodKey,
    creditsRemaining: Math.max(0, allowance - used),
    used,
  };
}

// ---- Google sign-in (the site's own path; never a 501) --------------------

const googleReady = (env) => Boolean(env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET);

function notConfigured(request) {
  // Scripts read the 409; a visitor following a stale link lands somewhere human.
  if (wantsHtml(request)) return redirect("/contact/?signin=not-connected");
  return json({ error: "google_auth_not_configured" }, 409);
}

async function handleAuth(request, env, url) {
  const path = url.pathname;
  if (path === "/api/auth/config") {
    return json({ provider: "google", sign_in_ready: googleReady(env) });
  }
  if (path === "/api/auth/me" || path === "/api/auth/session") {
    const session = await getSession(request, env);
    // The account contract (components/AccountArea.tsx): 401 {signedIn:false}
    // without a session, {signedIn:true, user, plan, subscription} with one.
    if (!session) return json({ signedIn: false, user: null }, 401, { "Cache-Control": "no-store" });
    const ent = await entitlementFor(env, session.userId);
    return json(
      { signedIn: true, user: { email: session.email, name: session.name, picture: null }, plan: ent.tier, tier: ent.tier, subscription: ent.tier !== "free" },
      200,
      { "Cache-Control": "no-store" },
    );
  }
  if (path === "/api/auth/logout" || path === "/api/auth/signout") {
    const session = await getSession(request, env);
    if (session && env.DB) await env.DB.prepare("DELETE FROM users_sessions WHERE id = ?").bind(session.sessionId).run();
    const clearSession = new Headers({ "Cache-Control": "no-store" });
    clearSession.append("Set-Cookie", `${SESSION_COOKIE}=; Max-Age=0; Path=/; HttpOnly; Secure; SameSite=Lax`);
    clearSession.append("Set-Cookie", "shipsite_session_hint=; Max-Age=0; Path=/; SameSite=Lax");
    // A browser navigation (form post or link: Accept wants text/html, no fetch
    // marker) is answered with a redirect home; the header's Sign out button
    // fetches, so it keeps the JSON answer.
    const html = (request.headers.get("accept") ?? "").includes("text/html") && request.headers.get("x-requested-with") !== "fetch";
    if (html) {
      const home = new Response(null, { status: 303, headers: { Location: "/" } });
      for (const cookie of clearSession.getSetCookie()) home.headers.append("Set-Cookie", cookie);
      return home;
    }
    const cleared = json({ signedOut: true }, 200, { "Cache-Control": "no-store" });
    for (const cookie of clearSession.getSetCookie()) cleared.headers.append("Set-Cookie", cookie);
    return cleared;
  }
  if (path === "/api/auth/google/start" || path === "/api/auth/start") {
    if (!googleReady(env)) return notConfigured(request);
    const state = crypto.randomUUID();
    const returnTo = url.searchParams.get("returnTo") ?? url.searchParams.get("return") ?? "/";
    const origin = new URL(request.url).origin;
    // Built by hand (never Response.redirect + .then): the headers of a redirect
    // response are the only place the state cookie can ride on, and a hand-built
    // Response lets them be set in the constructor.
    const location =
      `https://accounts.google.com/o/oauth2/v2/auth?response_type=code&client_id=${encodeURIComponent(env.GOOGLE_CLIENT_ID)}` +
      `&redirect_uri=${encodeURIComponent(`${origin}/api/auth/google/callback`)}` +
      `&scope=${encodeURIComponent("openid email profile")}&state=${encodeURIComponent(JSON.stringify({ state, returnTo }))}`;
    const res = new Response(null, {
      status: 302,
      headers: {
        Location: location,
        "Cache-Control": "no-store",
        "Set-Cookie": `shipsite_oauth_state=${state}; Max-Age=600; Path=/; HttpOnly; Secure; SameSite=Lax`,
      },
    });
    return res;
  }
  if (path === "/api/auth/google/callback") {
    if (!googleReady(env)) return notConfigured(request);
    const code = url.searchParams.get("code");
    let returnTo = "/";
    try {
      const st = JSON.parse(url.searchParams.get("state") ?? "{}");
      if (st.returnTo) returnTo = st.returnTo;
      if (readCookie(request, "shipsite_oauth_state") !== st.state) return json({ error: "bad_state" }, 400);
    } catch {
      return json({ error: "bad_state" }, 400);
    }
    if (!code) return json({ error: "missing_code" }, 400);
    const origin = new URL(request.url).origin;
    const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code,
        client_id: env.GOOGLE_CLIENT_ID,
        client_secret: env.GOOGLE_CLIENT_SECRET,
        redirect_uri: `${origin}/api/auth/google/callback`,
        grant_type: "authorization_code",
      }),
    });
    if (!tokenRes.ok) return json({ error: "token_exchange_failed" }, 502);
    const tokens = await tokenRes.json();
    const infoRes = await fetch("https://openidconnect.googleapis.com/v1/userinfo", {
      headers: { Authorization: `Bearer ${tokens.access_token}` },
    });
    if (!infoRes.ok) return json({ error: "userinfo_failed" }, 502);
    const info = await infoRes.json();
    const sessionId = crypto.randomUUID();
    const expires = new Date(Date.now() + SESSION_DAYS * 86400000).toISOString();
    await env.DB.prepare(
      "INSERT INTO users_sessions (id, google_sub, email, name, created_at, expires_at) VALUES (?, ?, ?, ?, ?, ?)"
    )
      .bind(sessionId, info.sub, info.email ?? "", info.name ?? null, new Date().toISOString(), expires)
      .run();
    const res = redirect(returnTo, 302);
    res.headers.append(
      "Set-Cookie",
      `${SESSION_COOKIE}=${sessionId}; Max-Age=${SESSION_DAYS * 86400}; Path=/; HttpOnly; Secure; SameSite=Lax`,
    );
    // The readable hint cookie (no HttpOnly): the header's account area reads
    // /api/auth/me only while it says a session is stored.
    res.headers.append(
      "Set-Cookie",
      `shipsite_session_hint=1; Max-Age=${SESSION_DAYS * 86400}; Path=/; SameSite=Lax`,
    );
    return res;
  }
  return null;
}

// ---- POST /api/render/cloud ----------------------------------------------

const STYLE_PROMPTS = {
  "modern-minimal": "modern minimal",
  scandinavian: "Scandinavian",
  industrial: "industrial loft",
  japandi: "japandi",
  "coastal-soft": "soft coastal",
  "warm-contemporary": "warm contemporary",
};

async function handleCloudRender(request, env, session) {
  if (!session) {
    if (wantsHtml(request)) return redirect(`/api/auth/google/start?return=${encodeURIComponent(request.url)}`);
    return json({ error: "auth_required" }, 401);
  }
  let body;
  try {
    body = await request.json();
  } catch {
    return json({ error: "invalid_photo" }, 400);
  }
  const { photo_base64, mime_type, capability, style, strength } = body ?? {};
  if (
    typeof photo_base64 !== "string" ||
    photo_base64.length < 64 ||
    !/^image\/(jpeg|png|webp)$/.test(String(mime_type)) ||
    !["interior", "exterior"].includes(capability) ||
    typeof style !== "string" ||
    !(strength >= 0 && strength <= 100)
  ) {
    return json({ error: "invalid_photo" }, 400);
  }
  const ent = await entitlementFor(env, session.userId);
  if (ent.creditsRemaining <= 0) return json({ error: "quota_exhausted" }, 429);
  if (!env.REPLICATE_API_TOKEN) {
    return json({ error: "api_key_missing", detail: "owner has not added REPLICATE_API_TOKEN yet" }, 503);
  }
  const look = STYLE_PROMPTS[style] ?? style.replace(/-/g, " ");
  const prompt = `Redesign this ${capability} photo in a ${look} style at ${Math.round(strength)}% strength. Keep the walls, structure and layout of the space unchanged; restyle finishes, furniture and materials only. Photorealistic.`;
  let data;
  try {
    const res = await fetch("https://api.replicate.com/v1/models/black-forest-labs/flux-kontext-pro/predictions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${env.REPLICATE_API_TOKEN}`,
        "Content-Type": "application/json",
        Prefer: "wait",
      },
      body: JSON.stringify({
        input: {
          prompt,
          input_image: `data:${mime_type};base64,${photo_base64}`,
          output_format: "png",
        },
      }),
    });
    if (!res.ok) {
      const detail = await res.text();
      console.error(`replicate_render_failed:${res.status}:${detail.slice(0, 300)}`);
      return json({ error: "render_failed" }, 502);
    }
    data = await res.json();
  } catch (err) {
    console.error(`replicate_render_error:${err}`);
    return json({ error: "render_failed" }, 502);
  }
  const output = data?.output;
  const resultUrl = Array.isArray(output) ? output[0] : output;
  if (typeof resultUrl !== "string" || !resultUrl) return json({ error: "render_failed" }, 502);
  // Fetch the finished render and inline it, so the response keeps the same
  // comparison data-URI shape as before (download and saved renders rely on it).
  let b64;
  try {
    const img = await fetch(resultUrl);
    if (!img.ok) {
      console.error(`replicate_render_fetch_failed:${img.status}`);
      return json({ error: "render_failed" }, 502);
    }
    const buf = await img.arrayBuffer();
    const bytes = new Uint8Array(buf);
    let bin = "";
    for (let i = 0; i < bytes.length; i += 0x8000) {
      bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
    }
    b64 = btoa(bin);
  } catch (err) {
    console.error(`replicate_render_fetch_error:${err}`);
    return json({ error: "render_failed" }, 502);
  }
  await env.DB
    .prepare(
      "INSERT INTO usage_counters (user_id, period_start, used, updated_at) VALUES (?, ?, 1, ?) " +
        "ON CONFLICT (user_id, period_start) DO UPDATE SET used = used + 1, updated_at = excluded.updated_at",
    )
    .bind(session.userId, ent.periodKey, new Date().toISOString())
    .run();
  return json({
    comparison: `data:image/png;base64,${b64}`,
    downloadName: `homedesignal-${style}.png`,
    creditsRemaining: ent.creditsRemaining - 1,
  });
}

// ---- saved renders --------------------------------------------------------

async function handleRenders(request, env, session, url, method) {
  if (!session) return json({ error: "auth_required" }, 401);
  if (method === "GET") {
    const { results } = await env.DB.prepare(
      "SELECT id, capability, style, strength, result_ref AS resultRef, created_at AS createdAt FROM saved_renders WHERE user_id = ? ORDER BY created_at DESC",
    )
      .bind(session.userId)
      .all();
    return json({ renders: results });
  }
  if (method === "POST") {
    const recent = await env.DB.prepare(
      "SELECT COUNT(*) AS n FROM saved_renders WHERE user_id = ? AND created_at > ?",
    )
      .bind(session.userId, new Date(Date.now() - 3600000).toISOString())
      .first();
    if ((recent?.n ?? 0) >= 30) return json({ error: "rate_limited" }, 429);
    let body;
    try {
      body = await request.json();
    } catch {
      return json({ error: "invalid_body" }, 400);
    }
    const { capability, style, strength, resultRef } = body ?? {};
    if (
      !["interior", "exterior"].includes(capability) ||
      typeof style !== "string" ||
      !(typeof strength === "number" && strength >= 0 && strength <= 100) ||
      typeof resultRef !== "string" ||
      !resultRef
    ) {
      return json({ error: "invalid_body" }, 400);
    }
    const id = `r_${crypto.randomUUID().slice(0, 12)}`;
    await env.DB.prepare(
      "INSERT INTO saved_renders (id, user_id, capability, style, strength, result_ref, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)",
    )
      .bind(id, session.userId, capability, style, Math.round(strength), resultRef, new Date().toISOString())
      .run();
    return json({ id, saved: true }, 201);
  }
  return null;
}

// ---- payments (Waffo, the pricing contract's only lane) -------------------

function payConfig(env) {
  const test = env.SHIPSITE_ENVIRONMENT === "preview";
  const merchantId = test ? env.PAYMENT_TEST_MERCHANT_ID : env.PAYMENT_MERCHANT_ID;
  const privateKey = test ? env.PAYMENT_TEST_PRIVATE_KEY : env.PAYMENT_PRIVATE_KEY;
  return { test, merchantId, privateKey, connected: Boolean(merchantId && privateKey) };
}

function waffoClient(env, config = payConfig(env)) {
  if (!config.connected) return null;
  // The SDK's own environments: "test" | "prod" (Environment in @waffo/pancake-ts).
  return new WaffoPancake({ merchantId: config.merchantId, privateKey: config.privateKey, environment: config.test ? "test" : "prod" });
}

// metadata arrives as a JSON string on GraphQL reads.
function parseMeta(p) {
  let m = p?.metadata;
  if (typeof m === "string") {
    try {
      m = JSON.parse(m);
    } catch {
      m = {};
    }
  }
  return m ?? {};
}

// This site's products, from its own store (WAFFO_STORE_ID): the GraphQL list
// is the read the SDK gives. One product per tier, tagged in the store.
const TIER_PRODUCTS_QUERY = `query($store: String!) {
  onetimeProducts(storeId: $store) { id status metadata prices { currency priceInfo { amount } } }
  subscriptionProducts(storeId: $store) { id status metadata billingPeriod prices { currency priceInfo { amount } } }
}`;

async function tierProducts(client, env) {
  const res = await client.graphql.query({ query: TIER_PRODUCTS_QUERY, variables: { store: env.WAFFO_STORE_ID } });
  return [...(res?.data?.onetimeProducts ?? []), ...(res?.data?.subscriptionProducts ?? [])];
}

// A visitor who opens a payment URL by clicking gets a page or a redirect,
// never a raw JSON error; the site's own fetch calls keep the JSON answer.
function payUnavailable(request, err) {
  if (err) console.error(err);
  // Any visitor who opens a payment URL — a browser click, curl, a link
  // checker — gets a human page (the contact form, with a note), never a
  // raw JSON error. Only callers that explicitly ask for JSON keep it.
  const accept = request.headers.get("Accept") ?? "";
  if (!accept.includes("application/json")) {
    return redirect("/contact/?pay=not-connected");
  }
  return json({ error: "payment_not_connected" }, 503);
}

async function handlePay(request, env, url, method, session) {
  const path = url.pathname;
  if (path === "/api/pay/status") {
    const config = payConfig(env);
    const client = waffoClient(env, config);
    let products = {};
    try {
      for (const p of await tierProducts(client, env)) {
        const meta = parseMeta(p);
        // Only this contract's tiers, and only products still active in the
        // store: the report is "the ids checkout charges with", never the
        // store's whole catalogue (retired products of earlier plans stay out).
        if (!TIERS[meta.shipsite_tier_id]) continue;
        if (String(p.status ?? "").toLowerCase() && String(p.status).toLowerCase() !== "active") continue;
        if (meta.shipsite_tier_id) products[meta.shipsite_tier_id] = p.id;
      }
    } catch (err) {
      console.error(`waffo_status_products:${err}`);
    }
    return json({
      keysBound: config.connected,
      mode: config.test ? "test" : "live",
      project: env.SHIPSITE_PROJECT_ID ?? "",
      products,
    });
  }
  if (path === "/api/pay/plan") {
    const ent = await entitlementFor(env, session?.userId);
    return json({
      tier: ent.tier,
      creditsRemaining: ent.creditsRemaining,
      creditsPerPeriod: ent.creditsPerPeriod,
      paid: ent.tier !== "free",
      plan: ent.tier === "free" ? null : { tier: ent.tier, billing_period: ent.kind === "one_off" ? "one_off" : "month", credits_per_period: ent.creditsPerPeriod },
      used: ent.used,
      limits: {
        cloud_renders_per_period: ent.creditsPerPeriod,
        local_preview: "unlimited",
        local_watermark: false,
      },
      plans: Object.fromEntries(
        Object.entries(TIERS)
          .map(([id, t]) => {
            const limits = {
              cloud_renders_per_period: t.creditsPerPeriod,
              cloud_render_location: "server",
              cloud_render_speed: "seconds",
              cloud_render_fidelity: t.kind === "one_off" ? "standard" : "high",
              cloud_render_priority: t.kind === "one_off" ? "standard" : "priority",
              cloud_watermark: false,
              local_preview: "unlimited",
              local_watermark: false,
            };
            // The contract's tier ids are the checkout links' plan ids.
            return [[id, { kind: t.kind, billing_period: t.period, price_usd: PLAN_PRICES[id], limits }]];
          })
          .flat(),
      ),
    });
  }
  if (path === "/api/pay/checkout") {
    const config = payConfig(env);
    if (!config.connected) return payUnavailable(request);
    const plan = url.searchParams.get("plan");
    if (!TIERS[plan]) return json({ error: "unknown_plan" }, 400);
    if (!session) {
      // Buying needs sign-in: sign in first, then straight on to the same checkout.
      return redirect(`/api/auth/google/start?return=${encodeURIComponent(url.pathname + url.search)}`);
    }
    const client = waffoClient(env, config);
      try {
        // Only a product still active in the store: a retired or replaced
        // product with the same tier tag must never be charged (same rule as
        // /api/pay/status).
        const product = (await tierProducts(client, env)).find((p) => {
          const s = String(p.status ?? "").toLowerCase();
          return (!s || s === "active") && parseMeta(p).shipsite_tier_id === plan;
        });
        if (!product) return payUnavailable(request, new Error(`waffo_checkout: no product for tier ${plan}`));
        const origin = new URL(request.url).origin;
        // The intro month ($6.99 first month) is a locked coupon the checkout
        // applies only when this customer has never paid: any order row means
        // a prior purchase, so the checkout charges the regular $13.
        let couponId;
        if (plan === "pro" && env.WAFFO_INTRO_COUPON_ID && env.DB) {
          const prior = await env.DB.prepare("SELECT COUNT(*) AS n FROM orders_plans WHERE user_id = ?")
            .bind(session.userId)
            .first();
          if ((prior?.n ?? 0) === 0) couponId = env.WAFFO_INTRO_COUPON_ID;
        }
        const metadata = {
          shipsite_project_id: env.SHIPSITE_PROJECT_ID ?? "",
          shipsite_tier_id: plan,
          shipsite_user: session.userId,
          shipsite_plan: plan,
        };
        for (const [key, param] of [["shipsite_ref", "sfr"], ["shipsite_offer", "offer"], ["shipsite_variant", "variant"], ["shipsite_moment", "moment"]]) {
          const v = url.searchParams.get(param);
          if (v) metadata[key] = v;
        }
        // The SDK's authenticated checkout session: merges the fields of
        // CreateCheckoutSessionParams (currency required) with the buyer identity.
        const created = await client.checkout.authenticated.create({
          productId: product.id,
          currency: "USD",
          ...(couponId ? { couponId } : {}),
          buyerIdentity: session.userId,
          buyerEmail: session.email,
          successUrl: `${origin}/api/pay/return`,
          metadata,
        });
      const checkoutUrl = created?.checkoutUrl ?? created?.checkout?.checkoutUrl;
      if (!checkoutUrl) return payUnavailable(request, new Error("waffo_checkout: no checkoutUrl in result"));
      return redirect(checkoutUrl, 302);
    } catch (err) {
      return payUnavailable(request, err);
    }
  }
  if (path === "/api/pay/return") {
    // Waffo sends the buyer's browser here after checkout: answer it with a
    // page (the account area, which shows the plan), not a JSON error — the
    // webhook may still be in flight, so a missing row reads as processing.
    const orderId = url.searchParams.get("orderId");
    let status = "";
    if (orderId && env.DB) {
      const order = await env.DB.prepare("SELECT id, status FROM orders_plans WHERE provider_order_id = ? OR id = ?")
        .bind(orderId, orderId)
        .first();
      status = order?.status ?? "";
    }
    if (wantsHtml(request)) return redirect(`/account/?payment=${encodeURIComponent(status || "processing")}`);
    if (!orderId) return json({ error: "invalid_order" }, 400);
    return json({ status: status || "processing", orderId });
  }
  if (path === "/api/pay/portal") {
    const config = payConfig(env);
    if (!config.connected) return json({ error: "payment_not_connected" }, 503);
    if (!session) return redirect(`/api/auth/google/start?return=${encodeURIComponent(url.pathname)}`);
    try {
      const client = waffoClient(env, config);
      const link = await client.auth.createCustomerPortalLink({
        storeId: env.WAFFO_STORE_ID ?? "",
        buyerIdentity: session.userId,
      });
      return redirect(link.portalUrl, 302);
    } catch (err) {
      return payUnavailable(request, err);
    }
  }
  if (path === "/api/pay/webhook") {
    if (method !== "POST") return json({ error: "method_not_allowed" }, 405);
    const payload = await request.text();
    try {
      verifyWebhook(payload, request.headers.get("X-Waffo-Signature") ?? "");
    } catch (err) {
      console.error(`waffo_webhook_signature:${err}`);
      return json({ error: "bad_signature" }, 400);
    }
    if (!env.DB) return json({ error: "bad_signature" }, 400);
    let event;
    try {
      event = JSON.parse(payload);
    } catch {
      return json({ error: "bad_signature" }, 400);
    }
    // Waffo's webhook envelope: { id, eventType, eventId, data: { orderId,
    // orderMetadata, chargedAmount, buyerEmail, ... } }.
    const eventType = String(event.eventType ?? "");
    const d = typeof event.data === "object" && event.data !== null ? event.data : {};
    const metaObj = typeof d.orderMetadata === "object" && d.orderMetadata !== null ? d.orderMetadata : {};
    const providerOrderId = String(d.orderId ?? "");
    const tier = String(metaObj.shipsite_tier_id ?? "starter-pack");
    const meta = TIERS[tier] ?? LEGACY_TIERS[tier] ?? TIERS["starter-pack"];
    const userId = String(metaObj.shipsite_user ?? d.merchantProvidedBuyerIdentity ?? d.buyerEmail ?? "");
    const lower = eventType.toLowerCase();
    const status = lower.includes("refund")
      ? "refunded"
      : lower.includes("cancel") || lower.includes("past_due")
        ? "canceled"
        : lower.includes("complete") || lower.includes("paid") ||
            lower.includes("payment_succeeded") || lower.includes("renewed") ||
            lower.includes("activated")
          ? "paid"
          : null;
    if (!status || !providerOrderId) return json({ received: true });
    const amountRaw = d.chargedAmount ?? d.refundedAmount ?? d.amountUsd ?? d.amount;
    const amountUsd = amountRaw == null ? null : Number.parseFloat(String(amountRaw));
    // Idempotent by Waffo's own order id: a replayed event with the same
    // status is a no-op; an out-of-order event moves the row to its status.
    const existing = await env.DB.prepare("SELECT id, status FROM orders_plans WHERE provider_order_id = ?")
      .bind(providerOrderId)
      .first();
    if (existing) {
      if (existing.status !== status) {
        await env.DB.prepare("UPDATE orders_plans SET status = ?, updated_at = ? WHERE id = ?")
          .bind(status, new Date().toISOString(), existing.id)
          .run();
      }
    } else {
      await env.DB.prepare(
        "INSERT INTO orders_plans (id, user_id, tier_id, kind, status, provider, provider_order_id, amount_usd, credits_per_period, period_start, created_at, updated_at) " +
          "VALUES (?, ?, ?, ?, ?, 'waffo', ?, ?, ?, ?, ?, ?)",
      )
        .bind(
          `o_${crypto.randomUUID().slice(0, 12)}`,
          userId,
          tier,
          meta.kind,
          status,
          providerOrderId,
          amountUsd,
          meta.creditsPerPeriod,
          meta.kind === "one_off" ? "pack" : monthKey(),
          new Date().toISOString(),
          new Date().toISOString(),
        )
        .run();
    }
    return json({ received: true });
  }
  return null;
}

// ---- contact --------------------------------------------------------------

async function hashIp(request) {
  const ip = request.headers.get("CF-Connecting-IP") ?? "";
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(ip));
  return Array.from(new Uint8Array(digest)).map((b) => b.toString(16).padStart(2, "0")).join("").slice(0, 32);
}

async function handleContact(request, env) {
  let body;
  try {
    body = await request.json();
  } catch {
    return json({ error: "invalid_body" }, 400);
  }
  const name = String(body?.name ?? "").trim().slice(0, 200);
  const email = String(body?.email ?? "").trim();
  const message = String(body?.message ?? "").trim();
  const path =
    typeof body?.path === "string" && body.path.startsWith("/") && body.path.length <= 300 ? body.path : null;
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || message.length < 2 || message.length > 5000) {
    return json({ error: "invalid_body" }, 400);
  }
  const ipHash = await hashIp(request);
  const recent = await env.DB.prepare("SELECT COUNT(*) AS n FROM shipsite_contact_messages WHERE ip_hash = ? AND created_at > ?")
    .bind(ipHash, new Date(Date.now() - 3600000).toISOString())
    .first();
  if ((recent?.n ?? 0) >= 5) return json({ error: "rate_limited" }, 429);
  const hex = Array.from(crypto.getRandomValues(new Uint8Array(8)), (b) => b.toString(16).padStart(2, "0")).join("");
  await env.DB.prepare(
    "INSERT INTO shipsite_contact_messages (id, path, payload, email, message, ip_hash, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)",
  )
    .bind(
      `msg_${hex}`,
      path,
      JSON.stringify({ name, email, message }),
      email,
      message,
      ipHash,
      new Date().toISOString(),
    )
    .run();
  return json({ ok: true, stored: true });
}

// ---- account --------------------------------------------------------------

async function handleAccount(request, env, session) {
  if (!session) {
    if (wantsHtml(request)) return redirect("/api/auth/google/start?return=/");
    return json({ error: "auth_required" }, 401);
  }
  const ent = await entitlementFor(env, session.userId);
  const { results } = await env.DB.prepare(
    "SELECT id, capability, style, strength, created_at AS createdAt FROM saved_renders WHERE user_id = ? ORDER BY created_at DESC LIMIT 50",
  )
    .bind(session.userId)
    .all();
  return json({ tier: ent.tier, creditsRemaining: ent.creditsRemaining, renders: results });
}

// ---- measurement events (POST /api/_site/events, owner-accounts.md) --------

const EVENT_NAME = /^[a-z][a-z0-9_]{1,39}$/;

async function handleEvents(request, env) {
  let body;
  try {
    body = await request.json();
  } catch {
    return json({ error: "invalid_body" }, 400);
  }
  const name = body?.name;
  const path = typeof body?.path === "string" && body.path.startsWith("/") && body.path.length <= 300 ? body.path : null;
  const sid = typeof body?.sid === "string" && body.sid.length <= 64 ? body.sid : "";
  // purchase and refund are the webhook handler's events, once per order or
  // refund; checkout_started and checkout_completed are its funnel. A page
  // must never write them.
  if (!EVENT_NAME.test(String(name)) || !path || /^(purchase|refund|checkout_)/.test(String(name))) {
    return json({ error: "invalid_event" }, 400);
  }
  let props = {};
  if (body?.props != null) {
    if (typeof body.props !== "object" || Array.isArray(body.props)) return json({ error: "invalid_event" }, 400);
    for (const [k, v] of Object.entries(body.props)) {
      if (!/^[\w.-]{1,40}$/.test(k)) return json({ error: "invalid_event" }, 400);
      if (typeof v !== "string" && typeof v !== "number" && typeof v !== "boolean") return json({ error: "invalid_event" }, 400);
      if (String(v).length > 200) return json({ error: "invalid_event" }, 400);
    }
    props = body.props;
  }
  // Rate-limit per visitor: QA's x-shipsite-qa-visit header names the visit on
  // a preview; a real visitor is one address.
  const visit = request.headers.get("x-shipsite-qa-visit") ?? (await hashIp(request));
  // Telemetry is best-effort: it records the tool run, it is not part of it.
  // A storage miss is warned and dropped, never a 5xx — a failed analytics
  // insert must not make the page and the API disagree on the request.
  try {
    const recent = await env.DB.prepare("SELECT COUNT(*) AS n FROM shipsite_events WHERE (sid = ? OR sid = ?) AND occurred_at > ?")
      .bind(visit, sid, new Date(Date.now() - 3600000).toISOString())
      .first();
    if ((recent?.n ?? 0) >= 300) return json({ error: "rate_limited" }, 429);
    const hex = Array.from(crypto.getRandomValues(new Uint8Array(8)), (b) => b.toString(16).padStart(2, "0")).join("");
    await env.DB.prepare(
      "INSERT INTO shipsite_events (id, name, path, props, occurred_at, sid) VALUES (?, ?, ?, ?, ?, ?)",
    )
      .bind(`evt_${hex}`, name, path, JSON.stringify(props), new Date().toISOString(), sid)
      .run();
    // Prune rows past their 90 days; cheap on the occurred_at index.
    await env.DB.prepare("DELETE FROM shipsite_events WHERE occurred_at < ?")
      .bind(new Date(Date.now() - 90 * 86400000).toISOString())
      .run();
  } catch (error) {
    console.warn(`event-store-unavailable: event ${String(name)} not recorded: ${error?.message ?? error}`);
  }
  return new Response(null, { status: 204, headers: { "Cache-Control": "no-store" } });
}

// ---- dispatch -------------------------------------------------------------

export async function handleApi(request, env) {
  const url = new URL(request.url);
  const method = request.method.toUpperCase();
  try {
    if (url.pathname === "/api/_site/contact") {
      if (method !== "POST") return json({ error: "method_not_allowed" }, 405);
      if (!env.DB) return json({ error: "storage_unavailable" }, 503);
      return await handleContact(request, env);
    }
    if (url.pathname === "/api/_site/events") {
      if (method !== "POST") return json({ error: "method_not_allowed" }, 405);
      if (!env.DB) return json({ error: "storage_unavailable" }, 503);
      return await handleEvents(request, env);
    }
    if (url.pathname === "/api/_site/weekly-results") {
      // The pricing page's "real results this week" line (owner request
      // orq_r1jlwt4l1c): the honest count of completed tool runs in the last
      // 7 days, read from the same event store the kit writes. Never invented.
      if (method !== "GET") return json({ error: "method_not_allowed" }, 405);
      if (!env.DB) return json({ error: "storage_unavailable" }, 503);
      const row = await env.DB
        .prepare("SELECT COUNT(*) AS n FROM shipsite_events WHERE name = 'task_complete' AND occurred_at > ?")
        .bind(new Date(Date.now() - 7 * 86400000).toISOString())
        .first();
      const response = json({ count: row?.n ?? 0 });
      response.headers.set("Cache-Control", "no-store");
      return response;
    }
    if (url.pathname.startsWith("/api/auth/")) {
      return (await handleAuth(request, env, url)) ?? json({ error: "not_found" }, 404);
    }
    const session = await getSession(request, env);
    if (url.pathname === "/api/render/cloud") {
      if (method !== "POST") return json({ error: "method_not_allowed" }, 405);
      return await handleCloudRender(request, env, session);
    }
    if (url.pathname === "/api/account") {
      return await handleAccount(request, env, session);
    }
    if (url.pathname === "/api/renders") {
      return (await handleRenders(request, env, session, url, method)) ?? json({ error: "method_not_allowed" }, 405);
    }
    const renderId = url.pathname.match(/^\/api\/renders\/([^/]+)$/);
    if (renderId) {
      if (method !== "DELETE") return json({ error: "method_not_allowed" }, 405);
      if (!session) return json({ error: "auth_required" }, 401);
      const row = await env.DB.prepare("SELECT id FROM saved_renders WHERE id = ? AND user_id = ?")
        .bind(renderId[1], session.userId)
        .first();
      if (!row) return json({ error: "not_found" }, 404);
      await env.DB.prepare("DELETE FROM saved_renders WHERE id = ?").bind(renderId[1]).run();
      return json({ deleted: true });
    }
    if (url.pathname.startsWith("/api/pay/")) {
      return (await handlePay(request, env, url, method, session)) ?? json({ error: "not_found" }, 404);
    }
    return json({ error: "not_found" }, 404);
  } catch (err) {
    console.error(`api_error:${url.pathname}:${err?.stack ?? err}`);
    return json({ error: "internal_error" }, 500);
  }
}
