"use client";

import { useState } from "react";
import { renderCopy } from "./SectionBody";

/**
 * The pricing ladder (the approved drawing): three columns side by side on
 * one desktop screen — Free, then the subscription, then the one-time pack
 * — stacked in that order on a phone. Each paid column is a list of its
 * sizes: one selectable row per tier (marked data-shipsite-plan-option),
 * and the column's checkout link buys the selected row. The Pro card
 * carries both billing sizes (monthly and yearly — both stay in the page's
 * HTML; the toggle and the rows drive the same state). Its headline figure
 * is the price the buyer pays today: the $6.99 first month with the struck
 * $13, or the $10/month equivalent billed $120 yearly. Prices are the
 * contract's — pro $13/mo (intro $6.99 first month, once per customer),
 * pro-annual $120/yr, starter-pack $6.99 once — the same numbers checkout
 * charges (40 renders/mo; 20 renders never expiring).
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
  planFigureFreeNote: string;
  planFigureMonthlyNote: string;
  planFigureYearlyNote: string;
  planFigurePackNote: string;
  planMetaPro: string;
  planMetaYearly: string;
  planMetaPack: string;
  planSaveMonthly: string;
  planSaveYearly: string;
  planSavePack: string;
  planMinusCloud: string;
  planMinusQuota: string;
  planMinusAria: string;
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
  const [, freeDesc] = splitBody(free.body);
  const [, packDesc] = splitBody(pack.body);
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
          <p className="plan-figure">
            <strong className="plan-amount">$0</strong>
            <span className="plan-note">{t.planFigureFreeNote}</span>
          </p>
          <p className="plan-desc">{freeDesc}</p>
          <a className="plan-cta plan-cta-ghost" href="/redesign-room/">{t.planCtaFree}</a>
          <ul className="plan-minus" aria-label={t.planMinusAria}>
            <li>{t.planMinusCloud}</li>
            <li>{t.planMinusQuota}</li>
          </ul>
        </article>

        <article className="plan-card plan-card-featured">
          <h3>Pro</h3>
          <p className="plan-figure only-monthly">
            <strong className="plan-amount">
              $6.99 <s>$13.00</s>
            </strong>
            <span className="plan-note">{t.planFigureMonthlyNote}</span>
          </p>
          <p className="plan-figure only-yearly">
            <strong className="plan-amount">
              $10<span className="plan-unit">/mo</span>
            </strong>
            <span className="plan-note">{t.planFigureYearlyNote}</span>
          </p>
          <div className="plan-options" role="radiogroup" aria-label={t.billingLabel}>
            <label
              className={yearly ? "plan-option" : "plan-option selected"}
              data-shipsite-plan-option
              data-product="pro"
            >
              <input type="radio" name="pro-billing" checked={!yearly} onChange={() => setYearly(false)} />
              <span className="plan-option-text">
                <strong>{pro.title}</strong>
                <span className="plan-option-meta">{t.planMetaPro}</span>
                <span className="plan-option-desc">{renderCopy(pro.body)}</span>
              </span>
            </label>
            <label
              className={yearly ? "plan-option selected" : "plan-option"}
              data-shipsite-plan-option
              data-product="pro-annual"
            >
              <input type="radio" name="pro-billing" checked={yearly} onChange={() => setYearly(true)} />
              <span className="plan-option-text">
                <strong>{proYearly.title}</strong>
                <span className="plan-option-meta">{t.planMetaYearly}</span>
                <span className="plan-option-desc">{renderCopy(proYearly.body)}</span>
              </span>
            </label>
          </div>
          <a
            className="plan-cta plan-cta-solid only-monthly"
            href="/api/pay/checkout?plan=pro"
            data-shipsite-cta
            data-shipsite-moment="page"
            data-shipsite-offer="pro"
            data-shipsite-checkout
            data-product="pro"
            rel="nofollow"
          >
            {t.planCtaProMonthly}
          </a>
          <a
            className="plan-cta plan-cta-solid only-yearly"
            href="/api/pay/checkout?plan=pro-annual"
            data-shipsite-cta
            data-shipsite-moment="page"
            data-shipsite-offer="pro-annual"
            data-shipsite-checkout
            data-product="pro-annual"
            rel="nofollow"
          >
            {t.planCtaProYearly}
          </a>
          <p className="plan-saving only-monthly">{t.planSaveMonthly}</p>
          <p className="plan-saving only-yearly">{t.planSaveYearly}</p>
        </article>

        <article className="plan-card">
          <h3>Starter Pack</h3>
          <p className="plan-figure">
            <strong className="plan-amount">$6.99</strong>
            <span className="plan-note">{t.planFigurePackNote}</span>
          </p>
          <p className="plan-desc">{packDesc}</p>
          <label className="plan-option selected" data-shipsite-plan-option data-product="starter-pack">
            <input type="radio" name="pack-size" checked readOnly />
            <span className="plan-option-text">
              <strong>{pack.title}</strong>
              <span className="plan-option-meta">{t.planMetaPack}</span>
              <span className="plan-option-desc">{renderCopy(pack.body)}</span>
            </span>
          </label>
          <a
            className="plan-cta plan-cta-ghost"
            href="/api/pay/checkout?plan=starter-pack"
            data-shipsite-cta
            data-shipsite-moment="page"
            data-shipsite-offer="starter-pack"
            data-shipsite-checkout
            data-product="starter-pack"
            rel="nofollow"
          >
            {t.planCtaPack}
          </a>
          <p className="plan-saving">{t.planSavePack}</p>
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
