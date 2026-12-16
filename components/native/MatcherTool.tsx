"use client";

// The comparison-selector: one must-have condition, one honest answer. The
// select opens on "Free to use" and recomputes on every change — the three
// tools in lib/matcher-data.ts are checked against each condition's own
// public pages, and the list names who clears the bar with the fact that
// decides it and its source. When nothing clears it, the misses are shown
// with what each one states instead.

import { useState } from "react";

import { Field } from "@/components/Layout";
import { CHECKED_ON, comparisonTools, conditionIds, type ConditionId } from "@/lib/matcher-data";
import { track } from "@/lib/shipsite-events";
import type { UiStrings } from "@/lib/ui-strings";

export type MatcherToolProps = {
  /** The page's language pack (uiStringsFor), passed in — a client tool never imports site config. */
  strings: UiStrings;
  /** The section's anchor; a page's closing action links back to it. */
  toolAnchorId?: string;
};

const CONDITION_LABEL_KEYS: Record<ConditionId, keyof UiStrings> = {
  free: "condFree",
  "no-signup": "condNoSignup",
  "no-watermark": "condNoWatermark",
  exteriors: "condExteriors",
  "high-res": "condHighRes",
};

export function MatcherTool({ strings: t, toolAnchorId = "tool" }: MatcherToolProps) {
  const [condition, setCondition] = useState<ConditionId>(conditionIds[0]);

  const matches = comparisonTools.filter((tool) => tool.facts[condition].meets);
  const misses = comparisonTools.filter((tool) => !tool.facts[condition].meets);

  const label = (id: ConditionId) => t[CONDITION_LABEL_KEYS[id]];

  // An instant lookup: track the start and the outcome in the action itself,
  // never the render.
  const onCondition = (id: string) => {
    setCondition(id as ConditionId);
    track("task_start", { tool: "comparison-selector", condition: id });
    const clearing = comparisonTools.filter((tool) => tool.facts[id as ConditionId].meets).length;
    track("task_complete", { tool: "comparison-selector", condition: id, matches: clearing });
  };

  const externalProps = (url: string) =>
    url.startsWith("http") ? { target: "_blank", rel: "noopener noreferrer" } : {};

  return (
    <section
      id={toolAnchorId}
      className="tool"
      data-tool=""
      data-capability="comparison-selector"
      data-operation="tool-spec"
      data-state="success"
    >
      <div className="matcher">
        <Field label={t.matcherCondLabel} htmlFor="matcher-conditions">
          <select
            id="matcher-conditions"
            className="control-select"
            data-tool-input="conditions"
            value={condition}
            onChange={(event) => onCondition(event.target.value)}
          >
            {conditionIds.map((id) => (
              <option key={id} value={id}>
                {label(id)}
              </option>
            ))}
          </select>
        </Field>
        <div className="matcher-out" data-tool-output="" aria-live="polite">
          <h3 className="matcher-title">{t.matcherOutLabel}</h3>
          {matches.length > 0 ? (
            <ul className="matcher-list">
              {matches.map((tool) => (
                <li key={tool.id} className="matcher-match">
                  <h4>{tool.name}</h4>
                  <dl>
                    <div className="matcher-fact">
                      <dt>{label(condition)}</dt>
                      <dd>
                        {tool.facts[condition].fact}{" "}
                        <a href={tool.facts[condition].sourceUrl} {...externalProps(tool.facts[condition].sourceUrl)}>
                          {tool.facts[condition].sourceLabel}
                        </a>
                      </dd>
                    </div>
                  </dl>
                  <a className="matcher-open" href={tool.href}>
                    {tool.name}
                  </a>
                </li>
              ))}
            </ul>
          ) : (
            <>
              <p className="matcher-verdict">{t.matcherNone}</p>
              <ul className="matcher-list">
                {misses.map((tool) => (
                  <li key={tool.id} className="matcher-miss">
                    <strong>{tool.name}</strong> <span>{tool.facts[condition].fact}</span>{" "}
                    <a href={tool.facts[condition].sourceUrl} {...externalProps(tool.facts[condition].sourceUrl)}>
                      {tool.facts[condition].sourceLabel}
                    </a>
                  </li>
                ))}
              </ul>
            </>
          )}
          <p className="matcher-checked">
            {t.matcherChecked} <time dateTime={CHECKED_ON}>{CHECKED_ON}</time>
          </p>
        </div>
      </div>
    </section>
  );
}
