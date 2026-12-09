import { PageSections } from "./SectionBody.tsx";
import { RedesignTool } from "./RedesignTool.tsx";
import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";
import { interiorStyles } from "@/lib/redesign-engine";
import { uiStringsFor } from "@/lib/ui-strings";
import { entryOffer } from "@/lib/entry-offer";
import type { NativeRouteProps } from "./registry.tsx";

/** The home's approved first screen: headline, one line, the split-room
 *  figure drawn in code, and the working tool — all above the fold. */
export function HomePage({ content }: NativeRouteProps) {
  const t = uiStringsFor("en");
  return (
    <>
      <SiteHeader />
      <main>
        <section className="first wrap">
          <div className="hero">
            <h1>{content.h1}</h1>
            <p className="display">A redesign that knows which walls to keep.</p>
            <p className="lede">
              Upload a photo of one room, choose a design style, and get a redesigned image of that
              same room — free, on your device.
            </p>
            <figure className="hero-figure">
              <svg viewBox="0 0 640 300" role="img" aria-label="One room drawn twice side by side, split by a brass divider: bare plaster wall and floor on the left, the same room with a warm Scandinavian palette and furniture on the right">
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
          </div>
        </section>
        <PageSections
          sections={content.sections}
          faq={content.faq}
          closingAction={<a href="#tool">Redesign your room above.</a>}
          toolNode={<RedesignTool toolId="interior" styles={interiorStyles} strings={t} offer={entryOffer} />}
        />
      </main>
      <SiteFooter />
    </>
  );
}

export default HomePage;
