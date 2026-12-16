// The entry offer, from the pricing contract (plan pricing.md): the contract
// carries no intro price or trial, so the lowest-friction paid way in is Pro
// monthly — $15/month with 75 cloud renders at high resolution (Studio, the
// higher tier, is the comparison, never the entry). Every paywall moment
// leads with this offer and names only contract entitlements.
import type { PaywallOffer } from "@/components/Paywall";

export const entryOffer: PaywallOffer = {
  id: "pro",
  tierId: "pro",
  button: "Get Pro — $15/month",
  terms: "75 cloud renders a month at high resolution. Cancel anytime.",
  href: "/api/pay/checkout?plan=pro",
};
