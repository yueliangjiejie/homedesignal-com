"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  composeCloudResult,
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
  /** The site's quality facts (lib/site-config.json qualityData): what a cloud upload keeps. */
  quality?: {
    cloudUploads: boolean;
    retentionDays: number;
    uploadNotice?: { notice: string; optOut: string };
  };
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

export function RedesignTool({ kind, styles, strings: t, offer, quality }: RedesignToolProps) {
  const prefix = kind === "exterior" ? "ex" : "hd";
  const sourceId = `${prefix}source`;
  const fileId = `${prefix}file`;
  const styleId = `${prefix}style`;
  const intId = `${prefix}int`;
  const qualityId = `${prefix}quality`;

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
  const [account, setAccount] = useState<{ tier: string; creditsRemaining: number; cloudReady: boolean } | null>(null);
  const [keepQuality, setKeepQuality] = useState(true);
  const [cloudFailed, setCloudFailed] = useState(false);
  const [quota, setQuota] = useState(false);
  const [cloudResult, setCloudResult] = useState(false);

  const fileRef = useRef<HTMLInputElement>(null);
  const exampleRef = useRef<File | null>(null);
  const urlsRef = useRef<string[]>([]);
  const resultRef = useRef<HTMLDivElement>(null);

  const activeStyle: RedesignStyle = styles.find((s) => s.value === styleValue) ?? styles[0];
  const ready = source === "example" || file !== null;
  const cloudLane = !!account && account.tier !== "free" && account.creditsRemaining > 0 && account.cloudReady;
  const cloudOff = !!account && account.tier !== "free" && account.creditsRemaining > 0 && !account.cloudReady;

  // The styles pages deep-link with ?style=<value>.
  useEffect(() => {
    const wanted = new URLSearchParams(window.location.search).get("style");
    if (wanted && styles.some((s) => s.value === wanted)) setStyleValue(wanted);
  }, [styles]);

  // The lane follows the visitor's plan: a signed-in visitor with cloud
  // credits renders in the cloud; everyone else renders on the device. No
  // control names the engine or the lane — the page decides, never the visitor.
  useEffect(() => {
    let alive = true;
    fetch("/api/account", { headers: { Accept: "application/json" } })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (alive && d && typeof d.tier === "string") {
          setAccount({ tier: d.tier, creditsRemaining: Number(d.creditsRemaining) || 0, cloudReady: Boolean(d.cloudReady) });
        }
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);

  // A long job keeps the bar moving: without it a slow render reads as stuck.
  useEffect(() => {
    if (!busy) return;
    const id = setInterval(() => setProgress((p) => (p < 95 ? p + 1 : p)), 1600);
    return () => clearInterval(id);
  }, [busy]);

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
    setQuota(false);
    let bitmap: ImageBitmap | null = null;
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
      bitmap = await loadPhoto(input);
      setInputUrl(keepUrl(URL.createObjectURL(input)));

      const strength = Math.min(100, Math.max(10, Math.round(Number(strengthText) || 60)));
      setStage(formatMessage(t.stageStyle, { style: activeStyle.label }));
      setProgress(42);
      await yieldFrame(220);

      let out: RedesignResult;
      if (cloudLane && bitmap) {
        // The paid lane: the photo goes to the Worker's cloud render as the
        // contract's multipart request (mode, style, intensity, image, keep);
        // the answer carries the render's session-gated PHOTOS URLs.
        setStage(t.cloudStage);
        setProgress(55);
        const form = new FormData();
        form.append("mode", kind === "exterior" ? "exterior" : "room");
        form.append("style", activeStyle.value);
        form.append("intensity", String(strength));
        form.append("image", input, input.name || (input.type === "image/png" ? "photo.png" : "photo.jpg"));
        form.append("keep", keepQuality ? "true" : "false");
        const res = await fetch("/api/render", { method: "POST", body: form });
        if (res.status === 503) {
          // The lane is not connected on this deployment: say so beside the
          // control and finish this render on the device instead.
          setCloudFailed(true);
          throw new Error("cloud_not_connected");
        }
        if (res.status === 429) throw new Error("quota");
        if (!res.ok) throw new Error("render");
        const data = await res.json();
        setAccount((a) => (a ? { ...a, creditsRemaining: Number(data.creditsRemaining) || 0 } : a));
        // The result is the render itself (a PNG in the site's own storage):
        // fetch it through the gated URL and compose the wipe pair from it.
        const imgRes = await fetch(data.imageUrl, { credentials: "same-origin" });
        if (!imgRes.ok) throw new Error("render");
        out = await composeCloudResult(
          bitmap,
          await imgRes.blob(),
          activeStyle,
          kind === "exterior" ? "house" : "room",
          typeof data.downloadName === "string" ? data.downloadName : `homedesignal-${activeStyle.value}.png`,
        );
        setCloudResult(true);
      } else {
        out = await renderRedesign(bitmap, activeStyle, strength, kind === "exterior" ? "house" : "room");
        setCloudResult(false);
      }

      setStage(t.stageCompare);
      setProgress(84);
      await yieldFrame(200);
      setStage(t.stageDone);
      setProgress(100);
      await yieldFrame(120);

      setResult(out);
      setSeam(50);
    } catch (err) {
      const code = err instanceof Error ? err.message : "";
      if (code === "cloud_not_connected" && bitmap) {
        try {
          setStage(formatMessage(t.stageStyle, { style: activeStyle.label }));
          const out = await renderRedesign(
            bitmap,
            activeStyle,
            Math.min(100, Math.max(10, Math.round(Number(strengthText) || 60))),
            kind === "exterior" ? "house" : "room",
          );
          setCloudResult(false);
          setResult(out);
          setSeam(50);
        } catch (err2) {
          setError(mapError(err2));
        }
      } else if (code === "quota") {
        setQuota(true);
      } else {
        setError(mapError(err));
      }
    } finally {
      setBusy(false);
      if (resultRef.current && typeof window !== "undefined" && window.innerWidth < 1024) {
        const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        resultRef.current.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" });
      }
    }
  }, [busy, ready, source, file, kind, strengthText, activeStyle, t, keepUrl, cloudLane, keepQuality]);

  function startOver() {
    setResult(null);
    setInputUrl(null);
    setError(null);
    setPrompt("");
    setSeam(50);
    setProgress(8);
    setStage("");
    setQuota(false);
    setCloudResult(false);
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
          {cloudLane ? (
            <div className="quality-row">
              <input id={qualityId} type="checkbox" checked={keepQuality} onChange={(e) => setKeepQuality(e.target.checked)} />
              <label htmlFor={qualityId}>{quality?.uploadNotice?.optOut || t.cloudKeep}</label>
            </div>
          ) : null}
          {cloudLane && quality?.uploadNotice?.notice ? <p className="quality-note">{quality.uploadNotice.notice}</p> : null}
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
        {cloudOff || cloudFailed ? <p className="cloud-note">{t.cloudNotConnected}</p> : null}
      </div>

      {quota ? (
        <OfferCard
          moment="result"
          offer={offer}
          title={t.cloudQuotaTitle}
          bullets={[t.offerBulletPack, t.offerBulletPro]}
          workaround={t.offerWorkaround}
        />
      ) : null}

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
            {formatMessage(
              cloudResult ? t.cloudResultNote : kind === "exterior" ? t.resultNoteExterior : t.resultNote,
              { style: activeStyle.label, value: strength },
            )}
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
