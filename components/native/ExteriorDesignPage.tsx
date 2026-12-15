import { PageSections, renderCopy } from "./SectionBody";
import { RedesignTool } from "./RedesignTool";
import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";

import { uiStringsFor } from "@/lib/ui-strings";
import type { NativeRouteProps } from "./registry";

/** The exterior page: a house photo in, the same house restyled out.
 *  Same loop as the room tool, house-grade styles and framing. */
export function ExteriorDesignPage({ content }: NativeRouteProps) {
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
          closingAction={<a href="#tool">Redesign your house exterior now.</a>}
          toolNode={<RedesignTool toolId="exterior" strings={t} offer={null} />}
        />
      </main>
      <SiteFooter />
    </>
  );
}

export default ExteriorDesignPage;
