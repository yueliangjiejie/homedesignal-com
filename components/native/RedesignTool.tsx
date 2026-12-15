"use client";

// The redesign tool: one white workbench card on the warm plaster ground.
// The photo well sits first, the three settings on one row, the primary
// action under them, and the before/after reveal — with its draggable
// paint-chip edge — below. Everything runs on the visitor's own device
// (lib/redesign-engine.ts): the photo never leaves the browser. The
// data-tool contract (inputs, output, state) is what QA drives.

import { useCallback, useEffect, useRef, useState } from "react";

import { Field, Fields, PrimaryAction } from "@/components/Layout";
import { OfferCard } from "@/components/Paywall";
import { entryOffer } from "@/lib/entry-offer";
import {
  exteriorStyles,
  interiorStyles,
  renderRedesign,
  type RedesignResult,
  type StyleDef,
} from "@/lib/redesign-engine";
import { track } from "@/lib/shipsite-events";
import type { UiStrings } from "@/lib/ui-strings";

export type RedesignToolProps = {
  /** Which surface this page's tool serves: "exterior" locks the tool to facades and renames the style field. */
  toolId: "interior" | "exterior";
  /** The page's language pack (uiStringsFor), passed in — a client tool never imports site config. */
  strings: UiStrings;
  /** Accepted for call-site compatibility; the offer comes from the pricing contract (lib/entry-offer.ts). */
  offer?: null;
  /** The section's anchor; a page's closing action links back to it. */
  toolAnchorId?: string;
};

const MAX_FILE_BYTES = 30 * 1024 * 1024;
const TOOL_ID = { interior: "room-redesign-preview", exterior: "exterior-redesign-preview" } as const;

function decodeImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("decode-failed"));
    image.src = url;
  });
}

export function RedesignTool({ toolId, strings: t, toolAnchorId = "tool" }: RedesignToolProps) {
  const locked = toolId === "exterior";
  const toolName = TOOL_ID[toolId];

  const [surface, setSurface] = useState<"interior" | "exterior">(locked ? "exterior" : "interior");
  const [styleId, setStyleId] = useState(locked ? exteriorStyles[0].id : interiorStyles[0].id);
  const [strength, setStrength] = useState(50);
  const [file, setFile] = useState<File | null>(null);
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);
  const [phase, setPhase] = useState<"empty" | "ready" | "working" | "success" | "error">("empty");
  const [result, setResult] = useState<RedesignResult | null>(null);
  const [errorKey, setErrorKey] = useState<"decode" | "tooLarge" | null>(null);
  const [prompted, setPrompted] = useState(false);
  const [seam, setSeam] = useState(50);
  const [dragOver, setDragOver] = useState(false);
  const runsRef = useRef(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const resultRef = useRef<HTMLDivElement>(null);
  const compareRef = useRef<HTMLDivElement>(null);

  const busy = phase === "working";
  const styles: readonly StyleDef[] = surface === "exterior" ? exteriorStyles : interiorStyles;
  const style = styles.find((candidate) => candidate.id === styleId) ?? styles[0];

  // Any changed input makes the shown comparison stale: clear it so the
  // visitor always reads a comparison of the settings above it.
  const stale = useCallback(() => {
    setResult(null);
    setErrorKey(null);
    setPhase(file ? "ready" : "empty");
  }, [file]);

  const onSurface = (next: "interior" | "exterior") => {
    setSurface(next);
    setStyleId((next === "exterior" ? exteriorStyles : interiorStyles)[0].id);
    stale();
  };

  const onStyle = (id: string) => {
    setStyleId(id);
    stale();
  };

  const onStrength = (value: number) => {
    setStrength(value);
    stale();
  };

  const onFiles = (files: FileList | null) => {
    const picked = files && files[0];
    if (!picked) return;
    if (picked.size > MAX_FILE_BYTES) {
      setErrorKey("tooLarge");
      setResult(null);
      setPhase("error");
      return;
    }
    if (!/^image\//.test(picked.type)) {
      setErrorKey("decode");
      setResult(null);
      setPhase("error");
      return;
    }
    if (photoUrl) URL.revokeObjectURL(photoUrl);
    setFile(picked);
    setPhotoUrl(URL.createObjectURL(picked));
    setResult(null);
    setErrorKey(null);
    setPrompted(false);
    setSeam(50);
    setPhase("ready");
  };

  const run = async () => {
    if (busy) return;
    if (!file || !photoUrl) {
      setPrompted(true);
      inputRef.current?.focus();
      return;
    }
    setPrompted(false);
    setPhase("working");
    const retry = runsRef.current > 0;
    runsRef.current += 1;
    track("task_start", { tool: toolName, surface, retry });
    try {
      const image = await decodeImage(photoUrl);
      const next = await renderRedesign({ image, style, strength });
      setResult(next);
      setPhase("success");
      track("task_complete", { tool: toolName });
      const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      requestAnimationFrame(() => {
        resultRef.current?.scrollIntoView({ block: "nearest", behavior: calm ? "auto" : "smooth" });
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : "";
      const key: "decode" | "tooLarge" = message.includes("large") ? "tooLarge" : "decode";
      setErrorKey(key);
      setPhase("error");
      track("task_error", { tool: toolName, reason: key });
    }
  };

  const startOver = () => {
    if (photoUrl) URL.revokeObjectURL(photoUrl);
    setFile(null);
    setPhotoUrl(null);
    setResult(null);
    setErrorKey(null);
    setPrompted(false);
    setStrength(50);
    setSeam(50);
    setPhase("empty");
    if (inputRef.current) inputRef.current.value = "";
  };

  useEffect(() => () => {
    if (photoUrl) URL.revokeObjectURL(photoUrl);
  }, [photoUrl]);

  const moveSeam = (clientX: number) => {
    const box = compareRef.current?.getBoundingClientRect();
    if (!box || box.width === 0) return;
    const pct = ((clientX - box.left) / box.width) * 100;
    setSeam(Math.min(94, Math.max(6, pct)));
  };

  const styleFieldLabel = locked ? t.styleLabelExterior : t.styleLabel;
  const seamValue = Math.round(seam);
  const missingHint = locked ? t.photoMissingExterior : t.photoMissing;

  return (
    <section
      id={toolAnchorId}
      className="tool"
      data-tool=""
      data-capability={toolName}
      data-operation="redesign"
      data-state={phase}
    >
      <div className="bench">
        <div className="bench-controls">
        <div
          className={dragOver ? "well is-over" : "well"}
          data-over={dragOver ? "" : undefined}
          onDragOver={(event) => {
            event.preventDefault();
            setDragOver(true);
          }}
          onDragLeave={() => setDragOver(false)}
          onDrop={(event) => {
            event.preventDefault();
            setDragOver(false);
            onFiles(event.dataTransfer.files);
          }}
        >
          <input
            ref={inputRef}
            id="redesign-photo"
            className="ss-file-input"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            data-tool-input="photo"
            onChange={(event) => onFiles(event.target.files)}
          />
          {photoUrl ? (
            <div className="well-file">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img className="well-thumb" src={photoUrl} alt="" />
              <p className="well-name">{file?.name}</p>
            </div>
          ) : (
            <div className="well-empty">
              <svg className="well-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                <path d="M12 15V4" />
                <path d="m7 9 5-5 5 5" />
                <rect x="4" y="18" width="16" height="3.5" rx="1" />
              </svg>
              <p className="well-drop">{t.dropHere}</p>
            </div>
          )}
          <label className="well-choose" htmlFor="redesign-photo">
            {photoUrl ? t.choosePhotoAgain : t.choosePhoto}
          </label>
          <p className="well-hint">{t.photoHint}</p>
        </div>
        </div>

        <Fields className="bench-fields">
          {locked ? null : (
            <Field label={t.surfaceLabel} htmlFor="redesign-surface">
              <select
                id="redesign-surface"
                className="control-select"
                data-tool-input="surface"
                value={surface}
                onChange={(event) => onSurface(event.target.value === "exterior" ? "exterior" : "interior")}
              >
                <option value="interior">{t.surfaceInterior}</option>
                <option value="exterior">{t.surfaceExterior}</option>
              </select>
            </Field>
          )}
          <Field
            label={styleFieldLabel}
            htmlFor="redesign-style"
            value={
              <span className="chips" aria-hidden="true">
                {style.palette.map((hex) => (
                  <span key={hex} className="chip" style={{ background: hex }} />
                ))}
              </span>
            }
          >
            <select
              id="redesign-style"
              className="control-select"
              data-tool-input={locked ? "direction" : "style"}
              value={style.id}
              onChange={(event) => onStyle(event.target.value)}
            >
              {styles.map((candidate) => (
                <option key={candidate.id} value={candidate.id}>
                  {candidate.label}
                </option>
              ))}
            </select>
          </Field>
          <Field label={t.strengthLabel} htmlFor="redesign-strength" value={`${strength}%`}>
            <input
              id="redesign-strength"
              className="control-number"
              type="number"
              inputMode="numeric"
              min={10}
              max={100}
              step={5}
              placeholder="50"
              value={strength}
              data-tool-input="strength"
              onChange={(event) => onStrength(Number(event.target.value))}
            />
          </Field>
        </Fields>

        <div className="bench-actions">
        <PrimaryAction
          className="bench-run"
          data-tool-action="primary"
          aria-disabled={busy || !file ? true : undefined}
          hint={busy || file ? undefined : missingHint}
          onClick={run}
        >
          {busy ? t.working : file ? t.start : t.startWaiting}
        </PrimaryAction>

        {prompted && !file ? (
          <p className="tool-note" role="status" data-tool-output="">
            {missingHint}
          </p>
        ) : null}
        {errorKey && !busy ? (
          <p className="tool-note is-error" role="alert" data-tool-output="">
            {errorKey === "tooLarge" ? t.errorTooLarge : t.errorDecode}
          </p>
        ) : null}
        </div>

        </div>

        <div className="bench-stage">
        {busy ? (
          <div className="stage-working" role="status">
            <p className="stage-line">{t.workingThumb}</p>
            <div className="stage-progress" role="progressbar" aria-label={t.workingThumb} />
          </div>
        ) : null}

        {result && photoUrl ? (
          <div className="stage-result" ref={resultRef}>
            <div
              ref={compareRef}
              className="compare"
              onPointerDown={(event) => {
                event.currentTarget.setPointerCapture(event.pointerId);
                moveSeam(event.clientX);
              }}
              onPointerMove={(event) => {
                if (event.buttons & 1) moveSeam(event.clientX);
              }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img className="compare-img" src={photoUrl} alt={t.compareBefore} draggable={false} />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                className="compare-img compare-after"
                src={result.previewHref}
                alt={t.compareAfter}
                style={{ clipPath: `inset(0 0 0 ${seam}%)` }}
                draggable={false}
              />
              <div className="compare-edge" style={{ left: `${seam}%` }} aria-hidden="true">
                <span className="compare-grip" />
              </div>
              <span className="compare-tag compare-tag-before">{t.compareBefore}</span>
              <span className="compare-tag compare-tag-after">{t.compareAfter}</span>
            </div>
            <Field
              label={t.compareHandle}
              htmlFor="redesign-seam"
              value={`${seamValue}% ${t.compareAfter}`}
            >
              <input
                id="redesign-seam"
                className="control-range"
                type="range"
                min={6}
                max={94}
                value={seamValue}
                aria-valuetext={`${seamValue}% ${t.compareBefore}, ${100 - seamValue}% ${t.compareAfter}`}
                onChange={(event) => setSeam(Number(event.target.value))}
              />
            </Field>
            <p className="stage-status" data-tool-output="">
              {result.styleLabel} · {t.strengthLabel} {result.strength}% — {t.stageDone}
            </p>
            <div className="stage-actions">
              <a className="stage-download" href={result.href} download={result.downloadName}>
                {t.downloadCompare}
              </a>
              <button type="button" className="ss-secondary" onClick={startOver}>
                {t.startOver}
              </button>
            </div>
            <OfferCard
              moment="result"
              offer={entryOffer}
              title={t.offerTitle}
              bullets={[t.offerBulletStarter, t.offerBulletPro]}
              workaround={t.offerWorkaround}
            />
          </div>
        ) : null}
        </div>
      </div>
      <p className="tool-privacy">{t.privacyLine}</p>
    </section>
  );
}
