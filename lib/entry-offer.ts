// The entry offer, from the pricing contract (free unlimited on-device
// previews; Pro $13/mo · 150 cloud renders, $6 for the first month, new
// customers only; $24 render pack · 100 renders, never expire). The
// lowest-friction paid way in is Pro's first month at $6, so every paywall
// moment leads with it and names the pack only as the comparison.
import type { PaywallOffer } from "@/components/Paywall";

export const entryOffer: PaywallOffer = {
  id: "pro-intro",
  tierId: "pro",
  button: "Get Pro — $6 first month",
  terms: "Then $13/month. New customers only. Cancel anytime.",
  href: "/api/pay/checkout?plan=pro",
};
