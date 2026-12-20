"use client";

import { useRef, useState } from "react";
import { areaMask, type Area, type Point } from "@/lib/areas";

function clamp(n: number) {
  return Math.max(0, Math.min(1, n));
}

export function AreaEditor({ photo, generated, value, onSave, disabled, surface }: {
  surface?: string;
  photo: string; generated?: string; value: Area[]; onSave: (areas: Area[]) => void; disabled: boolean;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [areas, setAreas] = useState<Area[]>([]);
  const [points, setPoints] = useState<Point[]>([]);
  const [compare, setCompare] = useState(false);
  const [protect, setProtect] = useState(false);
  const [cursor, setCursor] = useState<Point>([0.5, 0.5]);
  const [error, setError] = useState("");
  const tint = (locked: boolean) => locked ? "#1848be" : "#cb4816";
  const shapes = [...areas, { protect, points }];

  function finish(save: boolean) {
    const next = points.length ? shapes : areas;
    if (points.length && !areaMask(512, 512, [{ protect: false, points }]).some(Boolean)) {
      return setError("Outline a larger area with at least three corners.");
    }
    if (next.length && !areaMask(512, 512, next).some(Boolean)) {
      return setError("Leave some space to redesign outside your protected areas.");
    }
    setError("");
    setPoints([]);
    setAreas(next);
    if (save) {
      onSave(next);
      dialog.current?.close();
    }
  }

  return <>
    <button type="button" className="area-open" disabled={disabled} onClick={() => {
      setCompare(false); setAreas(value); setPoints([]); setProtect(false); setError("");
      dialog.current?.showModal();
    }}>{value.length ? "Adjust selection" : surface ? "Select " + surface.toLowerCase() : "Select an area"}</button>
    <dialog ref={dialog} className="area-dialog" aria-label="Select areas to redesign">
      <div className="area-tools">
        <strong>{surface ? "Paint " + surface.toLowerCase() : "Where should the design change?"}</strong>
        <button type="button" onClick={() => dialog.current?.close()}>Cancel</button>
      </div>
      <p>Tap corners around the surface. Orange changes, blue stays original. Use Finish shape before protecting details.</p>
      <div className="area-tools">
        <button type="button" disabled={!!points.length} aria-pressed={!protect} onClick={() => setProtect(false)}>Redesign</button>
        <button type="button" disabled={!!points.length || !areas.length} aria-pressed={protect} onClick={() => setProtect(true)}>Protect</button>
        <button type="button" disabled={!points.length && !areas.length} onClick={() => {
          setError("");
          if (points.length) setPoints(points.slice(0, -1));
          else { setAreas(areas.slice(0, -1)); setProtect(false); }
        }}>Undo</button>
        <button type="button" onClick={() => { setPoints([]); setAreas([]); setProtect(false); setError(""); }}>Clear</button>
      </div>
      {generated && <label className="area-reference">Show full AI result to align edges
        <input type="checkbox" checked={compare} onChange={e => setCompare(e.target.checked)}/>
      </label>}
      <div className="area-stage">
        <img src={compare && generated ? generated : photo} alt="Original photo for selecting areas" draggable={false} />
        <svg tabIndex={0} role="application" aria-label="Move with arrow keys. Press Enter to place a corner. Hold Shift for bigger steps."
          viewBox="0 0 100 100" preserveAspectRatio="none"
          onClick={event => {
            const box = event.currentTarget.getBoundingClientRect();
            const point: Point = [clamp((event.clientX - box.left) / box.width), clamp((event.clientY - box.top) / box.height)];
            setPoints([...points, point]); setCursor(point); setError("");
          }}
          onKeyDown={event => {
            const step = event.shiftKey ? 0.05 : 0.005;
            const [x,y] = cursor;
            if (event.key === "Enter") setPoints([...points, cursor]);
            else if (event.key === "ArrowUp") setCursor([x,clamp(y-step)]);
            else if (event.key === "ArrowDown") setCursor([x,clamp(y+step)]);
            else if (event.key === "ArrowRight") setCursor([clamp(x+step),y]);
            else if (event.key === "ArrowLeft") setCursor([clamp(x-step),y]);
            else return;
            event.preventDefault();
          }}>
          {[...shapes].sort((a,b) => Number(a.protect)-Number(b.protect)).map((area,i) =>
            <polygon key={i} points={area.points.map(([x,y]) => [x*100,y*100].join(",")).join(" ")}
              fill={tint(area.protect)} fillRule="evenodd" fillOpacity=".48" stroke="white" strokeWidth="2"
              strokeDasharray={area.protect ? "5 3" : undefined} vectorEffect="non-scaling-stroke" />)}
          {points.map(([x,y],i) => <circle key={i} cx={100*x} cy={100*y} r="0.85" stroke="white" strokeWidth="2"
            vectorEffect="non-scaling-stroke" fill={tint(protect)} />)}
          <circle className="area-pointer" cx={cursor[0]*100} cy={cursor[1]*100} r="1" fill="black" stroke="white" strokeWidth=".3" />
        </svg>
      </div>
      <p role="status">{error || (points.length ? points.length + " corners · " + (protect ? "Protect" : "Redesign") :
        areas.length ? "Add a shape or protect a detail." : surface ? "No paint on this surface." : "No selection. Edit the full photo.")}</p>
      <div className="area-tools">
        <button type="button" disabled={points.length < 3} onClick={() => finish(false)}>Finish shape</button>
        <button type="button" className="area-save" disabled={!!points.length && points.length < 3} onClick={() => finish(true)}>
          {areas.length || points.length ? "Apply selection" : surface ? "Remove paint" : "Use whole photo"}</button>
      </div>
    </dialog>
  </>;
}
