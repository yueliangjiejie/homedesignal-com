import { PageSections, renderCopy } from "./SectionBody";
import { RedesignTool } from "./RedesignTool";
import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";
import { interiorStyles } from "@/lib/redesign-engine";
import { uiStringsFor } from "@/lib/ui-strings";
import type { NativeRouteProps } from "./registry";

import type { ReactNode } from "react";

/** Key numbers for the privacy boundary, drawn from the section's own claim:
 *  the redesign runs on the visitor's device, so nothing is uploaded or kept. */
function BoundaryAside(): ReactNode {
  const facts: [string, string][] = [
    ["0", "uploads — nothing is sent to a server"],
    ["100%", "of the work happens in your browser"],
    ["0", "stored copies — gone when the tab closes"],
  ];
  return (
    <div className="boundary-facts">
      <dl>
        {facts.map(([term, value]) => (
          <div key={term}>
            <dt>{term}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
      <p>
        <strong>A worked example:</strong> drop in a living-room photo, pick a style, wait for the
        redraw — the whole pass runs in this tab&rsquo;s memory. Close the tab and the result is
        gone; there is no copy on a server to find it in, because none was ever made.
      </p>
    </div>
  );
}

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
      <main>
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
          asides={{ "on-your-device": <BoundaryAside /> }}
        />
      </main>
      <SiteFooter />
    </>
  );
}

export default RedesignRoomPage;
