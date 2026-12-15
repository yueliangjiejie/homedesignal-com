"use client";

// The must-have matcher: six bars a visitor can demand, three tools checked
// against their own public pages (lib/matcher-data.ts). Live lookup — a
// changed select recomputes at once, no start button. The output names the
// tools that clear every picked bar, each with the fact that decides it and
// its source link; when nothing clears them all, it says what each misses.

import { useState } from "react";

import { Field, Fields } from "@/components/Layout";
import { CHECKED_ON, matcherTools, mustHaveIds, type MustHaveId } from "@/lib/matcher-data";
import type { UiStrings } from "@/lib/ui-strings";

export type MatcherToolProps = {
  /** The page's language pack (uiStringsFor), passed in — a client tool never imports site config. */
  strings: UiStrings;
  /** The section's anchor; a page's closing action links back to it. */
  toolAnchorId?: string;
};

const LABEL_KEYS: Record<MustHaveId, keyof UiStrings> = {
  "free-no-signin": "mhFreeNoSignin",
  "no-watermark": "mhNoWatermark",
  "credits-never-expire": "mhCredits",
  "keeps-layout": "mhKeepsLayout",
  "real-render-times": "mhRenderTimes",
  "full-mobile": "mhMobile",
};

export function MatcherTool({ strings: t, toolAnchorId = "tool" }: MatcherToolProps) {
  const [choices, setChoices] = useState<Record<MustHaveId, "must" | "any">>(() => {
    const initial = {} as Record<MustHaveId, "must" | "any">;
    for (const id of mustHaveIds) initial[id] = "any";
    return initial;
  });

  const picked = mustHaveIds.filter((id) => choices[id] === "must");
  const matches =
    picked.length === 0 ? [] : matcherTools.filter((tool) => picked.every((id) => tool.facts[id].meets));
  const none = picked.length > 0 && matches.length === 0;

  const onChoice = (id: MustHaveId, next: string) => {
    setChoices((prev) => ({ ...prev, [id]: next === "must" ? "must" : "any" }));
  };

  const label = (id: MustHaveId) => t[LABEL_KEYS[id]];

  return (
    <section
      id={toolAnchorId}
      className="tool"
      data-tool=""
      data-capability="must-have-matcher"
      data-operation="match"
      data-state={picked.length > 0 ? "success" : "idle"}
    >
      <div className="matcher">
        <Fields className="matcher-controls">
          {mustHaveIds.map((id) => (
            <Field key={id} label={label(id)} htmlFor={`matcher-${id}`}>
              <select
                id={`matcher-${id}`}
                className="control-select"
                data-tool-input={id}
                value={choices[id]}
                onChange={(event) => onChoice(id, event.target.value)}
              >
                <option value="any">{t.matcherAny}</option>
                <option value="must">{t.matcherMust}</option>
              </select>
            </Field>
          ))}
        </Fields>
        <div className="matcher-out" data-tool-output="" aria-live="polite">
          {picked.length === 0 ? (
            <p className="matcher-intro">{t.matcherIntro}</p>
          ) : none ? (
            <>
              <p className="matcher-verdict">{t.matcherNone}</p>
              <ul className="matcher-list">
                {matcherTools.map((tool) => (
                  <li key={tool.id} className="matcher-miss">
                    <strong>{tool.name}</strong>{" "}
                    <span>
                      {picked
                        .filter((id) => !tool.facts[id].meets)
                        .map((id) => label(id))
                        .join(" · ")}
                    </span>
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <>
              <p className="matcher-verdict">{t.matcherMatched}</p>
              <ul className="matcher-list">
                {matches.map((tool) => (
                  <li key={tool.id} className="matcher-match">
                    <h3>{tool.name}</h3>
                    <dl>
                      {picked.map((id) => (
                        <div key={id} className="matcher-fact">
                          <dt>{label(id)}</dt>
                          <dd>
                            {tool.facts[id].fact}{" "}
                            <a
                              href={tool.facts[id].sourceUrl}
                              {...(tool.facts[id].sourceUrl.startsWith("http")
                                ? { target: "_blank", rel: "noopener noreferrer" }
                                : {})}
                            >
                              {tool.facts[id].sourceLabel}
                            </a>
                          </dd>
                        </div>
                      ))}
                    </dl>
                    <a className="matcher-open" href={tool.href}>
                      {tool.name}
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
