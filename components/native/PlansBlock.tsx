"use client";

import { useState, type ReactNode } from "react";
import { planCards } from "@/lib/plans";

/**
 * The pricing plans on the approved drawing (mon-impl-4): one screen, three
 * columns — Free, Pro (recommended) and Studio — with one monthly/yearly
 * toggle switching Pro and Studio between their monthly and yearly twins;
 * both sets stay in the HTML, and Free shows once. The numbers are the
 * pricing contract's (lib/plans.ts), the same the checkout charges. The
 * contract carries no intro offer, so no struck price appears here.
 */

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
  planCtaFree: string;
  planCtaProMonthly: string;
  planCtaProYearly: string;
  planCtaStudioMonthly: string;
  planCtaStudioYearly: string;
  billingPortal: string;
  tableCheckedNote: string;
};

const ctaKeys: Record<string, [keyof PlansStrings, keyof PlansStrings]> = {
  pro: ["planCtaProMonthly", "planCtaProYearly"],
  studio: ["planCtaStudioMonthly", "planCtaStudioYearly"],
};

function PlanTableBlock({ table, note }: { table: PlanTable; note: string }) {
  return (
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
          {note} <time dateTime={table.lastCheckedAt}>{table.lastCheckedAt}</time>.
        </p>
      ) : null}
    </>
  );
}

export function PlansBlock({
  table,
  strings: t,
}: {
  table?: PlanTable;
  strings: PlansStrings;
}) {
  const [yearly, setYearly] = useState(false);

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
        {planCards.map((card) => {
          const keys = ctaKeys[card.id];
          const showYearly = !!card.priceYearly && yearly;
          const vis = card.priceYearly ? (yearly ? "only-yearly" : "only-monthly") : "";
          // The yearly twin is its own contract tier: its CTA buys that tier's
          // checkout (pro-annual, studio-annual). Both sets stay in the page's
          // HTML — the toggle only switches which shows.
          const paidCta = (planId: string, label: string, cls: string) => (
            <a
              className={`plan-cta ${cls}`}
              href={`/api/pay/checkout?plan=${planId}`}
              data-shipsite-checkout=""
              data-product={planId}
              data-shipsite-cta=""
              data-shipsite-moment="page"
              data-shipsite-offer={planId}
              rel="nofollow"
            >
              {label}
            </a>
          );
          return (
            <article key={card.id} className={card.featured ? "plan-card plan-card-featured" : "plan-card"}>
              {card.featured ? <p className="plan-badge">{t.recommended}</p> : null}
              <h3>{card.name}</h3>
              <p className={`plan-price ${vis}`}>{showYearly ? card.yearlyPerMonth : card.priceMonthly}</p>
              <p className={`plan-desc ${vis}`}>{showYearly ? card.yearlyNote : card.monthlyNote}</p>
              {card.id === "free" ? (
                <a className="plan-cta plan-cta-ghost" href="/redesign-room/">{t.planCtaFree}</a>
              ) : (
                <>
                  {paidCta(card.id, t[keys![0]], "only-monthly")}
                  {paidCta(`${card.id}-annual`, t[keys![1]], "only-yearly")}
                </>
              )}
            </article>
          );
        })}
      </div>
      <p className="plans-manage">
        <a className="plan-cta plan-cta-ghost" href="/api/pay/portal" data-shipsite-billing-portal rel="nofollow">{t.billingPortal}</a>
      </p>
      {table ? <PlanTableBlock table={table} note={t.tableCheckedNote} /> : null}
    </div>
  );
}
