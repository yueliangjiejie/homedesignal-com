"use client";

import { useState, type ReactNode } from "react";

/**
 * The pricing plans, on the approved drawing: one screen, columns side by
 * side — the free preview, the subscriptions (Starter recommended, Pro as
 * the anchor, one monthly/yearly toggle switching both; both sets stay in
 * the HTML) and the render packs as a credit ladder (labelled rows with
 * their per-render price; one checkout link that buys the selected size).
 * Starter opens on its $4 first-month intro with the regular $9.99 struck;
 * struck prices are only prices the contract really charges.
 */

export type PlanItem = { title: string; body: string };
export type PlanTable = {
  caption: string;
  columns: string[];
  rows: { cells: string[] }[];
  lastCheckedAt?: string;
};

export type PlansStrings = {
  billingLabel: string;
  billingMonthly: string;
  billingYearly: string;
  billingSave: string;
  recommended: string;
  packsTitle: string;
  perRender: string;
  planCtaFree: string;
  planCtaStarterMonthly: string;
  planCtaStarterYearly: string;
  planCtaProMonthly: string;
  planCtaProYearly: string;
  planCtaPack40: string;
  planCtaPack100: string;
  billingPortal: string;
  tableCheckedNote: string;
};

/** "$4 for your first month…" → big "$4", rest "for your first month…" */
function priceLead(body: string): { big: string; rest: string } {
  const m = body.match(/^\$[\d.]+(?:\s*\/mo)?/);
  if (!m) return { big: "", rest: body };
  return { big: m[0], rest: body.slice(m[0].length).replace(/^\s*/, "") };
}

/** The rest of an intro sentence, with the regular price after "then" struck. */
function withStruck(rest: string): ReactNode {
  const parts = rest.split(/(then \$[\d.]+\/mo)/);
  return parts.map((part, i) =>
    /^then \$[\d.]+\/mo$/.test(part) ? (
      <span key={i}>
        then <s className="plan-strike">{part.slice(5)}</s>
      </span>
    ) : (
      part
    ),
  );
}

/** "$9 once. 40 cloud renders…" → price, credits and the per-render note. */
function packRow(item: PlanItem, perRenderLabel: string) {
  const price = item.body.match(/^\$[\d.]+/)?.[0] ?? "";
  const credits = item.title.match(/\d+/)?.[0] ?? "";
  const per = price && credits ? `$${(Number(price.slice(1)) / Number(credits)).toFixed(2)}` : "";
  return {
    tier: credits === "40" ? "renders-40" : "renders-100",
    credits: credits ? `${credits} renders` : item.title,
    price,
    per: per ? `${per} ${perRenderLabel}` : "",
    body: item.body,
  };
}

function CheckoutLink({
  plan,
  offer,
  label,
  className,
}: {
  plan: string;
  offer?: string;
  label: string;
  className: string;
}) {
  return (
    <a
      className={className}
      href={`/api/pay/checkout?plan=${plan}${offer ? `&offer=${offer}` : ""}`}
      data-shipsite-checkout=""
      data-product={plan}
      data-shipsite-cta=""
      data-shipsite-moment="page"
      data-shipsite-offer={offer ?? plan}
      rel="nofollow"
    >
      {label}
    </a>
  );
}

export function PlansBlock({
  items,
  table,
  strings: t,
}: {
  items: PlanItem[];
  table?: PlanTable;
  strings: PlansStrings;
}) {
  const [yearly, setYearly] = useState(false);
  const [pack, setPack] = useState("renders-100");
  const [free, starter, starterYearly, pro, proYearly, pack40, pack100] = items;
  if (!free || !starter || !starterYearly || !pro || !proYearly || !pack40 || !pack100) return null;

  const freePrice = free.title.split("—").pop()?.trim() ?? "$0";
  const freeTitle = free.title.split("—")[0]?.trim() ?? free.title;
  const intro = priceLead(starter.body);
  const starterY = priceLead(starterYearly.body);
  const proPrice = priceLead(pro.body);
  const proY = priceLead(proYearly.body);
  const row40 = packRow(pack40, t.perRender);
  const row100 = packRow(pack100, t.perRender);
  const selected = pack === "renders-40" ? row40 : row100;

  return (
    <div className="plans">
      <div className="bill-toggle" role="group" aria-label={t.billingLabel}>
        <button type="button" aria-pressed={!yearly} onClick={() => setYearly(false)}>
          {t.billingMonthly}
        </button>
        <button type="button" aria-pressed={yearly} onClick={() => setYearly(true)}>
          {t.billingYearly}
        </button>
        <span className="bill-save">{t.billingSave}</span>
      </div>
      <div className="plans-grid" data-billing={yearly ? "yearly" : "monthly"}>
        <article className="plan-card">
          <h3>{freeTitle}</h3>
          <p className="plan-price">{freePrice}</p>
          <p className="plan-desc">{free.body}</p>
          <a className="plan-cta plan-cta-ghost" href="/redesign-room/">{t.planCtaFree}</a>
        </article>
        <article className="plan-card plan-card-featured">
          <p className="plan-badge">{t.recommended}</p>
          <h3>{starter.title}</h3>
          <p className="plan-price only-monthly">
            {intro.big} <s className="plan-strike">$9.99</s>
          </p>
          <p className="plan-desc only-monthly">{withStruck(intro.rest)}</p>
          <p className="plan-price only-yearly">{starterY.big}</p>
          <p className="plan-desc only-yearly">{starterY.rest}</p>
          <CheckoutLink
            className="plan-cta only-monthly"
            plan="starter"
            offer="starter-intro"
            label={t.planCtaStarterMonthly}
          />
          <CheckoutLink
            className="plan-cta only-yearly"
            plan="starter-yearly"
            label={t.planCtaStarterYearly}
          />
        </article>
        <article className="plan-card">
          <h3>{pro.title}</h3>
          <p className="plan-price only-monthly">{proPrice.big}</p>
          <p className="plan-desc only-monthly">{proPrice.rest}</p>
          <p className="plan-price only-yearly">{proY.big}</p>
          <p className="plan-desc only-yearly">{proY.rest}</p>
          <CheckoutLink className="plan-cta only-monthly" plan="pro" label={t.planCtaProMonthly} />
          <CheckoutLink className="plan-cta only-yearly" plan="pro-yearly" label={t.planCtaProYearly} />
        </article>
        <article className="plan-card plan-card-packs">
          <h3>{t.packsTitle}</h3>
          <fieldset className="pack-rows">
            <legend className="plan-desc">{pack100.body.split(". ")[1] ?? "Cloud renders that never expire."}</legend>
            <label
              className={pack === "renders-40" ? "pack-row is-selected" : "pack-row"}
              data-shipsite-plan-option=""
              data-product="renders-40"
            >
              <input
                type="radio"
                name="pack-size"
                value="renders-40"
                checked={pack === "renders-40"}
                onChange={() => setPack("renders-40")}
              />
              <span className="pack-credits">{row40.credits}</span>
              <span className="pack-price">{row40.price}</span>
              <span className="pack-note">{row40.per}</span>
            </label>
            <label
              className={pack === "renders-100" ? "pack-row is-selected" : "pack-row"}
              data-shipsite-plan-option=""
              data-product="renders-100"
            >
              <input
                type="radio"
                name="pack-size"
                value="renders-100"
                checked={pack === "renders-100"}
                onChange={() => setPack("renders-100")}
              />
              <span className="pack-credits">{row100.credits}</span>
              <span className="pack-price">{row100.price}</span>
              <span className="pack-note">{row100.per}</span>
            </label>
          </fieldset>
          <CheckoutLink
            className="plan-cta"
            plan={pack}
            label={pack === "renders-40" ? t.planCtaPack40 : t.planCtaPack100}
          />
        </article>
      </div>
      <p className="plans-manage">
        <a className="plan-cta plan-cta-ghost" href="/api/pay/portal" data-shipsite-billing-portal rel="nofollow">{t.billingPortal}</a>
      </p>
      {table ? (
        <>
          <table className="price-table">
            <caption>{table.caption}</caption>
            <thead>
              <tr>
                {table.columns.map((c, i) => (
                  <th key={i} scope="col">{c}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {table.rows.map((r, i) => (
                <tr key={i}>
                  {r.cells.map((cell, j) =>
                    j === 0 ? (
                      <th key={j} scope="row">{cell}</th>
                    ) : (
                      <td key={j} data-th={table.columns[j]}>{cell}</td>
                    ),
                  )}
                </tr>
              ))}
            </tbody>
          </table>
          {table.lastCheckedAt ? (
            <p className="table-note">
              {t.tableCheckedNote}{" "}
              <time dateTime={table.lastCheckedAt}>{table.lastCheckedAt}</time>.
            </p>
          ) : null}
        </>
      ) : null}
    </div>
  );
}
