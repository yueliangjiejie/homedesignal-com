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
  sourceLabel: "Photo source",
  sourceOwn: "My own photo",
  sourceExample: "Use an example room",
  sourceExampleExterior: "Use an example house",
  exampleChip: "Example: a real bedroom photo, already on the page",
  exampleChipExterior: "Example: a real house photo, already on the page",
  photoLabel: "Room photo",
  photoLabelExterior: "House photo",
  photoHint: "A clear photo, one room or one facade, JPG or PNG.",
  choosePhoto: "Choose a photo",
  choosePhotoAgain: "Choose another photo",
  dropHere: "Drop the photo here",
  styleLabel: "Design style",
  styleLabelExterior: "Improvement",
  changeLabel: "How much to change",
  start: "Redesign this photo",
  startWaiting: "Add a photo to redesign",
  working: "Working…",
  startOver: "Start over",
  download: "Download the comparison",
  downloadName: "Download “{name}”",
  resultShown: "Comparison ready",
  resultNote: "Same walls, windows and layout kept — {style} at {value}%: colours, light and finish restyled.",
  resultNoteExterior: "Same structure, roofline and openings kept — {style} at {value}%: materials and palette restyled.",
  resultDownloadHint: "Use the Download button to save the full-size comparison.",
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
  offerTitle: "Liked the preview? Get cloud renders for the real thing.",
  offerBulletPack: "160 cloud renders for $6.99 — one purchase, never expire",
  offerBulletPro: "Or Pro at $13/month: 640 cloud renders every month",
  offerWorkaround: "The free on-device preview keeps working — no account and no time limit.",
  cloudNotConnected: "Cloud rendering is not connected on this deployment yet — your renders run on your device, free, until it is.",
  cloudKeep: "Keep a copy of my photo for one day to test quality",
  cloudStage: "Rendering in the cloud — this usually takes under a minute",
  cloudQuotaTitle: "Out of cloud renders for now",
  cloudQuotaFreeLabel: "Free plan",
  cloudQuotaPaidLabel: "With the pack",
  cloudResultNote: "Cloud render on a stronger model — the walls, windows and layout stay as photographed; {style} applied at {value}%.",

  errorRender: "Something went wrong while restyling — try again.",
  errorExample: "The example photo could not be loaded — check your connection and try again.",

  // Must-have matcher (compare page)
  mhTitle: "Find your tool",
  mhHint: "Pick what you must have — the table keeps only the tools that meet it.",
  mhFree: "Free without sign-in",
  mhWatermark: "No watermark on free results",
  mhCredits: "Credits that never expire",
  mhLayout: "Keeps your existing layout",
  mhAny: "Not required",
  mhMust: "Must have",
  mhEmpty: "No tool in this comparison meets all of those must-haves yet.",
  mhYes: "Yes",
  mhNo: "No",
  mhTool: "Tool",

  // Pricing page
  billingLabel: "Billing period",
  billingMonthly: "Monthly",
  billingYearly: "Yearly",
  billingSave: "Save 17% with yearly",
  planCtaFree: "Try the free preview",
  planCtaProMonthly: "Get Pro — $13/month",
  planCtaProYearly: "Get Pro yearly — $130/year",
  planCtaPack: "Get the credit pack — $6.99 once",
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
