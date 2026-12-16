// The comparison-selector's checked facts. One row per tool per condition:
// what each tool's own public pages state (with the page that states it),
// and whether that clears the bar. `meets: false` covers both "stated
// otherwise" and "not stated anywhere, so it cannot be promised here".
// Homedesignal rows point at this site's own pages; Home Design AI's and
// RoomGPT's rows carry the same facts as the site's two comparison pages.
// The checked date is printed beside the selector on the page. Checked
// 2026-12-16.

export type ConditionId = "free" | "no-signup" | "no-watermark" | "exteriors" | "high-res";

export type MatcherFact = {
  /** Whether the tool clears the bar: true only when its own pages state it. */
  meets: boolean;
  /** The fact that decides it, in one sentence. */
  fact: string;
  /** The page that states (or fails to state) it. */
  sourceUrl: string;
  /** Words that name the source page. */
  sourceLabel: string;
};

export type ComparisonTool = {
  id: string;
  name: string;
  href: string;
  facts: Record<ConditionId, MatcherFact>;
};

export const comparisonTools: ComparisonTool[] = [
  {
    id: "homedesignal",
    name: "Homedesignal Com",
    href: "/redesign-room/",
    facts: {
      free: {
        meets: true,
        fact: "The render runs in your browser on the free plan — no account and no payment before a result.",
        sourceUrl: "/redesign-room/",
        sourceLabel: "the redesign page",
      },
      "no-signup": {
        meets: true,
        fact: "Open the page, drop a photo and render: no account, no email.",
        sourceUrl: "/redesign-room/",
        sourceLabel: "the redesign page",
      },
      "no-watermark": {
        meets: true,
        fact: "Downloads are clean image files, on the free render and the paid one alike.",
        sourceUrl: "/pricing/",
        sourceLabel: "the pricing page",
      },
      exteriors: {
        meets: true,
        fact: "A facade or garden photo redesigns in a chosen style with the structure kept intact.",
        sourceUrl: "/exterior-design/",
        sourceLabel: "the exterior page",
      },
      "high-res": {
        meets: true,
        fact: "Pro's cloud renders come out high-resolution in about 20 seconds; the free render stays at screen size.",
        sourceUrl: "/pricing/",
        sourceLabel: "the pricing page",
      },
    },
  },
  {
    id: "home-design-ai",
    name: "Home Design AI",
    href: "https://aihomedesign.com/",
    facts: {
      free: {
        meets: true,
        fact: "A “Start Editing Free” entry exists; the paid service runs from $0.24 per photo.",
        sourceUrl: "https://aihomedesign.com/",
        sourceLabel: "aihomedesign.com",
      },
      "no-signup": {
        meets: false,
        fact: "Editing starts inside an account, so signing up comes before any design.",
        sourceUrl: "https://aihomedesign.com/",
        sourceLabel: "aihomedesign.com",
      },
      "no-watermark": {
        meets: false,
        fact: "Its public pages do not state watermark terms, so a clean download cannot be promised.",
        sourceUrl: "https://aihomedesign.com/",
        sourceLabel: "aihomedesign.com",
      },
      exteriors: {
        meets: false,
        fact: "Its services cover interior listing photos — staging, item removal, day to dusk; no exterior redesign is offered.",
        sourceUrl: "https://aihomedesign.com/",
        sourceLabel: "aihomedesign.com",
      },
      "high-res": {
        meets: false,
        fact: "Its pages do not state the output resolution of the free entry.",
        sourceUrl: "https://aihomedesign.com/",
        sourceLabel: "aihomedesign.com",
      },
    },
  },
  {
    id: "roomgpt",
    name: "RoomGPT",
    href: "https://roomgpt.io/",
    facts: {
      free: {
        meets: false,
        fact: "Its hosted product is a paid SaaS; the free code on GitHub is the earlier version, not the service.",
        sourceUrl: "https://github.com/Nutlope/roomGPT",
        sourceLabel: "github.com/Nutlope/roomGPT",
      },
      "no-signup": {
        meets: false,
        fact: "Using the hosted service means signing in to a paid product.",
        sourceUrl: "https://roomgpt.io/",
        sourceLabel: "roomgpt.io",
      },
      "no-watermark": {
        meets: false,
        fact: "Its site does not state a watermark policy, so we mark that row unconfirmed rather than guess.",
        sourceUrl: "https://roomgpt.io/",
        sourceLabel: "roomgpt.io",
      },
      exteriors: {
        meets: false,
        fact: "Its site presents rooms only; exteriors are not offered.",
        sourceUrl: "https://roomgpt.io/",
        sourceLabel: "roomgpt.io",
      },
      "high-res": {
        meets: false,
        fact: "Its site does not state an output resolution.",
        sourceUrl: "https://roomgpt.io/",
        sourceLabel: "roomgpt.io",
      },
    },
  },
];

export const conditionIds: ConditionId[] = [
  "free",
  "no-signup",
  "no-watermark",
  "exteriors",
  "high-res",
];

/** When the facts behind the selector were last checked against each tool's own pages. */
export const CHECKED_ON = "2026-12-16";
