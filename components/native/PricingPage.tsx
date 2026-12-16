import { PageSections, renderCopy } from "./SectionBody";
import { Section } from "@/components/Layout";
import { PlansBlock, type PlanTable } from "./PlansBlock";
import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";
import { uiStringsFor } from "@/lib/ui-strings";
import type { NativeRouteProps } from "./registry";

type SectionAny = { id: string; title?: string; body?: string; items?: { title: string; body: string }[]; table?: PlanTable };
type Faq = { question: string; answer: string };

/** The pricing page on the approved drawing (mon-impl-4): the hero with the
 *  approved actions (the free tool first — the approved copy leads with it),
 *  then the plans on one screen — Free, Pro (recommended), Studio, with the
 *  monthly/yearly toggle — the contract tables, the billing questions, and
 *  the way back to the free tool. Every price on the page is the pricing
 *  contract's, the same the checkout charges. */
export function PricingPage({ content, config }: NativeRouteProps) {
  const t = uiStringsFor(config.language);
  const sections = (content.sections ?? []) as unknown as SectionAny[];
  const plans = sections.find((s) => s.id === "plans");
  const rest = sections.filter((s) => s.id !== "plans");
  const faq = (content.faq ?? []) as unknown as Faq[];
  const ctas = content.ctas ?? [];

  return (
    <>
      <SiteHeader config={config} />
      <main>
        <section className="page-head wrap">
          <h1>{content.h1}</h1>
          <p className="lede">{renderCopy(content.heroText)}</p>
          <div className="hero-actions">
            {ctas.map((cta, i) => (
              <a key={i} className={i === 0 ? "ss-primary" : "ss-secondary"} href={cta.href}>
                {cta.label}
              </a>
            ))}
          </div>
        </section>
        {plans ? (
          <Section id="plans" title={renderCopy(plans.title)}>
            <p>{renderCopy(plans.body)}</p>
            <PlansBlock table={plans.table} strings={t} />
          </Section>
        ) : null}
        <PageSections
          sections={rest}
          faq={faq}
          closingAction={<a href="/ai-home-design-generator/">{t.planCtaFree}</a>}
        />
      </main>
      <SiteFooter config={config} />
    </>
  );
}

export default PricingPage;
