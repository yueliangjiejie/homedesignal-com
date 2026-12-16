// Before/after: the proof page. The h1 sits above the split; the bedroom
// pair (a real tool output) and the condition-picker tool share the first
// screen, the intro lede sits under them, and the sections — what a pair
// shows, how to judge one, what free use includes — follow in content
// order. The page ends on one action back to the on-page tool (#tool).
import { PageSections, renderCopy } from "./SectionBody";
import { MatcherTool } from "./MatcherTool";
import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";
import { uiStringsFor } from "@/lib/ui-strings";
import type { NativeRouteProps } from "./registry";

/** The page's own proof: a bedroom photo and its redesign, rendered by the
 *  site's tool and shown as the pair the page is about. */
function BedroomPairFigure() {
  return (
    <figure className="media-figure">
      <img
        src="/images/before-after/bedroom-before-after.png"
        alt="A bedroom photo on the left and its redesigned version on the right: the same walls, window and layout, with warmer wood, softer light and a calmer palette on the right"
      />
      <figcaption>
        Real tool output — Warm Minimal style on the Europe preset. The photo&apos;s own walls and window stay;
        palette, light and materials follow the style.
      </figcaption>
    </figure>
  );
}

export function BeforeAfterPage({ content }: NativeRouteProps) {
  const t = uiStringsFor("en");
  const [primaryCta] = content.ctas ?? [];
  return (
    <>
      <SiteHeader />
      <main>
        <section className="first wrap">
          <div className="hero-head">
            <h1>{content.h1}</h1>
          </div>
          <div className="pair-row">
            <BedroomPairFigure />
            <div className="pair-tool">
              <MatcherTool strings={t} toolAnchorId="tool" />
            </div>
          </div>
          <div className="hero-lead-solo">
            <p className="lede">{renderCopy(content.heroText)}</p>
            {primaryCta ? (
              <div className="hero-actions">
                <a className="ss-primary" href={primaryCta.href}>
                  {primaryCta.label}
                </a>
              </div>
            ) : null}
          </div>
        </section>
        <PageSections
          sections={content.sections}
          faq={content.faq}
          closingAction={<a href="#tool">{t.matcherBackLink}</a>}
        />
      </main>
      <SiteFooter />
    </>
  );
}
