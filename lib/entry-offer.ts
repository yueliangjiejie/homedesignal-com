// The entry offer, from the pricing contract (free unlimited on-device
// previews; Pro $13/mo · 640 cloud renders; $6.99 pack · 160 renders,
// never expire). The cheapest paid way in is the one-time pack, so every
// paywall moment leads with it and names Pro only as the comparison.
import type { PaywallOffer } from "@/components/Paywall";

export const entryOffer: PaywallOffer = {
  id: "pack-once",
  tierId: "pack",
  button: "Get 160 cloud renders — $6.99",
  terms: "One-time purchase, never expires",
  href: "/api/pay/checkout?plan=pack",
};
