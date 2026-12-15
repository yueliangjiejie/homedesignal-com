import { PageSections, renderCopy } from "./SectionBody";
import { Section } from "@/components/Layout";
import { PlansBlock, type PlanTable } from "./PlansBlock";
import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";
import { uiStringsFor } from "@/lib/ui-strings";
import type { NativeRouteProps } from "./registry";

type SectionAny = { id: string; title?: string; body?: string; items?: { title: string; body: string }[]; table?: PlanTable };
type Faq = { question: string; answer: string };

/** The pricing page, on the approved drawing: the hero with the approved
 *  actions (the Starter intro is the entry offer, so it leads), the plans on
 *  one screen — Free, Starter with the monthly/yearly toggle, Pro as the
 *  anchor, the render-pack ladder — then the comparison prose, the billing
 *  questions, and the way back to the free tool. */
export function PricingPage({ content, config }: NativeRouteProps) {
  const t = uiStringsFor(config.language);
  const sections = (content.sections ?? []) as unknown as SectionAny[];
  const plans = sections.find((s) => s.id === "plans");
  const rest = sections.filter((s) => s.id !== "plans");
  const faq = (content.faq ?? []) as unknown as Faq[];
  const ctas = content.ctas ?? [];

  const ctaProps = (product: string, offer?: string) => ({
    href: `/api/pay/checkout?plan=${product}${offer ? `&offer=${offer}` : ""}`,
    "data-shipsite-checkout": "",
    "data-product": product,
    "data-shipsite-cta": "",
    "data-shipsite-moment": "page",
    ...(offer ? { "data-shipsite-offer": offer, "data-offer": offer } : {}),
    rel: "nofollow",
  });

  return (
    <>
      <SiteHeader config={config} />
      <main>
        <section className="page-head wrap">
          <h1>{content.h1}</h1>
          <p className="lede">{renderCopy(content.heroText)}</p>
          <div className="hero-actions">
            <a className="ss-primary" {...ctaProps("starter", "starter-intro")}>
              {ctas[0]?.label ?? "Get Starter"}
            </a>
            <a className="ss-secondary" {...ctaProps("pro")}>
              {ctas[1]?.label ?? "Get Pro"}
            </a>
            <a className="ss-secondary" {...ctaProps("pack-100")}>
              {ctas[2]?.label ?? "Buy 100 Renders"}
            </a>
          </div>
        </section>
        {plans ? (
          <Section id="plans" title={renderCopy(plans.title)}>
            <p>{renderCopy(plans.body)}</p>
            <PlansBlock items={plans.items ?? []} table={plans.table} strings={t} />
          </Section>
        ) : null}
        <PageSections
          sections={rest}
          faq={faq}
          closingAction={<a href="/redesign-room/">{t.planCtaFree}</a>}
        />
      </main>
      <SiteFooter config={config} />
    </>
  );
}

export default PricingPage;
