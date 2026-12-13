"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { formatMessage, type UiStrings } from "@/lib/ui-strings";
import { loadPhoto, renderRedesign, yieldFrame, type RedesignResult, type RedesignStyle } from "@/lib/redesign-engine";
import { OfferCard, offerIsShowable } from "@/components/Paywall";
import type { PaywallOffer } from "@/components/Paywall";
import { track } from "@/lib/shipsite-events";

/**
 * The redesign tool, on the contract the approved tool specs state:
 * inputs photo / style / prompt / intensity, and the result shows the
 * redesigned photo beside the original under a draggable divider, with
 * Download result and Share result under it. Everything runs in the
 * browser; the loop (choose → restyle → compare → download or share →
 * start over) stays inside this one card on every width.
 */

type Phase = "empty" | "ready" | "working" | "done";

export type RedesignToolProps = {
  toolId: "interior" | "exterior";
  styles: RedesignStyle[];
  strings: UiStrings;
  offer: PaywallOffer | null;
  /** The anchor id the nav's action and the page's closing line scroll to. */
  toolAnchorId?: string;
};

const DEFAULT_INTENSITY: Record<RedesignToolProps["toolId"], number> = { interior: 60, exterior: 70 };
const INTENSITY_MIN = 10;
const INTENSITY_MAX = 100;
/** The wall-colour chip each style tile shows, from the approved paint-chip rack. */
const STYLE_SWATCH: Record<string, string> = {
  "modern-minimal": "#DBD9D3",
  scandinavian: "#F0EBE2",
  industrial: "#8D867A",
  coastal: "#D7E3E3",
  luxury: "#4E463C",
};

export function RedesignTool({ toolId, styles, strings: t, offer, toolAnchorId = "tool" }: RedesignToolProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [phase, setPhase] = useState<Phase>("empty");
  const [file, setFile] = useState<File | null>(null);
  const [thumb, setThumb] = useState<string | null>(null);
  const [style, setStyle] = useState(() => (styles.some((s) => s.value === "scandinavian") ? "scandinavian" : styles[0]?.value ?? ""));
  const [intensity, setIntensity] = useState(DEFAULT_INTENSITY[toolId]);
  const [mood, setMood] = useState("");
  const [progress, setProgress] = useState(0);
  const [stage, setStage] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [result, setResult] = useState<RedesignResult | null>(null);
  const [originalUrl, setOriginalUrl] = useState<string | null>(null);
  const [seam, setSeam] = useState(50);
  const [dragOver, setDragOver] = useState(false);
  const [shareNote, setShareNote] = useState("");

  const photoLabel = toolId === "exterior" ? t.photoLabelExterior : t.photoLabel;
  const activeStyle = useMemo(() => styles.find((s) => s.value === style) ?? styles[0], [style, styles]);
  const busy = phase === "working";
  const hasInput = phase !== "empty";

  // A style preset link (/redesign-room/?style=<preset>) opens the tool with
  // that style already picked, so one click lands the visitor on their style.
  useEffect(() => {
    const wanted = new URLSearchParams(window.location.search).get("style");
    if (wanted && styles.some((s) => s.value === wanted)) setStyle(wanted);
  }, [styles]);

  const accept = useCallback(
    (picked: File | undefined) => {
      if (!picked) return;
      if (thumb) URL.revokeObjectURL(thumb);
      if (originalUrl) URL.revokeObjectURL(originalUrl);
      if (result) URL.revokeObjectURL(result.url);
      setError("");
      setNotice("");
      setShareNote("");
      setFile(picked);
      setThumb(URL.createObjectURL(picked));
      setOriginalUrl(URL.createObjectURL(picked));
      setResult(null);
      setSeam(50);
      setPhase("ready");
    },
    [thumb, originalUrl, result],
  );

  const startOver = useCallback(() => {
    if (result) URL.revokeObjectURL(result.url);
    if (thumb) URL.revokeObjectURL(thumb);
    if (originalUrl) URL.revokeObjectURL(originalUrl);
    setFile(null);
    setThumb(null);
    setResult(null);
    setOriginalUrl(null);
    setError("");
    setNotice("");
    setShareNote("");
    setProgress(0);
    setPhase("empty");
    inputRef.current?.focus();
  }, [result, thumb, originalUrl]);

  const run = useCallback(async () => {
    if (busy) return;
    // Read the picked file from the input too, so a selection made without a
    // change event (a drop, a programmatic pick) still runs on the right photo.
    const photo = file ?? inputRef.current?.files?.[0] ?? null;
    if (!photo) {
      // The tool answers a run without its input with guidance, not a failure:
      // this is the response the tool spec's no-photo case expects as output.
      setNotice(toolId === "exterior" ? t.photoMissingExterior : t.photoMissing);
      inputRef.current?.focus();
      return;
    }
    setNotice("");
    setError("");
    setShareNote("");
    setPhase("working");
    // A site-native frame reports its own run steps via the kit's track():
    // task_start now, task_complete on the result, task_error on a failure.
    track("task_start", { tool: toolId });
    setProgress(12);
    setStage(t.stageRead);
    await yieldFrame();
    let bitmap: ImageBitmap;
    try {
      bitmap = await loadPhoto(photo);
    } catch (e) {
      const tooLarge = e instanceof Error && e.message === "too-large";
      setError(tooLarge ? t.errorTooLarge : t.errorDecode);
      setPhase("ready");
      track("task_error", { tool: toolId, error: tooLarge ? "too-large" : "decode" });
      return;
    }
    const amount = Math.min(INTENSITY_MAX, Math.max(INTENSITY_MIN, Math.round(intensity || DEFAULT_INTENSITY[toolId])));
    setStage(formatMessage(t.stageStyle, { style: activeStyle?.label ?? "" }));
    setProgress(45);
    await yieldFrame();
    setStage(t.stageCompare);
    setProgress(78);
    let out: RedesignResult;
    try {
      out = await renderRedesign(bitmap, activeStyle, amount, toolId === "exterior" ? "house" : "room", mood);
    } catch {
      setError(t.errorDecode);
      setPhase("ready");
      bitmap.close();
      track("task_error", { tool: toolId, error: "render" });
      return;
    }
    bitmap.close();
    setProgress(100);
    setStage(t.stageDone);
    if (result) URL.revokeObjectURL(result.url);
    setResult(out);
    setSeam(50);
    setPhase("done");
    track("task_complete", { tool: toolId });
  }, [busy, file, toolId, t, activeStyle, intensity, mood, result]);

  // Share result: hand the finished PNG to the browser's share sheet where
  // the browser supports files, else copy it to the clipboard; where neither
  // works, say so honestly and leave the download as the way to share.
  const shareResult = useCallback(async () => {
    if (!result) return;
    setShareNote("");
    const blob = await fetch(result.url).then((r) => r.blob());
    const shareFile = new File([blob], result.downloadName, { type: "image/png" });
    const nav = navigator as Navigator & { canShare?: (data: ShareData) => boolean };
    try {
      if (typeof nav.share === "function" && nav.canShare?.({ files: [shareFile] })) {
        await nav.share({ files: [shareFile], title: t.shareTitle, text: t.shareText });
        setShareNote(t.shareDone);
        return;
      }
      throw new Error("no-web-share");
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") return;
      try {
        if (typeof ClipboardItem !== "undefined" && navigator.clipboard && "write" in navigator.clipboard) {
          await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
          setShareNote(t.shareCopied);
          return;
        }
      } catch {
        // fall through to the honest fallback line
      }
      setShareNote(t.shareFallback);
    }
  }, [result, t]);

  const waitingLabel = toolId === "exterior" ? t.startWaitingExterior : t.startWaiting;

  return (
    <div
      className={`tool${file ? " has-file" : ""}`}
      id={toolAnchorId}
      role="region"
      aria-label={photoLabel}
      data-capability={toolId === "exterior" ? "exterior-redesign-preview" : "room-redesign-preview"}
      data-operation={toolId === "exterior" ? "redesign-exterior-photo" : "redesign-room-photo"}
      data-state={busy ? "working" : phase === "done" ? "success" : error ? "error" : notice ? "success" : "idle"}
    >
      <div className="tool-cols">
        <div className="tool-controls">
          <div className="bay">
            {/* The label is the upload box: a visible edge with the Choose file
                control inside it, so the visitor sees a control, not a caption. */}
            <label
              htmlFor="photo-input"
              className={`dropzone${dragOver ? " drag" : ""}`}
              onDragOver={(e) => {
                e.preventDefault();
                setDragOver(true);
              }}
              onDragLeave={() => setDragOver(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragOver(false);
                accept(e.dataTransfer.files?.[0]);
              }}
            >
              <span className="dz-title">{photoLabel}</span>
              <button type="button" className="btn-file" onClick={() => inputRef.current?.click()}>
                {file ? t.choosePhotoAgain : t.choosePhoto}
              </button>
              <span className="dz-hint">{t.dropHere}</span>
              {file && thumb ? (
                <span className="file-chip">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img className="thumb" src={thumb} alt="" />
                  <span className="fname">{file.name}</span>
                </span>
              ) : (
                <span className="dz-hint">{toolId === "exterior" ? t.photoHintExterior : t.photoHint}</span>
              )}
            </label>
            <input
              ref={inputRef}
              id="photo-input"
              type="file"
              data-tool-input="photo"
              accept="image/jpeg,image/png,image/webp"
              hidden
              onChange={(e) => accept(e.target.files?.[0])}
            />
          </div>

          <div className="bay">
            <fieldset className="chips" data-tool-input="style">
              <legend>{toolId === "exterior" ? t.styleLabelExterior : t.styleLabel}</legend>
              <div className="chip-row">
                {styles.map((s) => (
                  <label key={s.value} className={`chip${style === s.value ? " on" : ""}`} title={s.label}>
                    <input
                      type="radio"
                      name="style"
                      value={s.value}
                      checked={style === s.value}
                      onChange={() => setStyle(s.value)}
                    />
                    <span className="chip-swatch" style={{ background: STYLE_SWATCH[s.value] ?? "#CFC9BC" }} aria-hidden="true" />
                    <span className="chip-name">{s.label.split(" — ")[0]}</span>
                  </label>
                ))}
              </div>
            </fieldset>
          </div>

          <div className="bay">
            <label htmlFor="intensity-input">{t.intensityLabel}</label>
            <div className="slider">
              <input
                id="intensity-input"
                data-tool-input="intensity"
                className="input"
                type="number"
                inputMode="numeric"
                min={INTENSITY_MIN}
                max={INTENSITY_MAX}
                step={5}
                value={intensity}
                onChange={(e) => {
                  const next = e.target.valueAsNumber;
                  if (!Number.isNaN(next)) setIntensity(next);
                }}
              />
              <output htmlFor="intensity-input">{Math.round(intensity)}%</output>
            </div>
          </div>

          <div className="bay">
            <label htmlFor="prompt-input">{toolId === "exterior" ? t.promptLabelExterior : t.promptLabel}</label>
            <input
              id="prompt-input"
              data-tool-input="prompt"
              className="input"
              type="text"
              value={mood}
              placeholder={toolId === "exterior" ? t.promptPlaceholderExterior : t.promptPlaceholder}
              onChange={(e) => setMood(e.target.value)}
            />
          </div>

          <div className="capability-actions">
            <button
              type="button"
              className={busy ? "primary progressing" : hasInput ? "primary" : "primary not-ready"}
              data-tool-primary
              data-jtbd-action="run"
              aria-busy={busy || undefined}
              onClick={run}
            >
              {busy ? t.working : hasInput ? t.start : waitingLabel}
            </button>
          </div>

          {busy ? (
            <div className="progress" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={progress} aria-valuetext={`${progress}%`}>
              <div className="stage">{stage}</div>
              <div className="bar"><i style={{ width: `${progress}%` }} /></div>
            </div>
          ) : null}

          {notice ? (
            <p className="status" role="status" data-tool-output>{notice}</p>
          ) : null}

          {error ? <p className="status is-error" role="alert">{error}</p> : null}
        </div>

        <div className="tool-result">
          {result && originalUrl ? (
            <>
              <p className="result-note" data-tool-output>
                {toolId === "exterior" ? t.resultNoteExterior : t.resultNote}
              </p>
              <figure className="compare">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={originalUrl} alt={t.compareBefore} />
                <div className="compare-after" style={{ width: `${seam}%` }}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={result.url} style={{ width: `${10000 / seam}%` }} alt={t.compareAfter} />
                </div>
                <div className="seam" style={{ left: `${seam}%` }} aria-hidden="true" />
                <figcaption>{t.compareHint}</figcaption>
              </figure>
              <div className="compare-controls">
                <span className="compare-tag">{t.compareBefore}</span>
                <input
                  type="range"
                  className="seam-range"
                  min={10}
                  max={90}
                  value={seam}
                  aria-label={t.compareHandle}
                  aria-valuetext={`${seam}%`}
                  onChange={(e) => setSeam(Number(e.target.value))}
                />
                <span className="compare-tag">{t.compareAfter}</span>
              </div>
              <div className="result-actions">
                <a className="btn-dl" href={result.url} download={result.downloadName}>
                  {t.downloadResult}
                </a>
                <button type="button" className="secondary" onClick={shareResult}>{t.shareResult}</button>
                <button type="button" className="quiet-link" onClick={startOver}>{t.startOver}</button>
              </div>
              {shareNote ? <p className="status" role="status">{shareNote}</p> : null}
              {offerIsShowable(offer) ? (
                <OfferCard
                  moment="result"
                  offer={offer}
                  title={t.offerTitle}
                  bullets={[t.offerBulletPro, t.offerBulletPack]}
                  workaround={t.offerWorkaround}
                />
              ) : null}
            </>
          ) : (
            <div className="result-frame">
              <p className="result-privacy">
                {t.privacyLine}
                <br />
                {t.privacyLineDetail}
              </p>
            </div>
          )}
        </div>
      </div>

      <p className="tool-status">{t.statusNoSignup} · {t.statusOnDevice} · {t.statusNoWatermark}</p>
    </div>
  );
}
