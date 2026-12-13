// The entry offer, from the pricing contract (free unlimited on-device
// previews; Pro $13/mo · 40 cloud renders; Starter Pack $6.99 · 20 renders,
// never expire). The cheapest paid way in is the one-time Starter Pack, so
// every paywall moment leads with it and names Pro only as the comparison.
import type { PaywallOffer } from "@/components/Paywall";

export const entryOffer: PaywallOffer = {
  id: "starter-pack-once",
  tierId: "starter-pack",
  button: "Get 20 cloud renders — $6.99",
  terms: "One-time purchase, never expires",
  href: "/api/pay/checkout?plan=starter-pack",
};
