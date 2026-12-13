import { PageSections, renderCopy } from "./SectionBody";
import { Section } from "@/components/Layout";
import { PlansBlock, type PlanTable } from "./PlansBlock";
import { ResultsTrust } from "@/components/site/ResultsTrust";
import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";
import { uiStringsFor } from "@/lib/ui-strings";
import type { NativeRouteProps } from "./registry";

type SectionAny = { id: string; title?: string; body?: string; items?: { title: string; body: string }[]; table?: PlanTable };
type Faq = { question: string; answer: string };

/** The pricing page: the three plans with their real prices (this site
 *  launches free first, so the paid cards carry no checkout control — the
 *  honest note under the grid says so), the billing questions, then the
 *  page's approved sections. The plans section and the billing-questions
 *  section are rendered here instead of through PageSections because both
 *  carry structure of their own (the cards and the question list) and both
 *  would otherwise collide with a generated section's id. */
export function PricingPage({ content, config }: NativeRouteProps) {
  const t = uiStringsFor(config.language);
  const sections = (content.sections ?? []) as unknown as SectionAny[];
  const plans = sections.find((s) => s.id === "plans");
  const billingFaq = sections.find((s) => s.id === "faq");
  const rest = sections.filter((s) => s.id !== "plans" && s.id !== "faq");
  const faq = (content.faq ?? []) as unknown as Faq[];
  return (
    <>
      <SiteHeader config={config} />
      <main>
        <section className="page-head wrap">
          <h1>{content.h1}</h1>
          <p className="lede">{renderCopy(content.heroText)}</p>
        </section>
        {plans ? (
          <Section id="plans" title={renderCopy(plans.title)}>
            <p>{renderCopy(plans.body)}</p>
            <PlansBlock items={plans.items ?? []} table={plans.table} strings={t} />
            <ResultsTrust />
            <p className="plans-note">{renderCopy(t.pricingNote)}</p>
            <figure className="pay-flow">
              <ol>
              <li><strong>1. Free preview</strong> $0, on your device, no sign-up</li>
              <li><strong>2. Cloud render</strong> metered in cloud renders, in high resolution</li>
              <li><strong>3. Pro</strong> $13 a month ($6 for your first month), 150 cloud renders, cancel any time</li>
              <li><strong>4. Render pack</strong> $24 once, 100 renders that never expire</li>
            </ol>
              <figcaption>The steps a redesign goes through, and what each costs.</figcaption>
            </figure>
          </Section>
        ) : null}
        {billingFaq && faq.length ? (
          <Section id="faq" title={renderCopy(billingFaq.title)}>
            <p>{renderCopy(billingFaq.body)}</p>
            <div className="faq">
              {faq.map((q, i) => (
                <details key={i} id={`faq-${i + 1}`}>
                  <summary>{q.question}</summary>
                  <p>{renderCopy(q.answer)}</p>
                </details>
              ))}
            </div>
          </Section>
        ) : null}
        <PageSections
          sections={rest}
          closingAction={<a href="/redesign-room/">{t.navCta}</a>}
        />
      </main>
      <SiteFooter config={config} />
    </>
  );
}

export default PricingPage;
