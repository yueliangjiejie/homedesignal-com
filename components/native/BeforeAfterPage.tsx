import { PageSections, renderCopy } from "./SectionBody";
import { RedesignTool } from "./RedesignTool";
import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";
import { interiorStyles } from "@/lib/redesign-engine";
import { entryOffer } from "@/lib/entry-offer";
import { uiStringsFor } from "@/lib/ui-strings";
import type { ReactNode } from "react";
import type { NativeRouteProps } from "./registry";

/** AI room design before and after: proof page. The approved copy renders as
 *  it is: the gallery holds the licensed reference photos the copy names,
 *  with their credits, and the same tool that makes the visitor's own pair
 *  sits in the "how your own pair is made" section — the page ends back at
 *  it. No new look, no new tool, no sign-in, no price. */

const figure = (
  src: string,
  alt: string,
  caption: string,
  width: number,
  height: number,
): ReactNode => (
  <figure className="media-figure">
    {/* eslint-disable-next-line @next/next/no-img-element */}
    <img src={src} alt={alt} loading="lazy" width={width} height={height} />
    <figcaption>{caption}</figcaption>
  </figure>
);

const media: Readonly<Record<string, ReactNode>> = {
  // The reference photos the gallery items name, with the credits the copy
  // states: Stanislav Kondratiev, Max Vakhtbovych and Wolf Art via Pexels.
  gallery: (
    <>
      {figure(
        "/images/styles-scandi-room.png",
        "A bright living room with a white brick wall, grey sofa and plants — the Scandinavian look the preset renders toward",
        "Reference photo, Scandinavian living room — Stanislav Kondratiev via Pexels.",
        1880,
        1253,
      )}
      {figure(
        "/images/room-variant-bedroom.png",
        "A bright bedroom with a wrought-iron bed and pale blue quilted bedding — the soft contemporary look the preset renders toward",
        "Reference photo, bedroom — Max Vakhtbovych via Pexels.",
        1880,
        1255,
      )}
      {figure(
        "/images/exterior-house.png",
        "A two-storey brick house with a gabled roof and shrubs at the front — the exterior look the preset renders toward",
        "Reference photo, house exterior — Wolf Art via Pexels.",
        867,
        1300,
      )}
    </>
  ),
  // The copy promises the live tool in this section: "How your own pair is
  // made" reads beside the actual tool.
  "how-samples-made": (
    <RedesignTool kind="interior" styles={interiorStyles} strings={uiStringsFor("en")} offer={entryOffer} />
  ),
};

export function BeforeAfterPage({ content, config }: NativeRouteProps) {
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
          closingAction={<a href="#how-samples-made">Redesign your own room now.</a>}
          media={media}
        />
      </main>
      <SiteFooter config={config} />
    </>
  );
}

export default BeforeAfterPage;
