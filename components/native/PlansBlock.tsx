"use client";

import { useState } from "react";

/**
 * The pricing plans: three cards side by side — Free, Pro (the contract's
 * highlighted tier, carrying the billing toggle's monthly and yearly variants
 * — both stay in the HTML) and the credit pack. This site launches free
 * first: the owner's payment platform is not connected yet, so the paid
 * cards carry no checkout control at all (checkout_unavailable_or_removed).
 * The comparison table follows; the honest note under the grid is the
 * page's one way to the owner (contact) until checkout opens.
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
        </article>
        <article className="plan-card">
          <h3>{pack.title}</h3>
          <p className="plan-price">{packPrice}</p>
          <p className="plan-desc">{packDesc}</p>
        </article>
      </div>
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
