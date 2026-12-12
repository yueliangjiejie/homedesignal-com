"use client";

import { useState } from "react";

/** The site's own contact form: posts to the Worker's /api/_site/contact and
 *  says in the status line whether the message was stored. */
export function ContactForm({ heading, intro }: { heading: string; intro?: string }) {
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const data = new FormData(form);
    setBusy(true);
    setStatus("Sending…");
    try {
      const res = await fetch("/api/_site/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: String(data.get("email") ?? ""),
          message: String(data.get("message") ?? ""),
          path: window.location.pathname,
        }),
      });
      if (res.ok) {
        setStatus("Your message was stored — we reply by email.");
        form.reset();
      } else {
        setStatus("The message could not be stored just now. Please try again.");
      }
    } catch {
      setStatus("The message could not be sent — check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="contact-form" data-shipsite-contact onSubmit={submit}>
      <h2>{heading}</h2>
      {intro ? <p>{intro}</p> : null}
      <label htmlFor="contact-email">Your email (for the reply)</label>
      <input id="contact-email" name="email" type="email" required autoComplete="email" />
      <label htmlFor="contact-message">Your message</label>
      <textarea id="contact-message" name="message" rows={6} required />
      <button type="submit" disabled={busy} aria-busy={busy}>
        {busy ? "Sending…" : "Send message"}
      </button>
      <p data-shipsite-status role="status" aria-live="polite">{status}</p>
    </form>
  );
}
