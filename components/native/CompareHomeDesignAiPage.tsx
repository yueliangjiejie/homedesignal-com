import { PageSections, renderCopy } from "./SectionBody";
import { MustHaveMatcher } from "./MustHaveMatcher";
import { uiStringsFor } from "@/lib/ui-strings";
import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";
import type { NativeRouteProps } from "./registry";

/** The home-design.ai alternatives comparison: content only, no tool, no
 *  sign-in, no price. The approved copy renders as it is — the same chrome,
 *  section components and FAQ as the tool pages, with the copy's own two
 *  CTAs leading to the room and exterior tools the page funnels toward. */
export function CompareHomeDesignAiPage({ content, config }: NativeRouteProps) {
  const ctas = content.ctas ?? [];
  return (
    <>
      <SiteHeader config={config} />
      <main>
        <section className="page-head wrap">
          <h1>{content.h1}</h1>
          <p className="lede">{renderCopy(content.heroText)}</p>
          {ctas.length ? (
            <div className="ss-closing-action">
              {ctas.map((cta) => (
                <a
                  key={cta.href}
                  className={cta.primary ? "ss-primary" : "ss-secondary"}
                  href={cta.href}
                >
                  {cta.label}
                </a>
              ))}
            </div>
          ) : null}
        </section>
        <PageSections
          sections={content.sections}
          faq={content.faq}
          media={{ "comparison-table": <MustHaveMatcher strings={uiStringsFor("en")} /> }}
          closingAction={<a href="/redesign-room/">{ctas[0]?.label ?? "Redesign a room now."}</a>}
        />
      </main>
      <SiteFooter config={config} />
    </>
  );
}

export default CompareHomeDesignAiPage;
