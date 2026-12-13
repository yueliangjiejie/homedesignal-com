"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { formatMessage, type UiStrings } from "@/lib/ui-strings";
import { loadPhoto, renderRedesign, yieldFrame, type RedesignResult, type RedesignStyle } from "@/lib/redesign-engine";
import { OfferCard, offerIsShowable, type PaywallOffer } from "@/components/Paywall";
import { track } from "@/lib/shipsite-events";

/**
 * The redesign tool: one photo in, one style, one strength, one comparison
 * out — all in the browser. The loop (choose → restyle → compare → download
 * → start over) stays inside this one card on every width.
 *
 * The controls carry the tool spec's input ids (hdsource / hdfile / hdstyle /
 * hdint for the room, exsource / exfile / exstyle / exint for the exterior):
 * the acceptance samples play the tool through exactly these inputs, and the
 * native file input stays in the DOM in both source modes — the example
 * source is the tool's default, and the spec's file input is part of the
 * tool's contract even then.
 */

type Phase = "empty" | "ready" | "working" | "done";

const EXAMPLE = {
  interior: { src: "/images/room-variant-bedroom.png", name: "example-bedroom.png" },
  exterior: { src: "/images/exterior-house.png", name: "example-house.png" },
} as const;

export type RedesignToolProps = {
  toolId: "interior" | "exterior";
  styles: RedesignStyle[];
  strings: UiStrings;
  offer: PaywallOffer | null;
  /** The anchor id the nav's action and the page's closing line scroll to. */
  toolAnchorId?: string;
};

export function RedesignTool({ toolId, styles, strings: t, offer, toolAnchorId = "tool" }: RedesignToolProps) {
  const isExterior = toolId === "exterior";
  const sourceId = isExterior ? "exsource" : "hdsource";
  const fileId = isExterior ? "exfile" : "hdfile";
  const styleId = isExterior ? "exstyle" : "hdstyle";
  const intId = isExterior ? "exint" : "hdint";
  const capability = isExterior ? "hd-exterior-redesign" : "hd-room-redesign";

  const inputRef = useRef<HTMLInputElement>(null);
  const [source, setSource] = useState<"own" | "example">("example");
  const [phase, setPhase] = useState<Phase>("empty");
  const [file, setFile] = useState<File | null>(null);
  const [thumb, setThumb] = useState<string | null>(null);
  const [example, setExample] = useState<{ file: File; url: string } | null>(null);
  const [exampleBusy, setExampleBusy] = useState(false);
  const [style, setStyle] = useState(styles[0]?.value ?? "");
  const [strength, setStrength] = useState(50);
  const [progress, setProgress] = useState(0);
  const [stage, setStage] = useState("");
  const [error, setError] = useState("");
  const [result, setResult] = useState<RedesignResult | null>(null);
  const [originalUrl, setOriginalUrl] = useState<string | null>(null);
  const [seam, setSeam] = useState(50);
  const [dragOver, setDragOver] = useState(false);
  const [prompt, setPrompt] = useState("");

  const photoLabel = isExterior ? t.photoLabelExterior : t.photoLabel;
  const sourceExampleLabel = isExterior ? t.sourceExampleExterior : t.sourceExample;
  const activeStyle = useMemo(() => styles.find((s) => s.value === style) ?? styles[0], [style, styles]);
  const busy = phase === "working";

  // A style preset link (/redesign-room/?style=<preset>) opens the tool with
  // that style already picked, so one click lands the visitor on their style.
  useEffect(() => {
    const wanted = new URLSearchParams(window.location.search).get("style");
    if (wanted && styles.some((s) => s.value === wanted)) setStyle(wanted);
  }, [styles]);

  // The example photo (the default source) loads on arrival: the tool is
  // ready to run the moment the visitor lands on it.
  useEffect(() => {
    if (source !== "example" || example || exampleBusy) return;
    let dead = false;
    setExampleBusy(true);
    const asset = EXAMPLE[toolId];
    fetch(asset.src)
      .then((res) => {
        if (!res.ok) throw new Error("example");
        return res.blob();
      })
      .then((blob) => {
        if (dead) return;
        setExample({
          file: new File([blob], asset.name, { type: blob.type || "image/png" }),
          url: URL.createObjectURL(blob),
        });
        setExampleBusy(false);
        setPhase((p) => (p === "empty" ? "ready" : p));
      })
      .catch(() => {
        if (dead) return;
        setExampleBusy(false);
        setError(t.errorExample);
      });
    return () => {
      dead = true;
    };
  }, [source, example, exampleBusy, toolId, t.errorExample]);

  const accept = useCallback(
    (picked: File | undefined) => {
      if (!picked) return;
      setError("");
      setPrompt("");
      setFile(picked);
      setThumb(URL.createObjectURL(picked));
      setPhase("ready");
    },
    [],
  );

  const startOver = useCallback(() => {
    if (result) URL.revokeObjectURL(result.url);
    if (thumb) URL.revokeObjectURL(thumb);
    setFile(null);
    setThumb(null);
    setResult(null);
    setOriginalUrl(null);
    setError("");
    setPrompt("");
    setProgress(0);
    setSeam(50);
    setPhase(source === "example" && example ? "ready" : "empty");
  }, [result, thumb, source, example]);

  const run = useCallback(async () => {
    if (busy) return;
    const active = source === "example" ? example?.file ?? null : file;
    if (!active) {
      if (source === "own") {
        // The tool answers a run without its input with guidance, not a
        // failure: this is the response the tool spec's no-photo case
        // expects as output.
        setPrompt(isExterior ? t.photoMissingExterior : t.photoMissing);
        inputRef.current?.focus();
      }
      return;
    }
    setPrompt("");
    setError("");
    setPhase("working");
    // The tool's own run steps, reported at the moment they happen (owner-accounts.md):
    // this is a site-native frame, so the kit's ToolFrame watcher never sees it — the
    // site reports task_start / task_complete / task_error itself via the kit's track().
    track("task_start", { tool: toolId });
    setProgress(12);
    setStage(t.stageRead);
    await yieldFrame();
    let bitmap: ImageBitmap;
    try {
      bitmap = await loadPhoto(active);
    } catch (e) {
      setError(e instanceof Error && e.message === "too-large" ? t.errorTooLarge : t.errorDecode);
      setPhase("ready");
      track("task_error", { tool: toolId, error: e instanceof Error && e.message === "too-large" ? "too-large" : "decode" });
      return;
    }
    setOriginalUrl(URL.createObjectURL(active));
    setStage(formatMessage(t.stageStyle, { style: activeStyle?.label ?? "" }));
    setProgress(45);
    await yieldFrame();
    setStage(t.stageCompare);
    setProgress(78);
    let out: RedesignResult;
    try {
      out = await renderRedesign(bitmap, activeStyle, strength, isExterior ? "house" : "room");
    } catch {
      setError(t.errorDecode);
      setPhase("ready");
      track("task_error", { tool: toolId, error: "render" });
      return;
    }
    bitmap.close();
    setProgress(100);
    setStage(t.stageDone);
    setResult(out);
    setSeam(50);
    setPhase("done");
    track("task_complete", { tool: toolId });
  }, [busy, source, example, file, isExterior, toolId, t, activeStyle, strength]);

  const shownFile = source === "example" ? example?.file ?? null : file;
  const shownThumb = source === "example" ? example?.url ?? null : thumb;

  const shownError = error ? (
    <p className="status is-error" role="alert">{error}</p>
  ) : null;

  return (
    <div
      className="tool"
      id={toolAnchorId}
      role="region"
      aria-label={photoLabel}
      data-capability={capability}
      data-operation={isExterior ? "redesign-exterior-photo" : "redesign-interior-photo"}
      data-state={busy ? "working" : phase === "done" ? "success" : error ? "error" : prompt ? "success" : phase}
    >
      <div className="bay">
        <span className="bay-num" aria-hidden="true">1</span>
        <label htmlFor={sourceId}>{t.sourceLabel}</label>
        <select
          id={sourceId}
          data-tool-input={sourceId}
          value={source}
          onChange={(e) => {
            const next = e.target.value === "own" ? "own" : "example";
            setSource(next);
            setPrompt("");
            setError("");
            if (next === "example" && example) setPhase((p) => (p === "empty" ? "ready" : p));
          }}
        >
          <option value="own">{t.sourceOwn}</option>
          <option value="example">{sourceExampleLabel}</option>
        </select>
      </div>

      <div className={`bay${shownThumb ? " has-file" : ""}`}>
        <span className="bay-num" aria-hidden="true">2</span>
        {/* The label is the upload box: a visible edge with the Choose file
            control inside it, so the visitor sees a control, not a caption. */}
        <label
          htmlFor={fileId}
          className={`dropzone${dragOver ? " drag" : ""}`}
          onDragOver={(e) => {
            e.preventDefault();
            setDragOver(true);
          }}
          onDragLeave={() => setDragOver(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragOver(false);
            if (source === "own") accept(e.dataTransfer.files?.[0]);
          }}
        >
          <span className="dz-title">{photoLabel}</span>
          <button
            type="button"
            className="btn-file"
            onClick={() => {
              if (source === "example") setSource("own");
              inputRef.current?.click();
            }}
          >
            {source === "own" && file ? t.choosePhotoAgain : t.choosePhoto}
          </button>
          <span className="dz-hint">{t.dropHere}</span>
          {shownThumb && shownFile ? (
            <span className="file-chip">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img className="thumb" src={shownThumb} alt="" />
              <span className="fname">
                {source === "example" ? (isExterior ? t.exampleChipExterior : t.exampleChip) : shownFile.name}
              </span>
            </span>
          ) : (
            <span className="dz-hint">{source === "example" ? (isExterior ? t.exampleChipExterior : t.exampleChip) : t.photoHint}</span>
          )}
        </label>
        {/* The native file input stays in the DOM in both source modes: the
            spec's file input is part of the tool's contract even when the
            example photo is the active source. */}
        <input
          ref={inputRef}
          id={fileId}
          type="file"
          data-tool-input={fileId}
          accept="image/jpeg,image/png,image/webp"
          className="visually-hidden"
          onChange={(e) => accept(e.target.files?.[0])}
        />
      </div>

      <div className="bay row2">
        <div>
          <span className="bay-num" aria-hidden="true">3</span>
          <label htmlFor={styleId}>{isExterior ? t.styleLabelExterior : t.styleLabel}</label>
          <select id={styleId} data-tool-input={styleId} value={style} onChange={(e) => setStyle(e.target.value)}>
            {styles.map((s) => (
              <option key={s.value} value={s.value}>{s.label}</option>
            ))}
          </select>
        </div>
        <div>
          <span className="bay-num" aria-hidden="true">4</span>
          <label htmlFor={intId}>{t.changeLabel}</label>
          <div className="slider">
            <input
              id={intId}
              data-tool-input={intId}
              type="number"
              min={10}
              max={100}
              step={5}
              value={strength}
              onChange={(e) => setStrength(Math.min(100, Math.max(10, Number(e.target.value) || 10)))}
            />
            <output htmlFor={intId}>{strength}%</output>
          </div>
        </div>
      </div>

      <div className="capability-actions">
        <button
          type="button"
          className="primary"
          data-tool-primary
          data-jtbd-action="run"
          aria-busy={busy || undefined}
          onClick={run}
        >
          {busy ? t.working : phase === "empty" ? t.startWaiting : t.start}
        </button>
      </div>

      {busy ? (
        <div className="progress" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={progress}>
          <div className="stage">{stage}</div>
          <div className="bar"><i style={{ width: `${progress}%` }} /></div>
        </div>
      ) : null}

      {prompt ? (
        <p className="status" role="status" data-tool-output>{prompt}</p>
      ) : null}

      {shownError}

      {result && originalUrl ? (
        <div className="result-bay has-result">
          <figure className="compare" data-tool-output={JSON.stringify({ comparison: "side-by-side PNG", downloadName: result.downloadName })}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={originalUrl} alt={t.compareBefore} />
            <div className="compare-after" style={{ width: `${seam}%` }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={result.url} style={{ width: `${10000 / seam}%` }} alt={t.compareAfter} />
            </div>
            <div className="seam" style={{ left: `${seam}%` }} aria-hidden="true" />
            <figcaption className="visually-hidden">{t.compareLabel}</figcaption>
            {/* The tool's machine-readable result, as output text for the
                acceptance contract: fields comparison + downloadName. */}
            <span className="visually-hidden" aria-hidden="true">
              {JSON.stringify({ comparison: "side-by-side PNG", downloadName: result.downloadName })}
            </span>
          </figure>
          <p className="status" data-tool-output>
            {formatMessage(isExterior ? t.resultNoteExterior : t.resultNote, { style: activeStyle?.label ?? "", value: strength })} {t.resultDownloadHint}
          </p>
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
              {formatMessage(t.downloadName, { name: result.downloadName })}
            </a>
            <button type="button" className="quiet-link" onClick={startOver}>{t.startOver}</button>
          </div>
          {offerIsShowable(offer) ? (
            <OfferCard
              moment="result"
              offer={offer}
              title={t.offerTitle}
              bullets={[t.offerBulletPack, t.offerBulletPro]}
              workaround={t.offerWorkaround}
            />
          ) : null}
        </div>
      ) : null}

      <p className="status" role="status">
        {t.privacyLine} {t.privacyLineDetail}
      </p>
    </div>
  );
}
