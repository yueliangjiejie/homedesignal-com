// Only local D1. No credentials, checkout or live inference.
import assert from "node:assert/strict";
import { getPlatformProxy } from "wrangler";
import { readFileSync, readdirSync } from "node:fs";
import { handleApi } from "../backend/api.mjs";
import sharp from "sharp";

const proxy = await getPlatformProxy({ environment: "preview", remoteBindings: false, persist: false, envFiles: [] });
try {
  const db = proxy.env.DB;
  for (const file of readdirSync("migrations").sort()) {
    const sql = readFileSync("migrations/" + file, "utf8").replace(/--[^\n]*/g, "").replace(/\s+/g, " ");
    await db.exec(sql);
  }
  await db.exec("INSERT INTO users_sessions VALUES ('test','owner','test@example.org',NULL,'2026','2999-01-01')");
  await db.exec("INSERT INTO orders_plans VALUES ('test','owner','pro','subscription','paid','test',NULL,15,1,'2026-01','2026','2026')");
  const photo = await sharp("public/brand/lounge.webp").resize(512,384).jpeg().toBuffer();
  const image = (await sharp(photo).flop().jpeg().toBuffer()).toString("base64");
  let calls = 0, fail = true;
  const AI = { async run(model, { multipart }) {
    calls++;
    const form = await new Response(multipart.body, { headers: { "Content-Type": multipart.contentType } }).formData();
    assert.match(model, /flux-2-klein/);
    assert.equal(form.get("input_image_0").size, photo.length);
    assert.match(form.get("prompt"), /oak table/);
    assert.match(form.get("prompt"), /lower left/);
    if (fail) throw new Error("forced failure");
    return { image };
  }};
  const input = { photo_base64: photo.toString("base64"), mime_type:"image/jpeg", width:512,height:384,
    capability:"interior", room:"living room", style:"warm-minimal", scope:"refresh", focus:"lower left", instructions:"Keep the oak table",
    consent:true, provider:"Cloudflare Workers AI", requestId:crypto.randomUUID() };
  function post(patch={}, cookie="shipsite_session=test") {
    return handleApi(new Request("https://example.org/api/render/cloud", { method:"POST",
      headers: { cookie, "Content-Type":"application/json" }, body:JSON.stringify({...input,...patch}) }), { DB:db, AI });
  }
  assert.equal((await post({}, "")).status,401);
  assert.equal((await post({consent:false})).status,400);
  assert.equal((await post({photo_base64:"not-an-image"})).status,400);
  assert.equal((await post({capability:"exterior"})).status,400);
  assert.equal((await post({provider:"Replicate"})).status,412);
  assert.equal((await post({focus:"unknown"})).status,400);
  assert.equal(calls,0);
  assert.equal((await post()).status,502);
  fail = false;
  const id = crypto.randomUUID();
  const results = await Promise.all([post({requestId:id}),post({requestId:id}),post({requestId:crypto.randomUUID()})]);
  assert.equal(results.filter(r=>r.ok).length,1);
  assert.equal((await results.find(r=>r.ok).json()).creditsRemaining,0);
  assert.equal((await post({requestId:crypto.randomUUID()})).status,429);
  assert.equal(calls,2);
  assert.equal((await db.prepare("SELECT used FROM usage_counters").first()).used,1);
  console.log("PASS auth, consent, invalid photo, wrong scene, failure release, retry, duplicate and competing requests");
} finally { await proxy.dispose(); }
