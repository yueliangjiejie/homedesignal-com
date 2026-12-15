// The words the site's own code writes, in every language the site serves.
//
// Page copy lives in content/*.json. Everything else a visitor reads comes
// from here: a tool's labels, buttons, placeholders, progress and result
// states, error messages and their fixes, aria-labels, the header's and the
// footer's own words. A component never writes a sentence inline.
//
// How a page uses it: the page (a server component) knows its language
// (the resolved locale's code, or siteConfig.language) and passes
// `uiStringsFor(language)` to its "use client" tool as a prop; the tool
// renders `t.someKey`. This module imports nothing, so a client component
// that does import it ships only these strings, never lib/site-config.json.
// A new language is then a data change: add its entry below and its pages
// under /{code}/, and no component changes.

/** Every string the site's code uses, in the primary language. */
const primary = {
  brand: "Homedesignal",
  brandNote: "AI home design",
  menuOpen: "Menu",
  menuClose: "Close menu",
  menuLabel: "Menu",
  navRoomRedesign: "Room Redesign",
  navExteriorDesign: "Exterior Design",
  navToolsLabel: "Tools",
  navCompare: "Compare",
  navDesignStyles: "Design Styles",
  navBeforeAfter: "Before & After",
  navCta: "Redesign a room",
  relatedCompare: "Comparing AI design tools first? Read the [home-design.ai alternatives comparison](/compare/home-design-ai/).",
  stylePresetCta: "See this style on your own room",

  // Tool chrome
  toolSectionTitle: "The tool",
  photoLabel: "Room photo",
  photoLabelExterior: "House photo",
  photoHint: "A clear photo, one room or one facade, JPG or PNG.",
  choosePhoto: "Choose a photo",
  choosePhotoAgain: "Choose another photo",
  dropHere: "Drop the photo here",
  styleLabel: "Style",
  styleLabelExterior: "Improvement",
  surfaceLabel: "Photo shows",
  surfaceInterior: "An interior room",
  surfaceExterior: "A house exterior",
  strengthLabel: "Strength",
  strengthReadout: "Strength {value}",
  start: "Redesign this photo",
  startWaiting: "Add a photo to redesign",
  working: "Working…",
  startOver: "Start over",
  download: "Download the comparison",
  downloadCompare: "Download comparison PNG",
  downloadName: "Download as “{name}”",
  resultShown: "Comparison ready",
  photoMissing: "Add a room photo first — the redesign runs on your photo.",
  photoMissingExterior: "Add a house photo first — the redesign runs on your photo.",
  stageRead: "Reading your photo",
  stageStyle: "Applying {style}",
  stageCompare: "Building the comparison",
  stageDone: "Done",
  compareLabel: "Comparison: original on the left, redesigned on the right",
  compareHandle: "Reveal more or less of the redesigned photo",
  compareBefore: "Original",
  compareAfter: "Redesigned",
  errorDecode: "This file could not be read as an image. Try a JPG or PNG photo.",
  errorTooLarge: "This file is over 30 MB. Trim it or pick a smaller one.",
  workingThumb: "Working on your photo",
  privacyLine: "Runs on your device. The photo never leaves your browser.",
  privacyLineDetail: "Cloud rendering is a separate, paid lane.",
  statusStrip: "Free preview on your own device · no sign-up · no watermark · cloud renders are paid",
  toolBackLink: "Redesign a room free",
  offerTitle: "Liked the preview? Make it photo-real with a cloud render.",
  offerBulletStarter: "Starter: 100 cloud renders a month — $4 for your first month",
  offerBulletPro: "Pro: 200 renders a month at $19.99 — every room, every style",
  offerWorkaround: "The free on-device preview keeps working — no account and no time limit.",

  // Must-have matcher (/compare/home-design-ai/)
  matcherIntro: "Mark what you must have. The matcher checks each tool's own public pages and lists who clears every bar, with the fact that decides it.",
  matcherMatched: "Meets every must-have you picked",
  matcherNone: "No tool meets every one of these. Here is what each misses:",
  matcherAny: "Don't mind",
  matcherMust: "Must have",
  mhFreeNoSignin: "Free without sign-in",
  mhNoWatermark: "No watermark on free results",
  mhCredits: "Credits that never expire",
  mhKeepsLayout: "Keeps your existing layout",
  mhRenderTimes: "Real render times",
  mhMobile: "Full mobile use",
  matcherChecked: "Facts checked against each tool's own pages",

  // Pricing page
  billingLabel: "Billing period",
  billingMonthly: "Monthly",
  billingYearly: "Yearly",
  billingSave: "Save 17% with yearly",
  planCtaFree: "Try the free preview",
  recommended: "Recommended",
  packsTitle: "One-time render packs",
  perRender: "per render",
  planCtaStarterMonthly: "Get Starter — $4 first month",
  planCtaStarterYearly: "Get Starter yearly — $99.99/year",
  planCtaProMonthly: "Get Pro — $19.99/month",
  planCtaProYearly: "Get Pro yearly — $199.99/year",
  planCtaPack40: "Buy 40 renders — $9",
  planCtaPack100: "Buy 100 renders — $19",
  billingPortal: "Manage or cancel your plan",
  tableCheckedNote: "Prices checked",
  tableCheckedNote: "Prices and limits checked",
  pricingNote: "The free preview needs no account — [try it now](/redesign-room/).",

  // Footer
  footerToolHeading: "Tools",
  footerSiteHeading: "Site",
  footerLegalHeading: "Legal",
  footerRights: "© {year} Homedesignal Com",
} satisfies Record<string, string>;

export type UiStringKey = keyof typeof primary;
export type UiStrings = Record<UiStringKey, string>;

/** Each secondary language, keyed by its locale code ("es", "pt"). Written
 * for that market, not translated word for word: its examples, units and
 * genres are the ones its visitors know. A key left out shows the primary
 * text, which QA reports on that locale's pages. */
const translations: Record<string, Partial<UiStrings>> = {
};

/** The strings of one language, the primary text filling any key it lacks. */
export function uiStringsFor(language: string): UiStrings {
  const code = (language || "").trim().toLowerCase();
  const own = translations[code] ?? translations[code.split("-")[0]] ?? {};
  return { ...primary, ...own } as UiStrings;
}

/** Fill "{name}" slots: formatMessage(t.toolErrorTooLarge, { limit: "50 MB" }). */
export function formatMessage(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (slot, name: string) => (name in values ? String(values[name]) : slot));
}

/** A number as this language writes it (1,234.5 or 1.234,5). */
export function formatNumber(value: number, language: string, options?: Intl.NumberFormatOptions): string {
  return new Intl.NumberFormat(language || "en", options).format(value);
}

/** A price in its own currency, as this language writes it (R$ 29,90, 9,99 €). */
export function formatPrice(amount: number, currency: string, language: string): string {
  return new Intl.NumberFormat(language || "en", { style: "currency", currency }).format(amount);
}
