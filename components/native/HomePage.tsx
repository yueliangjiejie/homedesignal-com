import { PageSections } from "./SectionBody";
import { RedesignTool } from "./RedesignTool";
import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";
import { uiStringsFor } from "@/lib/ui-strings";
import type { NativeRouteProps } from "./registry";

export function HomePage({ content }: NativeRouteProps) {
  return (
    <>
      <SiteHeader />
      <main className="home">
        <RedesignTool toolId="interior" strings={uiStringsFor("en")} home />
        <PageSections
          sections={content.sections}
          faq={content.faq}
          closingAction={<a href="#tool">Try your own photo</a>}
        />
      </main>
      <SiteFooter />
    </>
  );
}

export default HomePage;
