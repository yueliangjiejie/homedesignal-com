import { PageSections, renderCopy } from "./SectionBody";
import { RedesignTool } from "./RedesignTool";
import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";

import { uiStringsFor } from "@/lib/ui-strings";
import type { NativeRouteProps } from "./registry";

/** The RoomGPT alternatives comparison: the same chrome and section kit as the
 *  tool pages, with the live interior tool embedded in its "tool" section so
 *  the visitor can reproduce RoomGPT's result on their own photo right here.
 *  No prices, no paywall, no upgrade offer — the tool runs free (offer=null),
 *  on the visitor's device. */
export function CompareRoomGptPage({ content, config }: NativeRouteProps) {
  const t = uiStringsFor("en");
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
          closingAction={<a href="#tool">Upload a room photo.</a>}
          toolNode={<RedesignTool toolId="interior" strings={t} offer={null} />}
        />
      </main>
      <SiteFooter config={config} />
    </>
  );
}

export default CompareRoomGptPage;
