import { PageSections, renderCopy } from "./SectionBody.tsx";
import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";
import { ContactForm } from "./ContactForm.tsx";
import type { NativeRouteProps } from "./registry.tsx";

/** The contact page: the form is the first thing the eye lands on; the legal
 *  pages it links to are carried by the footer. */
export function ContactPage({ content, config, route }: NativeRouteProps) {
  const contact = content.sections.find((s) => s.id === "contact");
  return (
    <>
      <SiteHeader config={config} currentPath={route.path} />
      <main>
        <section className="page-head wrap">
          <h1>{content.h1}</h1>
          <p className="lede">{renderCopy(content.description)}</p>
        </section>
        <section className="wrap" id={contact?.id ?? "write-to-us"}>
          <ContactForm
            heading={contact?.title ?? "Write to us"}
            intro={contact?.body}
          />
        </section>
        <PageSections
          sections={content.sections.filter((s) => s.id !== "contact")}
          closingAction={<a href="/redesign-room/">Try a free room redesign</a>}
        />
      </main>
      <SiteFooter config={config} />
    </>
  );
}

export default ContactPage;
