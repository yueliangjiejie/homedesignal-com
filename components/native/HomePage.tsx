import { PageSections, renderCopy } from "./SectionBody";
import { RedesignTool } from "./RedesignTool";
import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";
import { interiorStyles } from "@/lib/redesign-engine";
import { uiStringsFor } from "@/lib/ui-strings";
import { DerivedPicture } from "@/components/site/DerivedPicture";
import type { NativeRouteProps } from "./registry";

/** The comp's hero figure: one room drawn twice, split by the brass seam the
 *  visitor drags in the real result — the page's first proof that the redesign
 *  keeps the room and changes its mood. Desktop: under the headline. Phone:
 *  below the tool, so the first screen stays headline + tool. */
function SplitRoomFigure() {
  return (
    <figure className="media-figure">
      <svg
        viewBox="0 0 640 300"
        role="img"
        aria-label="One room drawn twice side by side, split by a brass divider: bare plaster wall and floor on the left, the same room with a warm Scandinavian palette and furniture on the right"
      >
        <rect x="0" y="0" width="640" height="300" fill="#FBFAF7" />
        {/* left: the original, bare */}
        <rect x="16" y="24" width="288" height="252" fill="#EDE9E0" />
        <rect x="16" y="216" width="288" height="60" fill="#DDD8CC" />
        <rect x="52" y="56" width="92" height="104" fill="#F7F5F0" stroke="#C9C2B2" strokeWidth="3" />
        <line x1="98" y1="56" x2="98" y2="160" stroke="#C9C2B2" strokeWidth="3" />
        {/* right: the redesign, warm */}
        <rect x="336" y="24" width="288" height="252" fill="#EAE2D3" />
        <rect x="336" y="216" width="288" height="60" fill="#C9A97A" />
        <rect x="368" y="60" width="88" height="100" fill="#F6EFE2" stroke="#8A6420" strokeWidth="3" />
        <line x1="412" y1="60" x2="412" y2="160" stroke="#8A6420" strokeWidth="3" />
        <rect x="484" y="150" width="104" height="14" rx="3" fill="#2E5D4F" />
        <rect x="492" y="164" width="10" height="52" fill="#204336" />
        <rect x="570" y="164" width="10" height="52" fill="#204336" />
        <circle cx="460" cy="192" r="16" fill="#2E5D4F" />
        {/* the brass seam */}
        <rect x="316" y="8" width="8" height="284" rx="4" fill="#8A6420" />
      </svg>
      <figcaption>One photo in, one comparison out — the seam is yours to drag.</figcaption>
    </figure>
  );
}

/** Below the tool: one raster per section, each proving one sentence of the
 *  copy — the styles' own result, the visitor's real moment, the photo that
 *  grades well. Lazy-loaded; they sit below the fold. */
function StylesFigure() {
  return (
    <figure className="media-figure">
      <DerivedPicture
        src="/images/styles-scandi-room.png"
        alt="A living room in the Scandinavian style: white painted brick wall, pale wood floor, grey fabric sofa and a monstera in even daylight"
        sizes="(max-width: 700px) 92vw, 680px"
      />
      <figcaption>The Scandinavian preset on a living-room photo: brighter exposure, softened colour, a calm pale cast.</figcaption>
    </figure>
  );
}
function WhoItsForFigure() {
  return (
    <figure className="media-figure">
      <DerivedPicture
        src="/images/who-its-for-photo.png"
        alt="A woman unpacking moving boxes in a home she has just moved into"
        sizes="(max-width: 700px) 92vw, 680px"
      />
      <figcaption>Moving day: the moment to see your own room in a new mood before spending on paint or furniture.</figcaption>
    </figure>
  );
}

/** The home's approved first screen: headline and brand-voice line on the
 *  left, the working tool card on the right; the lede and figure follow on a
 *  phone, after the tool. The whole loop sits above the fold at 1440x900. */
export function HomePage({ content }: NativeRouteProps) {
  const t = uiStringsFor("en");
  const display = (content as unknown as { display?: string }).display;
  const heroPoints = (content as unknown as { heroPoints?: readonly string[] }).heroPoints;
  const dateModified = (content as unknown as { schema?: { dateModified?: string } }).schema?.dateModified;
  const updated = dateModified
    ? new Date(`${dateModified}T00:00:00Z`).toLocaleDateString("en-US", { timeZone: "UTC", year: "numeric", month: "long", day: "numeric" })
    : undefined;
  const h1Split = content.h1.includes(" | ")
    ? [content.h1.slice(0, content.h1.indexOf(" | ")), content.h1.slice(content.h1.indexOf(" | ") + 3)]
    : [content.h1, ""];
  return (
    <>
      <SiteHeader />
      <main>
        <section className="first wrap">
          <div className="hero-head">
            <h1>
              {h1Split[0]} <span className="h1-brand">{h1Split[1]}</span>
            </h1>
            {display ? <p className="h1-display">{display}</p> : null}
          </div>
          <div className="tool-slot">
            <RedesignTool toolId="interior" styles={interiorStyles} strings={t} offer={null} />
          </div>
          <div className="hero-lead">
            <div>
              <p className="lede">{renderCopy(content.heroText)}</p>
              {updated ? (
                <p className="table-note">
                  Last updated: <time dateTime={dateModified}>{updated}</time>
                </p>
              ) : null}
              {heroPoints?.length ? (
                <ul className="hero-points">
                  {heroPoints.map((p, i) => (
                    <li key={i}>{renderCopy(p)}</li>
                  ))}
                </ul>
              ) : null}
            </div>
            <SplitRoomFigure />
          </div>
        </section>
        <PageSections
          sections={content.sections}
          faq={content.faq}
          closingAction={<a href="#tool">{t.navCta}</a>}
          media={{ styles: <StylesFigure /> }}
          asides={{ "who-its-for": <WhoItsForFigure /> }}
        />
      </main>
      <SiteFooter />
    </>
  );
}

export default HomePage;
