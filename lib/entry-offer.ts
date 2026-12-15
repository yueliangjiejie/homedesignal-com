// The entry offer, from the pricing contract (plan pricing.md): Starter
// $9.99/mo with 100 cloud renders and a $4 first month for new customers;
// Pro $19.99/mo with 200; one-time packs 40 renders $9 and 100 renders $19
// (never expire). The lowest-friction paid way in is Starter's first month
// at $4, so every paywall moment leads with it and names Pro only as the
// comparison.
import type { PaywallOffer } from "@/components/Paywall";

export const entryOffer: PaywallOffer = {
  id: "starter-intro",
  tierId: "starter",
  button: "Get Starter — $4 first month",
  terms: "Then $9.99/mo · 100 cloud renders a month",
  href: "/api/pay/checkout?plan=starter",
};
