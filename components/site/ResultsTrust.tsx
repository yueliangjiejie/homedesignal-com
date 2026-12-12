"use client";

import { useEffect, useState } from "react";

/**
 * The trust line beside the offer (owner request orq_r1jlwt4l1c): the
 * refund and cancellation commitment beside the plans, plus this week's
 * real results count, read from the site's own event store. The count is
 * never invented: until the fetch answers, the number is simply not shown.
 */
export function ResultsTrust() {
  const [count, setCount] = useState<number | null>(null);
  useEffect(() => {
    let live = true;
    fetch("/api/_site/weekly-results")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (live && d && typeof d.count === "number") setCount(d.count);
      })
      .catch(() => {});
    return () => {
      live = false;
    };
  }, []);
  return (
    <div>
      <p className="plans-note">
        Refunds and cancellation: Pro can be cancelled any time, you keep your
        renders until the end of the period you paid for, and refunds follow
        the <a href="/refund/">refund policy</a>.
      </p>
      {count !== null ? (
        <p className="plans-note">
          Real redesigns completed here in the last 7 days:{" "}
          <strong>{count}</strong>.
        </p>
      ) : null}
    </div>
  );
}

export default ResultsTrust;
