import type { ComponentType } from "react";

import type { Route, SiteConfig } from "../../lib/site-config";

import type { PageContent } from "../../lib/content";

import HomePage from "./HomePage";
import { DesignPage } from "./DesignPage";
import { BeforeAfterPage } from "./BeforeAfterPage";
import { CompareHomeDesignAiPage } from "./CompareHomeDesignAiPage";
import { CompareRoomGptPage } from "./CompareRoomGptPage";
import { ContactPage } from "./ContactPage";
import { CookiesPage } from "./LegalPage";
import { PricingPage } from "./PricingPage";
import { PrivacyPage } from "./LegalPage";
import RedesignRoomPage from "./RedesignRoomPage";
import { RefundPage } from "./LegalPage";
import { StylesPage } from "./StylesPage";
import { TermsPage } from "./LegalPage";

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
  "/ai-home-design-generator/": DesignPage,
  "/before-after/": BeforeAfterPage,
  "/compare/home-design-ai/": CompareHomeDesignAiPage,
  "/compare/roomgpt/": CompareRoomGptPage,
  "/contact/": ContactPage,
  "/cookies/": CookiesPage,
  "/exterior-design/": DesignPage,
  "/exterior-paint-visualizer/": DesignPage,
  "/ai-living-room-design/": DesignPage,
  "/ai-bedroom-design/": DesignPage,
  "/pricing/": PricingPage,
  "/privacy/": PrivacyPage,
  "/redesign-room/": RedesignRoomPage,
  "/refund/": RefundPage,
  "/styles/": StylesPage,
  "/terms/": TermsPage,
};

