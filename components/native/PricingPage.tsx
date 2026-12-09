import { PageSections, renderCopy } from "./SectionBody.tsx";
import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";
import { uiStringsFor } from "@/lib/ui-strings";
import type { NativeRouteProps } from "./registry.tsx";

/** The pricing page: the plans laid out for comparison; checkout and sign-in
 *  are not open yet (free-first launch), so nothing here is buyable today. */
export function PricingPage({ content, config, route }: NativeRouteProps) {
  return (
    <>
      <SiteHeader config={config} currentPath={route.path} />
      <main>
        <section className="page-head wrap">
          <h1>{content.h1}</h1>
          <p className="lede">{renderCopy(content.description)}</p>
          <p className="small-note">
            Checkout and sign-in open soon. Free previews need no account today —{" "}
            <a href="/redesign-room/">try one now</a>.
          </p>
        </section>
        <PageSections
          sections={content.sections}
          faq={content.faq}
          closingAction={<a href="/redesign-room/">Redesign a room free</a>}
        />
      </main>
      <SiteFooter config={config} />
    </>
  );
}

export default PricingPage;
