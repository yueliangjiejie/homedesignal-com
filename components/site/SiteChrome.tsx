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
      <img src={config.brandLogo ?? "/brand/logo.svg"} alt="" width={30} height={30} />
      <span>{config.brandName}</span>
    </Link>
  );
}

function NavLinks({ config, currentPath }: { config: SiteConfig; currentPath?: string }) {
  const here = (href: string) =>
    !!currentPath && (currentPath === href || (href !== "/" && currentPath.startsWith(href)));
  return (
    <>
      {config.nav.map((link) => (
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
    { label: strings.navRoomRedesign, href: "/redesign-room/" },
    { label: strings.navExteriorDesign, href: "/exterior-design/" },
    { label: strings.navCompare, href: "/compare/home-design-ai/" },
    { label: strings.navDesignStyles, href: "/styles/" },
    { label: strings.navBeforeAfter, href: "/before-after/" },
  ];
  const group: HeaderGroup = {
    label: strings.navToolsLabel,
    links: [
      ...extra.map((l) => (
        <Link key={l.href} href={l.href} aria-current={currentPath === l.href ? "page" : undefined}>{l.label}</Link>
      )),
      // The account rides in the phone menu as a list (chrome contract); the
      // chrome CSS keeps this copy out of the desktop Tools drop.
      <span key="account" className="account-drawer"><AccountArea layout="list" /></span>,
    ],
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
            <a className="nav-cta" href="/#tool">{strings.navCta}</a>
            {/* Sign in with Google, at the header's right end (owner, 2026-12-04).
                The slot span is what a phone hides: below the header's breakpoint
                the account moves into the drawer (layout="list"). */}
            <span className="account-inline"><AccountArea /></span>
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
