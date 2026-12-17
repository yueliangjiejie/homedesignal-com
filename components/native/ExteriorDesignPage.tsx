// Exterior-design: the home workbench locked to facades and gardens. Same
// arc — h1, the tool, its status line, the lede with the page's CTAs — with
// the exterior pair figure as the proof beside "what stays and what
// changes", and the sections in content order, ending back at the tool.
import { PageSections, renderCopy } from "./SectionBody";
import { RedesignTool } from "./RedesignTool";
import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";
import { uiStringsFor } from "@/lib/ui-strings";
import type { NativeRouteProps } from "./registry";

/** The page's own proof: a facade photo and its redesign, rendered by the
 *  site's exterior tool — structure kept, finishes restyled. */
function ExteriorPairFigure() {
  return (
    <figure className="media-figure">
      <img
        src="/images/before-after/exterior-before-after.png"
        alt="A house facade photo on the left and its redesigned version on the right: the roofline, windows and path unchanged, with new cladding colour and fuller planting on the right"
      />
      <figcaption>
        Real tool output — Classic Cottage style on the North America preset. For the same property in other
        finishes, more render pairs are collected on the <a href="/before-after/">before and after page</a>.
      </figcaption>
    </figure>
  );
}

export function ExteriorDesignPage({ content }: NativeRouteProps) {
  const t = uiStringsFor("en");
  const [primaryCta, secondaryCta] = content.ctas ?? [];
  return (
    <>
      <SiteHeader />
      <main>
        <section className="first wrap">
          <div className="hero-head">
            <h1>{content.h1}</h1>
          </div>
          <div className="tool-slot">
            <RedesignTool toolId="exterior" strings={t} offer={null} />
            <p className="status-strip">{t.statusStrip}</p>
          </div>
          <div className="hero-lead-solo">
            <p className="lede">{renderCopy(content.heroText)}</p>
            <div className="hero-actions">
              {primaryCta ? (
                <a className="ss-primary" href={primaryCta.href}>
                  {primaryCta.label}
                </a>
              ) : null}
              {secondaryCta ? (
                <a className="ss-secondary" href={secondaryCta.href}>
                  {secondaryCta.label}
                </a>
              ) : null}
            </div>
          </div>
        </section>
        <PageSections
          sections={content.sections}
          faq={content.faq}
          media={{ "what-stays": <ExteriorPairFigure /> }}
          closingAction={<a href="#tool">{t.toolBackLink}</a>}
        />
      </main>
      <SiteFooter />
    </>
  );
}
export default ExteriorDesignPage;
