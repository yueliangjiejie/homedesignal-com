import { PageSections, renderCopy } from "./SectionBody";
import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";
import type { NativeRouteProps } from "./registry";

/** The legal pages (privacy, terms, cookies, refund): a quiet reading page in
 *  the site's own system — page head, the approved sections in order, any FAQ,
 *  and a close that points back at the tool the policy is about. Legal pages
 *  are drawn the same way, so they share this one skeleton. */
function LegalDoc({ content, config, route, closing }: NativeRouteProps & { closing: string }) {
  return (
    <>
      <SiteHeader config={config} currentPath={route.path} />
      <main id="main">
        <section className="page-head wrap">
          <h1>{content.h1}</h1>
          <p className="lede">{renderCopy(content.description)}</p>
        </section>
        <PageSections
          sections={content.sections}
          faq={content.faq}
          closingAction={<a href="/redesign-room/">{closing}</a>}
        />
      </main>
      <SiteFooter config={config} />
    </>
  );
}

export function PrivacyPage(props: NativeRouteProps) {
  return <LegalDoc {...props} closing="Redesign a room free" />;
}

export function TermsPage(props: NativeRouteProps) {
  return <LegalDoc {...props} closing="Try the free preview" />;
}

export function CookiesPage(props: NativeRouteProps) {
  return <LegalDoc {...props} closing="Redesign a room now" />;
}

export function RefundPage(props: NativeRouteProps) {
  return <LegalDoc {...props} closing="Start with the free preview" />;
}

export default PrivacyPage;
