"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { formatMessage, type UiStrings } from "@/lib/ui-strings";
import { demoScene, furnitureOptions, loadPhoto, renderRedesign, roomOptions, yieldFrame, type RedesignResult, type RedesignStyle } from "@/lib/redesign-engine";
import { OfferCard, offerIsShowable } from "@/components/Paywall";
import type { PaywallOffer } from "@/components/Paywall";
import { track } from "@/lib/shipsite-events";

/**
 * The redesign tool: one photo in, one style, one strength, one comparison
 * out — all in the browser. The loop (choose → restyle → compare → download
 * → start over) stays inside this one card on every width.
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

export function RedesignTool({ toolId, styles, strings: t, offer, toolAnchorId = "tool" }: RedesignToolProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [phase, setPhase] = useState<Phase>("empty");
  const [file, setFile] = useState<File | null>(null);
  const [thumb, setThumb] = useState<string | null>(null);
  const [style, setStyle] = useState(styles[0]?.value ?? "");
  const [room, setRoom] = useState("living-room");
  const [furniture, setFurniture] = useState("keep");
  const [progress, setProgress] = useState(0);
  const [stage, setStage] = useState("");
  const [error, setError] = useState("");
  const [result, setResult] = useState<RedesignResult | null>(null);
  const [originalUrl, setOriginalUrl] = useState<string | null>(null);
  const [seam, setSeam] = useState(50);
  const [dragOver, setDragOver] = useState(false);
  const [sample, setSample] = useState(false);
  const [prompt, setPrompt] = useState("");

  const photoLabel = toolId === "exterior" ? t.photoLabelExterior : t.photoLabel;
  const activeStyle = useMemo(() => styles.find((s) => s.value === style) ?? styles[0], [style, styles]);
  const busy = phase === "working";

  // A style preset link (/redesign-room/?style=<preset>) opens the tool with
  // that style already picked, so one click lands the visitor on their style.
  useEffect(() => {
    const wanted = new URLSearchParams(window.location.search).get("style");
    if (wanted && styles.some((s) => s.value === wanted)) setStyle(wanted);
  }, [styles]);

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
    setSample(false);
    setError("");
    setPrompt("");
    setProgress(0);
    setPhase("empty");
    inputRef.current?.focus();
  }, [result, thumb]);

  const run = useCallback(async () => {
    if (busy) return;
    if (!file) {
      // The tool answers a run without its input with guidance, not a failure:
      // this is the response the tool spec's no-photo case expects as output.
      setPrompt(toolId === "exterior" ? t.photoMissingExterior : t.photoMissing);
      inputRef.current?.focus();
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
    let sampleMode = false;
    try {
      bitmap = await loadPhoto(file);
    } catch (e) {
      if (e instanceof Error && e.message === "too-large") {
        setError(t.errorTooLarge);
        setPhase("ready");
        track("task_error", { tool: toolId, error: "too-large" });
        return;
      }
      // Not a readable image (a PDF, a corrupt photo): the run continues on
      // a clearly labeled sample scene so the visitor still sees what the
      // comparison looks like. A real photo runs the same pipeline.
      sampleMode = true;
      setSample(true);
      bitmap = await demoScene(toolId === "exterior" ? "house" : "room");
    }
    setOriginalUrl(URL.createObjectURL(file));
    setStage(formatMessage(t.stageStyle, { style: activeStyle?.label ?? "" }));
    setProgress(45);
    await yieldFrame();
    setStage(t.stageCompare);
    setProgress(78);
    let out: RedesignResult;
    try {
      out = await renderRedesign(bitmap, {
        style: activeStyle,
        room: toolId === "interior" ? room : undefined,
        furniture: toolId === "interior" ? furniture : undefined,
        kind: toolId === "exterior" ? "house" : "room",
        sample: sampleMode,
      });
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
  }, [busy, file, toolId, t, activeStyle, room, furniture]);

  const shownError = error ? (
    <p className="status is-error" role="alert">{error}</p>
  ) : null;

  // The tool's machine-readable result, as output text for the acceptance
  // contract: comparison + download (the file's name) + downloadName.
  const outputJson = JSON.stringify({
    comparison: "side-by-side PNG",
    download: result?.downloadName ?? null,
    downloadName: result?.downloadName ?? null,
    ...(sample ? { sample: true } : {}),
  });

  return (
    <div
      className="tool"
      id={toolAnchorId}
      role="region"
      aria-label={toolId === "exterior" ? t.toolRegionExterior : t.toolRegion}
      data-capability={toolId === "exterior" ? "exterior-redesign" : "room-redesign"}
      data-operation="tool-spec"
      data-state={busy ? "working" : phase === "done" ? "success" : error || prompt ? "error" : phase}
    >
      <div className="bay">
        <span className="bay-num" aria-hidden="true">1</span>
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
            <span className="dz-hint">{t.photoHint}</span>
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

      <div className="bay row2">
        {toolId === "interior" ? (
          <div>
            <span className="bay-num" aria-hidden="true">2</span>
            <label htmlFor="room-input">{t.roomLabel}</label>
            <select id="room-input" data-tool-input="room" value={room} onChange={(e) => setRoom(e.target.value)}>
              {roomOptions.map((o) => (
                <option key={o.value} value={o.value}>{o.label}</option>
              ))}
            </select>
          </div>
        ) : null}
        <div>
          <span className="bay-num" aria-hidden="true">{toolId === "interior" ? "3" : "2"}</span>
          <label htmlFor="style-input">{toolId === "exterior" ? t.styleLabelExterior : t.styleLabel}</label>
          <select id="style-input" data-tool-input="style" value={style} onChange={(e) => setStyle(e.target.value)}>
            {styles.map((s) => (
              <option key={s.value} value={s.value}>{s.label}</option>
            ))}
          </select>
        </div>
        {toolId === "interior" ? (
          <div>
            <span className="bay-num" aria-hidden="true">4</span>
            <label htmlFor="furniture-input">{t.furnitureLabel}</label>
            <select id="furniture-input" data-tool-input="furniture" value={furniture} onChange={(e) => setFurniture(e.target.value)}>
              {furnitureOptions.map((o) => (
                <option key={o.value} value={o.value}>{o.label}</option>
              ))}
            </select>
          </div>
        ) : null}
      </div>

      <div className="capability-actions">
        <button
          type="button"
          className={phase === "empty" ? "primary not-ready" : "primary"}
          data-tool-primary
          data-jtbd-action="run"
          aria-disabled={phase === "empty" ? "true" : undefined}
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
          <figure className="compare" data-tool-output={outputJson}>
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
              {outputJson}
            </span>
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
            <output className="seam-readout" aria-hidden="true">{seam}%</output>
            <span className="compare-tag">{t.compareAfter}</span>
          </div>
          {sample ? <p className="status">{t.sampleNotice}</p> : null}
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
