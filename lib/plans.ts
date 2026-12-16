// The pricing contract's tiers (.shipsite/plan/pricing.md): the numbers every
// page quotes and the Worker's checkout charges — backend/api.mjs TIERS must
// keep matching these. The contract carries no intro price or trial, so no
// struck price appears anywhere; the yearly twins are the monthly rate × 12
// with the contract's ~17% saving.
export type PlanCard = {
  id: string;
  name: string;
  /** The headline price the buyer pays today, e.g. "$15/month". */
  priceMonthly: string;
  /** The yearly twin, e.g. "$150/year" — shown by the billing toggle. */
  priceYearly?: string;
  /** Yearly headline as the per-month equivalent, e.g. "$12.50/month". */
  yearlyPerMonth?: string;
  /** The yearly terms line: what is billed and what it saves. */
  yearlyNote?: string;
  /** What the plan gives, monthly set. */
  monthlyNote: string;
  /** The entry tier the pricing contract names as the recommended one. */
  featured?: boolean;
};

export const planCards: PlanCard[] = [
  {
    id: "free",
    name: "Free",
    priceMonthly: "$0",
    monthlyNote:
      "Free forever. 20 on-device renders a month at standard resolution, watermark-free, no sign-up.",
  },
  {
    id: "pro",
    name: "Pro",
    featured: true,
    priceMonthly: "$15/month",
    monthlyNote:
      "75 cloud renders a month with high-resolution downloads, watermark-free. About 20 seconds each.",
    priceYearly: "$150/year",
    yearlyPerMonth: "$12.50/month",
    yearlyNote: "Billed $150 once a year — save about 17%. The same 75 cloud renders a month.",
  },
  {
    id: "studio",
    name: "Studio",
    priceMonthly: "$39/month",
    monthlyNote:
      "250 cloud renders a month at high resolution, priority queue, and batch jobs of up to 10 photos. Commercial licence included.",
    priceYearly: "$390/year",
    yearlyPerMonth: "$32.50/month",
    yearlyNote: "Billed $390 once a year — save about 17%. The same 250 cloud renders a month.",
  },
];
