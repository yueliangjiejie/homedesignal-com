"use client";

import { useEffect } from "react";
import { siteConfig } from "@/lib/site-config";

/**
 * The owner's analytics tags, read from siteConfig.analyticsTags and appended
 * to document.head — production build only, never on a preview. Renders
 * nothing. Every id and address comes from the config, so a later id change
 * in the owner's settings needs no code change here, and a missing key loads
 * nothing.
 */

type AnalyticsWindow = Window & {
  dataLayer?: unknown[];
  gtag?: (...args: unknown[]) => void;
  clarity?: ((...args: unknown[]) => void) & { q?: unknown[] };
};

export function AnalyticsTags() {
  useEffect(() => {
    if (process.env.NEXT_PUBLIC_BUILD_ENV !== "production") return;
    const tags = siteConfig.analyticsTags;
    if (!tags) return;
    const w = window as AnalyticsWindow;
    const head = document.head;
    const added = new Set<string>();
    const addScript = (src: string, attrs: Record<string, string> = {}, defer = false) => {
      if (added.has(src)) return;
      added.add(src);
      const script = document.createElement("script");
      script.src = src;
      if (defer) script.defer = true;
      else script.async = true;
      for (const [name, value] of Object.entries(attrs)) script.setAttribute(name, value);
      head.appendChild(script);
    };

    // Google Analytics 4: the gtag bootstrap, then its loader.
    if (tags.ga4) {
      w.dataLayer = w.dataLayer || [];
      w.gtag = function gtag() {
        (w.dataLayer as unknown[]).push(arguments);
      };
      w.gtag("js", new Date());
      w.gtag("config", tags.ga4);
      addScript(`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(tags.ga4)}`);
    }

    // Microsoft Clarity.
    if (tags.clarity) {
      if (!w.clarity) {
        w.clarity = function clarity() {
          const fn = w.clarity as ((...args: unknown[]) => void) & { q?: unknown[] };
          fn.q = fn.q || [];
          fn.q.push(arguments);
        } as ((...args: unknown[]) => void) & { q?: unknown[] };
      }
      addScript(`https://www.clarity.ms/tag/${encodeURIComponent(tags.clarity)}`);
    }

    // Google Tag Manager.
    if (tags.gtm) {
      w.dataLayer = w.dataLayer || [];
      w.dataLayer.push({ "gtm.start": Date.now(), event: "gtm.js" });
      addScript(`https://www.googletagmanager.com/gtm.js?id=${encodeURIComponent(tags.gtm)}`);
    }

    // Cloudflare Web Analytics.
    if (tags.cloudflare) {
      addScript("https://static.cloudflareinsights.com/beacon.min.js", {
        "data-cf-beacon": JSON.stringify({ token: tags.cloudflare }),
      });
    }

    // Plausible (the owner's own src, read from the config, never written here).
    if (tags.plausible?.src) {
      const attrs: Record<string, string> = {};
      if (tags.plausible.domain) attrs["data-domain"] = tags.plausible.domain;
      addScript(tags.plausible.src, attrs, true);
    }
  }, []);

  return null;
}
