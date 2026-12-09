import { PageSections, renderCopy } from "./SectionBody.tsx";
import { RedesignTool } from "./RedesignTool.tsx";
import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";
import { interiorStyles } from "@/lib/redesign-engine";
import { uiStringsFor } from "@/lib/ui-strings";
import { entryOffer } from "@/lib/entry-offer";
import type { NativeRouteProps } from "./registry.tsx";

/** The room-redesign tool page: the tool first, then the questions a
 *  visitor asks before trusting it, in the order they ask them. */
export function RedesignRoomPage({ content }: NativeRouteProps) {
  const t = uiStringsFor("en");
  return (
    <>
      <SiteHeader />
      <main>
        <section className="page-head wrap">
          <h1>{content.h1}</h1>
          <p className="lede">{renderCopy(content.heroText)}</p>
        </section>
        <PageSections
          sections={content.sections}
          faq={content.faq}
          closingAction={<a href="#tool">Redesign a room now.</a>}
          toolNode={<RedesignTool toolId="interior" styles={interiorStyles} strings={t} offer={entryOffer} />}
        />
      </main>
      <SiteFooter />
    </>
  );
}

export default RedesignRoomPage;
