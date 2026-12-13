"use client";

import { useState } from "react";
import { track } from "@/lib/shipsite-events";
import type { UiStrings } from "@/lib/ui-strings";

export type MustHaveMatcherProps = {
  strings: UiStrings;
};

type FactKey = "freenosignin" | "nowatermark" | "credits" | "layout";

type CompareTool = {
  id: string;
  label: string;
  ours?: boolean;
  facts: Record<FactKey, boolean>;
};

/** The comparison's four verified facts per tool, matching the table the
 *  page states below (checked 9 Dec 2026, per that table's note). */
const TOOLS: CompareTool[] = [
  {
    id: "homedesignal-com",
    label: "Homedesignal Com",
    ours: true,
    facts: { freenosignin: true, nowatermark: true, credits: true, layout: true },
  },
  {
    id: "home-design-ai",
    label: "Home Design AI",
    facts: { freenosignin: false, nowatermark: false, credits: false, layout: true },
  },
  {
    id: "interior-ai",
    label: "Interior AI",
    facts: { freenosignin: false, nowatermark: false, credits: false, layout: true },
  },
  {
    id: "homedesignsai",
    label: "HomeDesignsAI",
    facts: { freenosignin: false, nowatermark: false, credits: false, layout: true },
  },
];

const FIELDS: { key: FactKey; id: string; labelKey: keyof UiStrings }[] = [
  { key: "freenosignin", id: "mhfreenosignin", labelKey: "mhFree" },
  { key: "nowatermark", id: "mhnowatermark", labelKey: "mhWatermark" },
  { key: "credits", id: "mhcredits", labelKey: "mhCredits" },
  { key: "layout", id: "mhlayout", labelKey: "mhLayout" },
];

export function MustHaveMatcher({ strings: t }: MustHaveMatcherProps) {
  const [musts, setMusts] = useState<Record<FactKey, "must" | "any">>({
    freenosignin: "must",
    nowatermark: "must",
    credits: "any",
    layout: "any",
  });
  const [ran, setRan] = useState(false);

  const matches = TOOLS.filter((tool) =>
    FIELDS.every((f) => musts[f.key] === "any" || tool.facts[f.key]),
  );

  function setMust(key: FactKey, value: "must" | "any") {
    track("task_start", { capability: "hd-musthave-matcher", path: location.pathname });
    setMusts((prev) => ({ ...prev, [key]: value }));
    setRan(true);
    track("task_complete", { capability: "hd-musthave-matcher", path: location.pathname });
  }

  const metAll = matches.map((tool) => tool.id);

  return (
    <div
      className="tool mh-tool"
      data-capability="hd-musthave-matcher"
      data-operation="tool-spec"
      data-state={matches.length > 0 ? "result" : "idle"}
    >
      <h3 className="bay-title">{t.mhTitle}</h3>
      <p className="mh-hint">{t.mhHint}</p>
      <div className="mh-controls">
        {FIELDS.map((f) => (
          <div className="field" key={f.id}>
            <label htmlFor={f.id}>{t[f.labelKey]}</label>
            <select
              id={f.id}
              data-tool-input={f.id}
              value={musts[f.key]}
              onChange={(e) => setMust(f.key, e.target.value === "must" ? "must" : "any")}
            >
              <option value="any">{t.mhAny}</option>
              <option value="must">{t.mhMust}</option>
            </select>
          </div>
        ))}
      </div>
      <div
        className="mh-result"
        data-tool-output={JSON.stringify({
          tools: matches.map((tool) => ({ id: tool.id, label: tool.label })),
          metAll,
        })}
      >
        {matches.length > 0 ? (
          <table className="price-table mh-table">
            <thead>
              <tr>
                <th scope="col">{t.mhTool}</th>
                {FIELDS.map((f) => (
                  <th scope="col" key={f.id}>
                    {t[f.labelKey]}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {matches.map((tool) => (
                <tr key={tool.id}>
                  <th scope="row">
                    {tool.label}
                    {tool.ours ? <span className="mh-ours"> — this tool</span> : null}
                  </th>
                  {FIELDS.map((f) => (
                    <td key={f.id}>{tool.facts[f.key] ? t.mhYes : t.mhNo}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p className="empty-note">{t.mhEmpty}</p>
        )}
      </div>
    </div>
  );
}
