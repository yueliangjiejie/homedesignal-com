import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";
import { uiStringsFor } from "@/lib/ui-strings";
import { PageSections } from "./SectionBody";
import { RedesignTool } from "./RedesignTool";
import { PaintTool } from "./PaintTool";
import type { NativeRouteProps } from "./registry";

const spaces = [
  ["/ai-living-room-design/", "/brand/lounge.webp", "Living room", "Try a new rug or rethink the seating"],
  ["/ai-bedroom-design/", "/images/room-variant-bedroom.png", "Bedroom", "Compare bedding and bedside furniture"],
  ["/exterior-design/", "/images/exterior-house.png", "House exterior", "Explore cladding and trim"],
  ["/exterior-paint-visualizer/", "/brand/house-ai.webp", "Exterior paint", "Recolor a surface by hand"],
];

export function DesignPage({ route, content }: NativeRouteProps) {
  const exterior = route.contentKey === "exterior-design";
  const room = route.contentKey === "ai-bedroom-design" ? "bedroom" :
    route.contentKey === "ai-living-room-design" ? "living room" : undefined;
  return <>
    <SiteHeader />
    <main className="home tool-page">
      {route.contentKey === "exterior-paint-visualizer" ? <PaintTool heading={content.h1} intro={content.heroText} /> :
        <RedesignTool toolId={exterior ? "exterior" : "interior"} strings={uiStringsFor("en")}
          heading={content.h1} intro={content.heroText} fixedRoom={room} generator={route.contentKey === "generator"} />}
      <nav className="space-links" aria-label="Related design tools">
        {spaces.filter(([url]) => url !== route.path).map(([url, src, name, detail]) =>
          <a href={url} key={url}>
            <img loading="lazy" src={src} alt="" />
            <span>{name} ↗<small>{detail}</small></span>
          </a>)}
      </nav>
      <PageSections sections={content.sections} faq={content.faq}
        closingAction={<a href="#tool">Back to the tool ↑</a>} />
    </main>
    <SiteFooter />
  </>;
}
