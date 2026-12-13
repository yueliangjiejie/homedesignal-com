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
  photoLabel: "Your room photo",
  photoLabelExterior: "Your house photo",
  photoHint: "A clear photo of one room — JPG, PNG or WebP, up to 20 MB.",
  photoHintExterior: "A straight-on photo of the whole facade — JPG, PNG or WebP, up to 20 MB.",
  choosePhoto: "Choose a photo",
  choosePhotoAgain: "Choose another photo",
  dropHere: "Drop the photo here",
  styleLabel: "Style",
  styleLabelExterior: "Look",
  intensityLabel: "Intensity",
  promptLabel: "Describe the mood (optional)",
  promptLabelExterior: "Describe the change (optional)",
  promptPlaceholder: "e.g. warmer, cozier, brighter",
  promptPlaceholderExterior: "e.g. a warmer roof colour, brighter trim",
  start: "Redesign this photo",
  startWaiting: "Add a room photo to redesign",
  startWaitingExterior: "Add a house photo to redesign",
  working: "Working…",
  startOver: "Start over",
  downloadResult: "Download result",
  shareResult: "Share result",
  shareDone: "Shared.",
  shareCopied: "Copied the redesigned photo to your clipboard.",
  shareFallback: "This browser can't share files directly — download the PNG and share it from there.",
  shareTitle: "Redesigned with Homedesignal.com",
  shareText: "AI home redesign preview — free, in your browser.",
  resultNote: "Redesigned room beside the original — saved as a PNG on your device, ready to download or share. On-device previews take photos up to 20 MB.",
  resultNoteExterior: "Redesigned exterior beside the original — the redesign keeps your home's structure, and the free on-device preview carries no watermark. Saved as a PNG, ready to download or share.",
  photoMissing: "Add a room photo first — the redesign runs on your photo.",
  photoMissingExterior: "Add a house photo first — the redesign runs on your photo.",
  stageRead: "Reading your photo",
  stageStyle: "Applying {style}",
  stageCompare: "Building the comparison",
  stageDone: "Done",
  compareHint: "Drag the divider — original on the left, redesigned on the right.",
  compareHandle: "Reveal more or less of the redesigned photo",
  compareBefore: "Original",
  compareAfter: "Redesigned",
  errorDecode: "This file could not be read as an image. Try a JPG or PNG photo.",
  errorTooLarge: "That file is over 20 MB. Trim it or pick a smaller photo — JPG, PNG or WebP.",
  privacyLine: "Runs on your device. The photo never leaves your browser.",
  privacyLineDetail: "Cloud rendering is a separate, paid lane.",
  statusNoSignup: "No sign-up",
  statusOnDevice: "Runs on your device",
  statusNoWatermark: "No watermark",
  offerTitle: "Liked the preview? Get cloud renders for the real thing.",
  offerBulletPack: "Or the render pack: 100 renders for $24 once — they never expire",
  offerBulletPro: "Photo-real cloud renders, ready in about 10–20 seconds a photo",
  offerWorkaround: "The free on-device preview keeps working — no account and no time limit.",

  // Plan matcher
  matcherEmpty: "No plan meets every must-have at once — pick the plan that misses the least, or use the free preview until one does.",

  // Pricing page
  billingLabel: "Billing period",
  billingMonthly: "Monthly",
  billingYearly: "Yearly",
  billingSave: "Save 17% with yearly",
  planCtaFree: "Try the free preview",
  planCtaProMonthly: "Get Pro — $13/month",
  planCtaProYearly: "Get Pro yearly — $130/year",
  planCtaPack: "Get the render pack — $24 once",
  billingPortal: "Manage or cancel your plan",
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
