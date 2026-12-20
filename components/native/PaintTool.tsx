"use client";

import { useEffect, useRef, useState } from "react";
import { brickwork, paintPhoto, type Coat } from "@/lib/paint";
import type { RedesignResult } from "@/lib/redesign-engine";
import { AreaEditor } from "./AreaEditor";

const sample = "/images/exterior-house.png";
const colors = ["#e4d7bd", "#aba997", "#788d79", "#446675", "#343e48", "#b46548"];
const parts = ["Walls", "Trim", "Door"];
function initial(samplePhoto: boolean): Coat[] {
  return [colors[2], colors[0], colors[5]].map((color, i) =>
    ({ color, areas: samplePhoto && i === 0 ? brickwork : [] }));
}

export function PaintTool({ heading, intro }: { heading: string; intro: string }) {
  const input = useRef<HTMLInputElement>(null);
  const [photo, setPhoto] = useState(sample);
  const [coats, setCoats] = useState(() => initial(true));
  const [part, setPart] = useState(0);
  const [seam, setSeam] = useState(32);
  const [result, setResult] = useState<RedesignResult | null>(null);
  const [error, setError] = useState("");
  const active = coats[part];
  function change(patch: Partial<Coat>) {
    setError("");
    setResult(null);
    setCoats(coats.map((coat, i) => i === part ? { ...coat, ...patch } : coat));
  }
  function start(url: string) {
    setError(""); setResult(null); setPhoto(url); setPart(0); setSeam(32);
    setCoats(initial(url === sample));
  }
  function pick(file?: File) {
    if (!file) return;
    if (file.size > 30 * 1024 * 1024 || !/^image\/(jpeg|png|webp)$/.test(file.type)) {
      setError("Choose a JPG, PNG or WebP up to 30 MB."); return;
    }
    start(URL.createObjectURL(file));
  }
  useEffect(() => () => { if (photo !== sample) URL.revokeObjectURL(photo); }, [photo]);
  useEffect(() => {
    let cancelled = false;
    let output: RedesignResult | null = null;
    function release() {
      if (output) { URL.revokeObjectURL(output.previewHref); URL.revokeObjectURL(output.href); }
    }
    const timer = setTimeout(async () => {
      try {
        output = await paintPhoto(photo, coats);
        if (cancelled) release();
        else setResult(output);
      } catch {
        if (cancelled) return;
        if (!coats.some(c => c.areas.length)) start(sample);
        setError("Could not paint this photo. Check the image and outline a larger surface.");
      }
    }, 65);
    return () => { clearTimeout(timer); cancelled = true; release(); };
  }, [photo, coats]);

  return <section id="tool" className="studio paint" data-tool="" data-capability="exterior-paint"
    data-editing={photo !== sample} data-state={error ? "error" : result ? "success" : "ready"}
    onDragOver={e => e.preventDefault()} onDrop={e => { e.preventDefault(); pick(e.dataTransfer.files[0]); }}>
    <div className="studio-workspace">
      <div className="studio-copy">
        <p className="studio-kicker">Free · On your device</p>
        <h1>{heading}</h1>
        <p className="studio-intro">{intro}</p>
        <input hidden ref={input} type="file" data-tool-input="photo" aria-label="Choose a photo" accept="image/jpeg,image/png,image/webp"
          onChange={e => { pick(e.target.files?.[0]); e.target.value = ""; }} />
        <div className="studio-actions">
          <button type="button" className="studio-primary" onClick={() => input.current?.click()}>{photo === sample ? "Upload a photo" : "Change photo"}</button>
          <button type="button" className="studio-link" onClick={() => start(sample)}>Reset sample</button>
        </div>
        <div className="studio-toggle" role="group" aria-label="Surface">
          {parts.map((name,i) => <button type="button" key={name} aria-pressed={part === i} onClick={() => setPart(i)}>
            {name}{coats[i].areas.length ? " ✓" : ""}
          </button>)}
        </div>
        <div className="paint-selection">
          <AreaEditor key={part} photo={photo} value={active.areas} onSave={areas => change({ areas })} disabled={false} surface={parts[part]} />
          <span>{active.areas.length ? "Choose a color below" : "Mark at least 3 corners"}</span>
        </div>
        <div className="paint-colors">
          {colors.map(color => <button key={color} type="button" aria-label={"Paint " + color} aria-pressed={color === active.color}
            style={{ backgroundColor: color }} onClick={() => change({ color })} />)}
          <label>+<input aria-label="Custom paint color" type="color" data-tool-input="color" value={active.color} onChange={e => change({ color: e.target.value })} /></label>
        </div>
        <p className="paint-code" aria-live="polite"><i style={{backgroundColor: active.color}} />{active.color.toUpperCase()} · {parts[part]} {active.areas.length ? "" : "pending selection"}</p>
        {error && <p role="alert" className="studio-error">{error}</p>}
        {result && <div className="studio-actions">
          <a className="studio-primary" href={result.previewHref} download={result.downloadName}>Download PNG</a>
          <a className="studio-link" href={result.href} download="paint-comparison.png">Save comparison</a>
        </div>}
      </div>
      <div className="studio-preview" data-tool-output="">
        <div className="compare">
          <img className="compare-img" src={photo} alt="Original house" />
          {result && <>
            <img className="compare-img compare-after" src={result.previewHref} alt="Painted surfaces" style={{ clipPath: "inset(0 0 0 " + seam + "%)" }} />
            <div className="compare-edge" style={{left: seam + "%"}} aria-hidden="true"><span className="compare-grip" /></div>
            <span className="compare-tag compare-tag-before">Before</span>
            <span className="compare-tag compare-tag-after">After</span>
            <input className="studio-seam" type="range" aria-label="Compare paint colors" value={seam} onChange={e => setSeam(Number(e.target.value))} />
          </>}
        </div>
        <div className="studio-caption">{photo === sample ? "Sample house" : "Your house"}<span>{result ? "Drag to compare" : "Original photo"}</span></div>
      </div>
    </div>
  </section>;
}
