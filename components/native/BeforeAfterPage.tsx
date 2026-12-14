import { PageSections, renderCopy } from "./SectionBody";
import { RedesignTool } from "./RedesignTool";
import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";
import { interiorStyles } from "@/lib/redesign-engine";
import { uiStringsFor } from "@/lib/ui-strings";
import { DerivedPicture } from "@/components/site/DerivedPicture";
import type { ReactNode } from "react";
import type { NativeRouteProps } from "./registry";

/** AI room design before and after: proof page. The approved copy renders as
 *  it is; every pair below is a real output of the site's own redesign tool
 *  (its composed comparison image, generated with the live engine), and the
 *  same tool the pairs came from sits in the last section. No new look, no
 *  new tool, no sign-in, no price. */

const figure = (
  src: string,
  alt: string,
  caption: string,
  width: number,
  height: number,
): ReactNode => (
  <figure className="media-figure">
    <DerivedPicture src={src} alt={alt} width={width} height={height} sizes="(max-width: 700px) 92vw, 680px" />
    <figcaption>{caption}</figcaption>
  </figure>
);

const media: Readonly<Record<string, ReactNode>> = {
  // "one real living room photo was run through the tool three times":
  // the same room photo, the same style, three strengths of the live engine.
  strength: (
    <>
      {figure(
        "/images/before-after/living-room-strength-30.png",
        "Before and after: the same living room photo, subtle redesign strength 30 of 100",
        "Real tool output — subtle: strength 30 of 100, one style, same photo.",
        3616,
        1203,
      )}
      {figure(
        "/images/before-after/living-room-strength-60.png",
        "Before and after: the same living room photo, medium redesign strength 60 of 100",
        "A step for reading any pair: trace one piece of furniture across the seam — at the middle settings its footprint stays put while its material and shape change.",
        3616,
        1203,
      )}
      {figure(
        "/images/before-after/living-room-strength-85.png",
        "Before and after: the same living room photo, bold redesign strength 85 of 100",
        "A limit to plan with: the higher the setting, the more the redesign commits to one direction — pick the run that matches the changes you would actually pay for, and set the same strength in the tool below.",
        3616,
        1203,
      )}
    </>
  ),
  pairs: (
    <>
      {figure(
    // Source photo: Naomi Hébert, "Kitchen (Unsplash).jpg", pre-2017-06-05
    // Unsplash upload via Wikimedia Commons, CC0 1.0 (verified on the
    // Commons file page); the after frame is this site's own engine output.
    "/images/before-after/kitchen-before-after.png",
    "Before and after: one kitchen photo redesigned, layout untouched",
    "Real tool output — strength 60 of 100, warm classic, layout untouched.",
    2566,
    850,
      )}
      {figure(
    "/images/before-after/bedroom-before-after.png",
    "Before and after: one bedroom photo redesigned into softer, warmer tones",
    "Real tool output — strength 45 of 100, warm classic: softer tones, warmer light.",
    3616,
    1205,
      )}
    </>
  ),
  exterior: figure(
    "/images/before-after/exterior-before-after.png",
    "Before and after: the same house photo with a curb-appeal refresh",
    "Real tool output — curb-appeal refresh at strength 60 of 100, same roofline.",
    1740,
    1300,
  ),
  // The copy promises the live tool here: "The tool sits directly below."
  "run-your-own": (
    <RedesignTool toolId="interior" styles={interiorStyles} strings={uiStringsFor("en")} offer={null} />
  ),
};

export function BeforeAfterPage({ content, config }: NativeRouteProps) {
  const ctas = content.ctas ?? [];
  return (
    <>
      <SiteHeader config={config} />
      <main id="main">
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
          closingAction={<a href="/redesign-room/">Redesign your own room now.</a>}
          media={media}
        />
      </main>
      <SiteFooter config={config} />
    </>
  );
}

export default BeforeAfterPage;
