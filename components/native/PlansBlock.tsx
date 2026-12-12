"use client";

import { useState } from "react";

/**
 * The pricing plans: three cards side by side — Free, Pro (the contract's
 * highlighted tier, carrying the billing toggle's monthly and yearly variants
 * — both stay in the HTML) and the credit pack. Selling is live: every paid
 * tier carries its own checkout link (/api/pay/checkout?plan=<tier id>,
 * rel="nofollow"), and the billing toggle only switches which set shows —
 * both the monthly and the yearly link stay in the page's HTML. The
 * comparison table follows the grid.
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
  planCtaFree: string;
  planCtaProMonthly: string;
  planCtaProYearly: string;
  planCtaPack: string;
  billingPortal: string;
  tableCheckedNote: string;
};

/** "$13 a month. 640 cloud renders…" → ["$13 a month.", "640 cloud renders…"] */
function splitBody(body: string): [string, string] {
  const i = body.indexOf(". ");
  return i === -1 ? [body, ""] : [body.slice(0, i + 1), body.slice(i + 2)];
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
  const [free, pro, proYearly, pack] = items;
  if (!free || !pro || !proYearly || !pack) return null;
  const [freePrice, freeDesc] = splitBody(free.body);
  const [proPrice, proDesc] = splitBody(pro.body);
  const [yearlyPrice, yearlyDesc] = splitBody(proYearly.body);
  const [packPrice, packDesc] = splitBody(pack.body);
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
          <h3>{free.title}</h3>
          <p className="plan-price">{freePrice}</p>
          <p className="plan-desc">{freeDesc}</p>
          <a className="plan-cta plan-cta-ghost" href="/redesign-room/">{t.planCtaFree}</a>
        </article>
        <article className="plan-card plan-card-featured">
          <h3>{pro.title}</h3>
          <p className="plan-price only-monthly">{proPrice}</p>
          <p className="plan-desc only-monthly">{proDesc}</p>
          <p className="plan-price only-yearly">{yearlyPrice}</p>
          <p className="plan-desc only-yearly">{yearlyDesc}</p>
          <a className="plan-cta plan-cta-ghost only-monthly" href="/api/pay/checkout?plan=pro" data-shipsite-cta data-shipsite-moment="page" data-shipsite-offer="pro" data-shipsite-checkout data-product="pro" rel="nofollow">{t.planCtaProMonthly}</a>
          <a className="plan-cta plan-cta-ghost only-yearly" href="/api/pay/checkout?plan=pro-annual" data-shipsite-cta data-shipsite-moment="page" data-shipsite-offer="pro-annual" data-shipsite-checkout data-product="pro-annual" rel="nofollow">{t.planCtaProYearly}</a>
        </article>
        <article className="plan-card">
          <h3>{pack.title}</h3>
          <p className="plan-price">{packPrice}</p>
          <p className="plan-desc">{packDesc}</p>
          <a className="plan-cta plan-cta-ghost" href="/api/pay/checkout?plan=pack" data-shipsite-cta data-shipsite-moment="page" data-shipsite-offer="pack" data-shipsite-checkout data-product="pack" rel="nofollow">{t.planCtaPack}</a>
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
