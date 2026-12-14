import type { ReactNode } from "react";
import { PageSections, renderCopy } from "./SectionBody";
import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";
import { uiStringsFor } from "@/lib/ui-strings";
import type { NativeRouteProps } from "./registry";

/** The AI interior design styles guide: content only, no tool, no sign-in,
 *  no price. The approved copy renders as it is — the same chrome, section
 *  components and FAQ as the other content pages. Its promise is that every
 *  style section ends in a one-click preset of the room redesign tool, so
 *  each style section below carries that preset link, mapped to the closest
 *  preset the tool already ships (the tool's style set is not extended). */
const presetFor: Readonly<Record<string, string>> = {
  "modern-minimal": "modern-minimal",
  "japandi": "warm-classic",
  "scandinavian": "scandinavian",
  "industrial-loft": "industrial",
  "farmhouse-traditional": "warm-classic",
  "coastal-bohemian": "scandinavian",
};

export function StylesPage({ content, config }: NativeRouteProps) {
  const t = uiStringsFor(config.language);
  const ctas = content.ctas ?? [];
  const media: Record<string, ReactNode> = {};
  for (const section of content.sections ?? []) {
    const preset = presetFor[section.id];
    if (preset) {
      media[section.id] = (
        <div className="ss-closing-action">
          <a className="ss-secondary" href={`/redesign-room/?style=${preset}`}>
            {t.stylePresetCta}
          </a>
        </div>
      );
    }
  }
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
          media={media}
          closingAction={<a href="/redesign-room/">{ctas[0]?.label ?? t.navCta}</a>}
        />
      </main>
      <SiteFooter config={config} />
    </>
  );
}

export default StylesPage;
