import type { ComponentType } from "react";

import type { Route, SiteConfig } from "../../lib/site-config";

import type { PageContent } from "../../lib/content";

import HomePage from "./HomePage.tsx";
import { ContactPage } from "./ContactPage.tsx";
import { CookiesPage } from "./LegalPage.tsx";
import ExteriorDesignPage from "./ExteriorDesignPage.tsx";
import { PricingPage } from "./PricingPage.tsx";
import { PrivacyPage } from "./LegalPage.tsx";
import RedesignRoomPage from "./RedesignRoomPage.tsx";
import { RefundPage } from "./LegalPage.tsx";
import { TermsPage } from "./LegalPage.tsx";

// AUTO-COMPOSED by the per-route native authoring pass — entries are
// merged per route from each accepted patch; hand edits are overwritten.
// An unregistered route renders the deterministic composition.

export type NativeRouteProps = {
  route: Route;
  content: PageContent;
  config: SiteConfig;
};

export const nativeRoutes: Record<string, ComponentType<NativeRouteProps>> = {
  "/": HomePage,
  "/contact/": ContactPage,
  "/cookies/": CookiesPage,
  "/exterior-design/": ExteriorDesignPage,
  "/pricing/": PricingPage,
  "/privacy/": PrivacyPage,
  "/redesign-room/": RedesignRoomPage,
  "/refund/": RefundPage,
  "/terms/": TermsPage,
};

