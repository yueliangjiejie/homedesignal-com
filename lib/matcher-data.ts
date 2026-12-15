// The must-have matcher's checked facts. One row per tool per must-have:
// what each tool's own public pages state (with the page that states it),
// and whether that clears the bar. `meets: false` covers both "stated
// otherwise" and "not stated anywhere, so it cannot be promised here".
// Homedesignal rows point at this site's own pages; the checked date is
// printed beside the matcher on the page. Checked 2026-12-15.

export type MustHaveId =
  | "free-no-signin"
  | "no-watermark"
  | "credits-never-expire"
  | "keeps-layout"
  | "real-render-times"
  | "full-mobile";

export type MatcherFact = {
  /** Whether the tool clears the bar: true only when its own pages state it. */
  meets: boolean;
  /** The fact that decides it, in one sentence. */
  fact: string;
  /** The page that states (or fails to state) it. */
  sourceUrl: string;
  sourceLabel: string;
};

export type MatcherTool = {
  id: string;
  name: string;
  href: string;
  facts: Record<MustHaveId, MatcherFact>;
};

export const matcherTools: MatcherTool[] = [
  {
    id: "homedesignal",
    name: "Homedesignal Com",
    href: "/redesign-room/",
    facts: {
      "free-no-signin": { meets: true, fact: "The preview runs on your own device the moment the page loads — no account, no email.", sourceUrl: "/redesign-room/", sourceLabel: "the redesign page" },
      "no-watermark": { meets: true, fact: "The comparison PNG downloads clean; nothing is stamped on it.", sourceUrl: "/redesign-room/", sourceLabel: "the redesign page" },
      "credits-never-expire": { meets: true, fact: "On-device previews are unlimited and free; the $6.99 pack's 160 cloud renders never expire.", sourceUrl: "/pricing/", sourceLabel: "the pricing page" },
      "keeps-layout": { meets: true, fact: "The render re-styles your own photo — walls, windows and furniture stay where they are.", sourceUrl: "/redesign-room/", sourceLabel: "the redesign page" },
      "real-render-times": { meets: true, fact: "The preview renders in about two seconds on your device, with no queue to watch.", sourceUrl: "/redesign-room/", sourceLabel: "the redesign page" },
      "full-mobile": { meets: true, fact: "It runs in the phone's browser at full width — nothing to install.", sourceUrl: "/redesign-room/", sourceLabel: "the redesign page" },
    },
  },
  {
    id: "home-design-ai",
    name: "Home-Design.ai",
    href: "https://home-design.ai/",
    facts: {
      "free-no-signin": { meets: false, fact: "Its toolbox sits behind a credit account, so signing up comes before any design.", sourceUrl: "https://home-design.ai/", sourceLabel: "home-design.ai" },
      "no-watermark": { meets: false, fact: "Its public pages do not state watermark terms for free results, so a clean download cannot be promised.", sourceUrl: "https://home-design.ai/", sourceLabel: "home-design.ai" },
      "credits-never-expire": { meets: false, fact: "Its cheapest entry is a monthly plan, and its credit terms are not stated on its public pricing page.", sourceUrl: "https://home-design.ai/pricing", sourceLabel: "its pricing page" },
      "keeps-layout": { meets: false, fact: "Its pages do not state that a redesign keeps your existing layout.", sourceUrl: "https://home-design.ai/", sourceLabel: "home-design.ai" },
      "real-render-times": { meets: false, fact: "Renders run in its cloud queue, and no render time is published.", sourceUrl: "https://home-design.ai/", sourceLabel: "home-design.ai" },
      "full-mobile": { meets: false, fact: "It opens in a phone browser, but every render waits on its cloud rather than your device.", sourceUrl: "https://home-design.ai/", sourceLabel: "home-design.ai" },
    },
  },
  {
    id: "roomgpt",
    name: "RoomGPT",
    href: "https://www.roomgpt.io/",
    facts: {
      "free-no-signin": { meets: true, fact: "Its dream page starts a design without asking you to sign in first.", sourceUrl: "https://www.roomgpt.io/dream", sourceLabel: "roomgpt.io/dream" },
      "no-watermark": { meets: false, fact: "Its public pages do not state watermark terms for free results, so a clean download cannot be promised.", sourceUrl: "https://www.roomgpt.io/", sourceLabel: "roomgpt.io" },
      "credits-never-expire": { meets: false, fact: "Free use is counted in generations on its sign-in page, not in credits that keep.", sourceUrl: "https://www.roomgpt.io/", sourceLabel: "roomgpt.io" },
      "keeps-layout": { meets: false, fact: "Its pages do not state that a redesign keeps your existing layout.", sourceUrl: "https://www.roomgpt.io/", sourceLabel: "roomgpt.io" },
      "real-render-times": { meets: false, fact: "Renders run in its cloud, and no render time is published.", sourceUrl: "https://www.roomgpt.io/", sourceLabel: "roomgpt.io" },
      "full-mobile": { meets: false, fact: "Its pages do not state full mobile support.", sourceUrl: "https://www.roomgpt.io/", sourceLabel: "roomgpt.io" },
    },
  },
];

export const mustHaveIds: MustHaveId[] = [
  "free-no-signin",
  "no-watermark",
  "credits-never-expire",
  "keeps-layout",
  "real-render-times",
  "full-mobile",
];

/** When the facts behind the matcher were last checked against each tool's own pages. */
export const CHECKED_ON = "2026-12-15";
