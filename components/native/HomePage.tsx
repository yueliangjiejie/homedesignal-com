// The home page: the working tool is the first screen — the compact h1 line
// above it, the tool full width, its status line under it, and the intro lede
// plus the approved CTAs below. Sections follow in content order; the page
// ends on one in-page action back to the tool (#tool).
import { PageSections, renderCopy } from "./SectionBody";
import { RedesignTool } from "./RedesignTool";
import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";
import { uiStringsFor } from "@/lib/ui-strings";
import type { NativeRouteProps } from "./registry";
import { latestCheckedAt } from "../../lib/last-checked";

/** The tool's own move, drawn in code: one room twice, split by the slate
 *  seam the comparison slider gives the visitor to drag. */
function SplitRoomFigure({ caption }: { caption: string }) {
  return (
    <figure className="media-figure">
      <svg
        viewBox="0 0 640 300"
        role="img"
        aria-label="One room drawn twice, split by a slate seam: a bare plaster room on the left, the same room with warm Scandinavian walls, wood floor and teal furniture on the right"
      >
        <rect width="640" height="300" fill="#FFFFFF" />
        {/* the original: bare plaster */}
        <rect x="16" y="24" width="288" height="252" fill="#E3DFD3" />
        <rect x="16" y="216" width="288" height="60" fill="#D4CFBF" />
        <rect x="52" y="56" width="92" height="104" fill="#EFEDE6" stroke="#B9B2A0" strokeWidth="3" />
        <line x1="98" y1="56" x2="98" y2="160" stroke="#B9B2A0" strokeWidth="3" />
        <rect x="196" y="150" width="72" height="12" rx="3" fill="#C9C3B2" />
        {/* the redesign: warm Scandinavian */}
        <rect x="336" y="24" width="288" height="252" fill="#F2E9DA" />
        <rect x="336" y="216" width="288" height="60" fill="#D9B98C" />
        <rect x="368" y="60" width="88" height="100" fill="#FAF6EC" stroke="#274A5B" strokeWidth="3" />
        <line x1="412" y1="60" x2="412" y2="160" stroke="#274A5B" strokeWidth="3" />
        <rect x="484" y="150" width="104" height="14" rx="3" fill="#274A5B" />
        <rect x="492" y="164" width="10" height="52" fill="#1D3644" />
        <rect x="570" y="164" width="10" height="52" fill="#1D3644" />
        <circle cx="460" cy="192" r="16" fill="#274A5B" />
        {/* the slate seam the visitor drags */}
        <rect x="316" y="8" width="8" height="284" rx="4" fill="#274A5B" />
      </svg>
      <figcaption>{caption}</figcaption>
    </figure>
  );
}

export function HomePage({ content }: NativeRouteProps) {
  const t = uiStringsFor("en");
  const [primaryCta, secondaryCta] = content.ctas ?? [];
  const dateModified = latestCheckedAt(content);
  const updated = dateModified
    ? new Date(`${dateModified}T00:00:00Z`).toLocaleDateString("en-US", { timeZone: "UTC", year: "numeric", month: "long", day: "numeric" })
    : undefined;
  // The content "tool" section's prose stays (its steps and table are the
  // how-it-works spec); only its anchor moves aside, so #tool targets the
  // live tool on the first screen.
  const sections = content.sections.map((s) => (s.id === "tool" ? { ...s, id: "tool-how" } : s));
  return (
    <>
      <SiteHeader />
      <main>
        <section className="first wrap">
          <div className="hero-head">
            <h1>{content.h1}</h1>
            {updated ? (
              <p className="table-note">
                Last updated: <time dateTime={dateModified ?? undefined}>{updated}</time>
              </p>
            ) : null}
          </div>
          <div className="tool-slot">
            <RedesignTool toolId="interior" strings={t} offer={null} />
            <p className="status-strip">{t.statusStrip}</p>
          </div>
          <div className="hero-lead">
            <div>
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
            <SplitRoomFigure caption="One photo in, one comparison out — the seam between them is yours to drag." />
          </div>
        </section>
        <PageSections
          sections={sections}
          faq={content.faq}
          closingAction={<a href="#tool">{primaryCta?.label ?? t.toolBackLink}</a>}
          media={{ "how-it-works": <SplitRoomFigure caption="Choose a photo, pick a style and a region preset, and the render finishes in your browser — the photo never leaves your device." /> }}
        />
      </main>
      <SiteFooter />
    </>
  );
}

export default HomePage;
