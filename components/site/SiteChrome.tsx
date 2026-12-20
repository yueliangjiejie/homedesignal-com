"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Footer, Header, type HeaderGroup } from "@/components/Layout";
import { AnalyticsTags } from "@/components/site/AnalyticsTags";
import { AccountArea } from "@/components/AccountArea";
import type { SiteConfig } from "@/lib/content";
import { siteConfig as defaultConfig } from "@/lib/site-config";
import { uiStringsFor } from "@/lib/ui-strings";

/**
 * The site's shared header and footer, on the approved home comp's chrome:
 * brand left, the nav links grouped close together, one action at the far right,
 * one drawer below 1024px. Every inner page lives in the footer's columns.
 */

function Brand({ config }: { config: SiteConfig }) {
  return (
    <Link href="/" className="brand" aria-label={`${config.brandName} — home`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={config.brandLogo ?? "/brand/logo.svg"} alt="" width={42} height={42} />
      <span>{config.brandName}</span>
    </Link>
  );
}

function NavLinks({ config, currentPath }: { config: SiteConfig; currentPath?: string }) {
  const here = (href: string) =>
    !!currentPath && (currentPath === href || (href !== "/" && currentPath.startsWith(href)));
  return (
    <>
      <Link href="/styles/" aria-current={here("/styles/") ? "page" : undefined}>Design styles</Link>
      <Link href="/before-after/" aria-current={here("/before-after/") ? "page" : undefined}>Before &amp; after</Link>
      {config.nav.filter((link) => link.href !== "/").map((link) => (
        <Link
          key={link.href}
          href={link.href}
          aria-current={here(link.href) ? "page" : undefined}
        >
          {link.label}
        </Link>
      ))}
    </>
  );
}

export function SiteHeader({ config = defaultConfig, currentPath }: { config?: SiteConfig; currentPath?: string }) {
  const pathname = usePathname();
  currentPath = currentPath ?? (pathname ?? undefined);
  const strings = uiStringsFor(config.language);
  const extra = [
    { label: "Home Design Generator", href: "/ai-home-design-generator/" },
    { label: "Living Room", href: "/ai-living-room-design/" },
    { label: "Bedroom", href: "/ai-bedroom-design/" },
    { label: "Exterior Paint", href: "/exterior-paint-visualizer/" },
    { label: strings.navRoomRedesign, href: "/redesign-room/" },
    { label: strings.navExteriorDesign, href: "/exterior-design/" },
    { label: strings.navCompare, href: "/compare/home-design-ai/" },
  ];
  const group: HeaderGroup = {
    label: strings.navToolsLabel,
    links: extra.map((l) => (
      <Link key={l.href} href={l.href} aria-current={currentPath === l.href ? "page" : undefined}>{l.label}</Link>
    )),
  };
  return (
    <>
      {/* The owner's analytics tags: one loader per page, mounted on the shared chrome. */}
      <AnalyticsTags />
      <Header
        brand={<Brand config={config} />}
        links={<NavLinks config={config} currentPath={currentPath} />}
        group={group}
        actions={
          <>
            {/* Sign in with Google, at the header's right end (owner, 2026-12-04). */}
            <AccountArea />
          </>
        }
        menuLabel={strings.menuLabel}
        className="site-header"
      />
    </>
  );
}

export function SiteFooter({ config = defaultConfig }: { config?: SiteConfig }) {
  const year = new Date().getFullYear();
  return (
    <Footer
      className="site-footer"
      smallprint={
        <>
          <p className="note">{config.footerNote}</p>
          <p>© {year} {config.brandName}</p>
        </>
      }
    >
      {(config.footerGroups ?? []).map((group) => (
        <nav key={group.title} aria-label={group.title}>
          <h3>{group.title}</h3>
          {group.links.map((link) => (
            <a key={link.href} href={link.href}>{link.label}</a>
          ))}
        </nav>
      ))}
    </Footer>
  );
}
