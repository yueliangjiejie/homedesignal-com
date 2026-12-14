import { PageSections, renderCopy } from "./SectionBody";
import { RedesignTool } from "./RedesignTool";
import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";
import { interiorStyles } from "@/lib/redesign-engine";
import { uiStringsFor } from "@/lib/ui-strings";
import type { NativeRouteProps } from "./registry";

/** The room-redesign tool page: the tool first, then what this page alone
 *  decides — the styles' own angle, the privacy boundary, the hard file and
 *  strength limits — and the way back to the tool. */
export function RedesignRoomPage({ content }: NativeRouteProps) {
  const t = uiStringsFor("en");
  const dateModified = (content as unknown as { schema?: { dateModified?: string } }).schema?.dateModified;
  const updated = dateModified
    ? new Date(`${dateModified}T00:00:00Z`).toLocaleDateString("en-US", { timeZone: "UTC", year: "numeric", month: "long", day: "numeric" })
    : undefined;
  return (
    <>
      <SiteHeader />
      <main id="main">
        <section className="page-head wrap">
          <h1>{content.h1}</h1>
          <p className="lede">{renderCopy(content.heroText)}</p>
          {updated ? (
            <p className="table-note">
              Last updated: <time dateTime={dateModified}>{updated}</time>
            </p>
          ) : null}
        </section>
        <PageSections
          sections={content.sections}
          faq={content.faq}
          closingAction={<a href="#tool">Redesign a room now.</a>}
          toolNode={<RedesignTool toolId="interior" styles={interiorStyles} strings={t} offer={null} />}
        />
      </main>
      <SiteFooter />
    </>
  );
}

export default RedesignRoomPage;
