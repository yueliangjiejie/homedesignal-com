// The AI home design generator page: the same first-screen arc as the home
// page — compact h1, the full-width tool, its status line, then the intro
// lede with the page's approved CTA — followed by the content sections and
// the FAQ, ending on one in-page action back to the tool.
import { PageSections, renderCopy } from "./SectionBody";
import { RedesignTool } from "./RedesignTool";
import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";
import { uiStringsFor } from "@/lib/ui-strings";
import type { NativeRouteProps } from "./registry";

export function AiHomeDesignGeneratorPage({ content }: NativeRouteProps) {
  const t = uiStringsFor("en");
  const primaryCta = content.ctas?.[0];
  // Keep the content "tool" section's prose and steps, but move its anchor
  // aside so #tool targets the live tool on the first screen.
  const sections = content.sections.map((s) => (s.id === "tool" ? { ...s, id: "tool-how" } : s));
  return (
    <>
      <SiteHeader />
      <main>
        <section className="first wrap">
          <div className="hero-head">
            <h1>{content.h1}</h1>
          </div>
          <div className="tool-slot">
            <RedesignTool toolId="interior" strings={t} offer={null} />
            <p className="status-strip">{t.statusStrip}</p>
          </div>
          <div className="hero-lead hero-lead-solo">
            <div>
              <p className="lede">{renderCopy(content.heroText)}</p>
              {primaryCta ? (
                <div className="hero-actions">
                  <a className="ss-primary" href={primaryCta.href}>
                    {primaryCta.label}
                  </a>
                </div>
              ) : null}
            </div>
          </div>
        </section>
        <PageSections
          sections={sections}
          faq={content.faq}
          closingAction={<a href="#tool">{t.toolBackLink}</a>}
        />
      </main>
      <SiteFooter />
    </>
  );
}

export default AiHomeDesignGeneratorPage;
