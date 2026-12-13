"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  loadPhoto,
  renderRedesign,
  yieldFrame,
  type RedesignResult,
  type RedesignStyle,
} from "@/lib/redesign-engine";
import { formatMessage, type UiStrings } from "@/lib/ui-strings";
import { OfferCard } from "@/components/Paywall";
import type { PaywallOffer } from "@/components/Paywall";

export type ToolKind = "interior" | "exterior";

export type RedesignToolProps = {
  /** interior = hd-room-redesign (rooms), exterior = hd-exterior-redesign (houses). */
  kind: ToolKind;
  styles: readonly RedesignStyle[];
  strings: UiStrings;
  offer: PaywallOffer | null;
};

type ToolError = { code: string; text: string };

/** The example photos ship with the site: a real bedroom, a real house. */
const EXAMPLE: Record<ToolKind, { src: string; name: string }> = {
  interior: { src: "/images/room-variant-bedroom.png", name: "example-bedroom.png" },
  exterior: { src: "/images/exterior-house.png", name: "example-house.png" },
};

const DEFAULT_STYLE: Record<ToolKind, string> = {
  interior: "scandinavian",
  exterior: "modern-minimalist",
};

export function RedesignTool({ kind, styles, strings: t, offer }: RedesignToolProps) {
  const prefix = kind === "exterior" ? "ex" : "hd";
  const sourceId = `${prefix}source`;
  const fileId = `${prefix}file`;
  const styleId = `${prefix}style`;
  const intId = `${prefix}int`;

  const [source, setSource] = useState<"own" | "example">("example");
  const [file, setFile] = useState<File | null>(null);
  const [thumbUrl, setThumbUrl] = useState<string | null>(null);
  const [styleValue, setStyleValue] = useState<string>(() =>
    styles.some((s) => s.value === DEFAULT_STYLE[kind]) ? DEFAULT_STYLE[kind] : styles[0].value,
  );
  const [strengthText, setStrengthText] = useState("60");
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(8);
  const [stage, setStage] = useState("");
  const [error, setError] = useState<ToolError | null>(null);
  const [prompt, setPrompt] = useState("");
  const [result, setResult] = useState<RedesignResult | null>(null);
  const [inputUrl, setInputUrl] = useState<string | null>(null);
  const [seam, setSeam] = useState(50);

  const fileRef = useRef<HTMLInputElement>(null);
  const exampleRef = useRef<File | null>(null);
  const urlsRef = useRef<string[]>([]);
  const resultRef = useRef<HTMLDivElement>(null);

  const activeStyle: RedesignStyle = styles.find((s) => s.value === styleValue) ?? styles[0];
  const ready = source === "example" || file !== null;

  // The styles pages deep-link with ?style=<value>.
  useEffect(() => {
    const wanted = new URLSearchParams(window.location.search).get("style");
    if (wanted && styles.some((s) => s.value === wanted)) setStyleValue(wanted);
  }, [styles]);

  useEffect(
    () => () => {
      urlsRef.current.forEach((u) => URL.revokeObjectURL(u));
      urlsRef.current = [];
    },
    [],
  );

  const keepUrl = useCallback((url: string) => {
    urlsRef.current.push(url);
    return url;
  }, []);

  function pickFile(next: File | null) {
    if (thumbUrl) URL.revokeObjectURL(thumbUrl);
    setFile(next);
    setThumbUrl(next ? URL.createObjectURL(next) : null);
    setPrompt("");
    setError(null);
  }

  function mapError(err: unknown): ToolError {
    const code = err instanceof Error ? err.message : "";
    if (code === "too-large") return { code: "too-large", text: t.errorTooLarge };
    if (code === "decode") return { code: "decode", text: t.errorDecode };
    if (code === "example") return { code: "example", text: t.errorExample };
    return { code: "render", text: t.errorRender };
  }

  const run = useCallback(async () => {
    if (busy) return;
    if (!ready) {
      // The press still answers: it points at the control the tool waits for.
      setPrompt(kind === "exterior" ? t.photoMissingExterior : t.photoMissing);
      setError(null);
      if (source === "own") fileRef.current?.focus();
      return;
    }
    setBusy(true);
    setError(null);
    setPrompt("");
    try {
      setStage(t.stageRead);
      setProgress(10);
      let input: File;
      if (source === "example") {
        if (!exampleRef.current) {
          const res = await fetch(EXAMPLE[kind].src);
          if (!res.ok) throw new Error("example");
          const blob = await res.blob();
          exampleRef.current = new File([blob], EXAMPLE[kind].name, {
            type: blob.type || "image/png",
          });
        }
        input = exampleRef.current;
      } else {
        input = file as File;
      }
      const bitmap = await loadPhoto(input);
      setInputUrl(keepUrl(URL.createObjectURL(input)));

      const strength = Math.min(100, Math.max(10, Math.round(Number(strengthText) || 60)));
      setStage(formatMessage(t.stageStyle, { style: activeStyle.label }));
      setProgress(42);
      await yieldFrame(220);

      const out = await renderRedesign(bitmap, activeStyle, strength, kind === "exterior" ? "house" : "room");

      setStage(t.stageCompare);
      setProgress(84);
      await yieldFrame(200);
      setStage(t.stageDone);
      setProgress(100);
      await yieldFrame(120);

      setResult(out);
      setSeam(50);
    } catch (err) {
      setError(mapError(err));
    } finally {
      setBusy(false);
      if (resultRef.current && typeof window !== "undefined" && window.innerWidth < 1024) {
        const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        resultRef.current.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" });
      }
    }
  }, [busy, ready, source, file, kind, strengthText, activeStyle, t, keepUrl]);

  function startOver() {
    setResult(null);
    setInputUrl(null);
    setError(null);
    setPrompt("");
    setSeam(50);
    setProgress(8);
    setStage("");
  }

  const state = busy ? "working" : error ? "error" : result ? "result" : "idle";
  const strength = Math.min(100, Math.max(10, Math.round(Number(strengthText) || 60)));

  return (
    <div
      className={"tool" + (busy ? " working" : "") + (result ? " has-result" : "")}
      data-capability={kind === "exterior" ? "hd-exterior-redesign" : "hd-room-redesign"}
      data-operation="tool-spec"
      data-state={state}
      data-task-reason={error ? error.code : undefined}
    >
      <div className="bay">
        <label htmlFor={sourceId}>{t.sourceLabel}</label>
        <select
          id={sourceId}
          data-tool-input={sourceId}
          value={source}
          onChange={(e) => {
            setSource(e.target.value === "own" ? "own" : "example");
            setPrompt("");
            setError(null);
          }}
        >
          <option value="own">{t.sourceOwn}</option>
          <option value="example">{kind === "exterior" ? t.sourceExampleExterior : t.sourceExample}</option>
        </select>
        {source === "example" ? (
          <p className="example-chip">{kind === "exterior" ? t.exampleChipExterior : t.exampleChip}</p>
        ) : null}
      </div>

      {source === "own" ? (
        <div className={"bay" + (file ? " has-file" : "")}>
          <label className="bay-label" htmlFor={fileId}>
            {kind === "exterior" ? t.photoLabelExterior : t.photoLabel}
          </label>
          <label
            className="dropzone"
            htmlFor={fileId}
            onDragOver={(e) => {
              e.preventDefault();
              e.currentTarget.classList.add("drag");
            }}
            onDragLeave={(e) => e.currentTarget.classList.remove("drag")}
            onDrop={(e) => {
              e.preventDefault();
              e.currentTarget.classList.remove("drag");
              pickFile(e.dataTransfer.files?.[0] ?? null);
            }}
          >
            <span className="btn-file">{file ? t.choosePhotoAgain : t.choosePhoto}</span>
            {file ? (
              <span className="file-chip">
                {thumbUrl ? <img src={thumbUrl} alt="" /> : null}
                <span>{file.name}</span>
              </span>
            ) : (
              <span className="dz-hint">{t.photoHint}</span>
            )}
          </label>
          <input
            ref={fileRef}
            id={fileId}
            data-tool-input={fileId}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            onChange={(e) => pickFile(e.target.files?.[0] ?? null)}
            className="visually-hidden"
          />
        </div>
      ) : null}

      <div className={"row2" + (kind === "exterior" ? " one" : "")}>
        <div className="field">
          <label htmlFor={styleId}>{kind === "exterior" ? t.styleLabelExterior : t.styleLabel}</label>
          <select
            id={styleId}
            data-tool-input={styleId}
            value={activeStyle.value}
            onChange={(e) => setStyleValue(e.target.value)}
          >
            {styles.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </select>
        </div>
        {kind === "interior" ? (
          <div className="field">
            <label htmlFor={intId}>{t.changeLabel}</label>
            <div className="num-wrap">
              <input
                className="input"
                id={intId}
                data-tool-input={intId}
                type="number"
                min={10}
                max={100}
                step={5}
                value={strengthText}
                onChange={(e) => setStrengthText(e.target.value)}
              />
              <output aria-hidden="true">{strength}%</output>
            </div>
          </div>
        ) : null}
      </div>

      <div className="capability-actions">
        <button
          type="button"
          className={"primary" + (busy ? " progressing" : ready ? "" : " not-ready")}
          aria-disabled={ready || busy ? undefined : true}
          aria-busy={busy || undefined}
          data-jtbd-action="run"
          onClick={run}
        >
          {busy ? t.working : ready ? t.start : t.startWaiting}
        </button>
        {prompt && !error ? (
          <p className="status" role="status">
            {prompt}
          </p>
        ) : null}
        {error ? (
          <p className="status is-error" role="alert">
            {error.text}
          </p>
        ) : null}
      </div>

      <div className="progress" role="status">
        <p className="stage">{stage}</p>
        <div
          className="bar"
          role="progressbar"
          aria-label={t.working}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={progress}
        >
          <i style={{ width: `${progress}%` }} />
        </div>
      </div>

      {result && inputUrl ? (
        <div className="result-bay" ref={resultRef}>
          <figure className="compare">
            <img src={inputUrl} alt={kind === "exterior" ? "The original house photo" : "The original room photo"} />
            <div className="compare-after" style={{ width: `${seam}%` }}>
              <img src={result.url} alt="" style={{ width: `${(10000 / Math.max(seam, 1)).toFixed(4)}%` }} />
            </div>
            <div className="seam" style={{ left: `${seam}%` }} aria-hidden="true" />
            <figcaption className="visually-hidden">{t.compareLabel}</figcaption>
          </figure>
          <div className="compare-controls">
            <span className="compare-tag">{t.compareBefore}</span>
            <input
              className="seam-range"
              type="range"
              min={0}
              max={100}
              value={seam}
              aria-label={t.compareHandle}
              aria-valuetext={`${seam}% redesigned`}
              onChange={(e) => setSeam(Number(e.target.value))}
            />
            <span className="compare-tag">{t.compareAfter}</span>
          </div>
          <p
            className="result-note"
            data-tool-output={JSON.stringify({
              comparison: "before-after wipe PNG",
              downloadName: result.downloadName,
              style: activeStyle.value,
              strength,
            })}
          >
            {formatMessage(kind === "exterior" ? t.resultNoteExterior : t.resultNote, {
              style: activeStyle.label,
              value: strength,
            })}
          </p>
          <div className="result-actions">
            <a className="btn-dl" href={result.downloadUrl} download={result.downloadName}>
              {formatMessage(t.downloadName, { name: result.downloadName })}
            </a>
            <button type="button" className="quiet-link" onClick={startOver}>
              {t.startOver}
            </button>
          </div>
          {offer ? (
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

      <p className="privacy-line">
        {t.privacyLine} {t.privacyLineDetail}
      </p>
    </div>
  );
}
