// Redesign-room: the home workbench preset for a room photo. The same arc
// as home — the compact h1 line, the tool full width, its status line under
// it, then the lede with the page's CTAs and the sections in content order,
// ending on one in-page action back to the tool (#tool).
import { PageSections, renderCopy } from "./SectionBody";
import { RedesignTool } from "./RedesignTool";
import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";
import { uiStringsFor } from "@/lib/ui-strings";
import type { NativeRouteProps } from "./registry";

export function RedesignRoomPage({ content }: NativeRouteProps) {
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
            <RedesignTool toolId="interior" strings={t} offer={null} />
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
          closingAction={<a href="#tool">{t.toolBackLink}</a>}
        />
      </main>
      <SiteFooter />
    </>
  );
}
export default RedesignRoomPage;
