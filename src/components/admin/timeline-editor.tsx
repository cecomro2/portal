"use client";

import { useRef, useState } from "react";
import { GripVertical, Plus } from "lucide-react";
import { inputClass } from "@/components/admin/ui";
import { saveSiteSetting } from "@/lib/actions/settings";
import type { TimelineEntry } from "@/components/site/timeline";
import type { TimelineSection } from "@/lib/timelines";

let nextId = 0;
type Row = TimelineEntry & { orderKey: number; detailText: string };
const sections = [
  { id: "desarrollamos", label: "Desarrollamos" },
  { id: "impulsamos", label: "Impulsamos" },
] as const;

export function TimelineEditor({ developed, promoted }: { developed: TimelineEntry[]; promoted: TimelineEntry[] }) {
  const [section, setSection] = useState<TimelineSection>("desarrollamos");
  return (
    <div className="space-y-4">
      <div role="tablist" aria-label="Líneas de tiempo" className="grid max-w-md grid-cols-2 gap-1 rounded-xl border border-line bg-surface p-1">
        {sections.map(({ id, label }, index) => (
          <button key={id} id={`tab-${id}`} type="button" role="tab"
            aria-controls={`panel-${id}`} aria-selected={section === id} tabIndex={section === id ? 0 : -1}
            onClick={() => setSection(id)}
            onKeyDown={(event) => {
              if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
              event.preventDefault();
              const next = sections[event.key === "Home" ? 0 : event.key === "End" ? 1 : 1 - index].id;
              setSection(next);
              document.getElementById(`tab-${next}`)?.focus();
            }}
            className={`rounded-lg px-2 py-2 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-primary-600 ${section === id ? "bg-white text-primary-800 shadow-sm" : "text-muted hover:text-primary-800"}`}
          >{label}</button>
        ))}
      </div>
      {sections.map(({ id }, index) => (
        <div key={id} id={`panel-${id}`} role="tabpanel" aria-labelledby={`tab-${id}`} hidden={section !== id}>
          <TimelineForm section={id} entries={index === 0 ? developed : promoted} />
        </div>
      ))}
    </div>
  );
}

const button = "rounded-lg border border-line bg-white px-3 py-2 text-sm font-medium text-primary-800 hover:bg-surface disabled:opacity-50";

function TimelineForm({ section, entries }: { section: TimelineSection; entries: TimelineEntry[] }) {
  const [rows, setRows] = useState<Row[]>(() => entries.map((entry, index) => ({ ...entry, orderKey: -index - 1, detailText: entry.details.join("\n") })));
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [drag, setDrag] = useState<{ from: number; to: number } | null>(null);
  const activePointer = useRef<number | null>(null);
  const list = useRef<HTMLFieldSetElement>(null);
  function targetAt(x: number, y: number) {
    const target = document.elementFromPoint(x, y)?.closest<HTMLElement>("[data-timeline-row]");
    return target && list.current?.contains(target) ? Number(target.dataset.timelineRow) : null;
  }
  function cancelDrag() {
    activePointer.current = null;
    setDrag(null);
  }
  function update(index: number, patch: Partial<Row>) {
    setRows((current) => current.map((row, i) => i === index ? { ...row, ...patch } : row));
  }
  function move(index: number, target: number) {
    if (target < 0 || target >= rows.length || index === target) return;
    setRows((current) => {
      const updated = [...current];
      const [row] = updated.splice(index, 1);
      updated.splice(target, 0, row);
      return updated;
    });
    setMessage(`Entrada movida a la posición ${target + 1} de ${rows.length}. Guarda para publicar el orden.`);
  }
  async function save() {
    const value = rows.map(({ period, title, detailText, highlightPeriod }) => ({
      period: period.trim(), title: title.trim(),
      highlightPeriod: highlightPeriod === true,
      details: detailText.split("\n").map((line) => line.trim()).filter(Boolean),
    }));
    if (value.some((entry) => !entry.period || !entry.title)) {
      setMessage("Completa el período y título de cada entrada.");
      return;
    }
    setSaving(true);
    setMessage("");
    try {
      const result = await saveSiteSetting(`timeline_${section}`, JSON.stringify(value));
      setMessage(result.ok ? "Cambios publicados en Quiénes Somos." : result.error ?? "No se pudo guardar.");
    } catch {
      setMessage("No se pudo guardar. Intenta de nuevo.");
    } finally {
      setSaving(false);
    }
  }
  return (
    <form onSubmit={(event) => { event.preventDefault(); void save(); }}>
      <fieldset ref={list} disabled={saving} className="space-y-2">
        <button type="button" className={`${button} mb-2 inline-flex items-center gap-2`} onClick={() => {
          const orderKey = ++nextId;
          setRows((current) => [{ orderKey, period: "", title: "", details: [], detailText: "" }, ...current]);
          setMessage("");
        }}>
          <Plus size={16} aria-hidden="true" />
          Agregar entrada
        </button>
        {rows.length > 1 && <p className="mb-3 text-sm text-muted">Arrastra desde el asa para ordenar. Con el teclado, enfoca el asa y usa ↑ o ↓.</p>}
        {rows.length === 0 && <p className="text-sm text-muted">Agrega una entrada para comenzar.</p>}
        {rows.map((row, index) => (
          <div key={row.orderKey} data-timeline-row={index}
            className={`relative flex items-start gap-1 rounded-xl border bg-white px-1 transition-colors ${drag?.to === index && drag.from !== index ? "border-primary-600 bg-primary-50" : "border-line"} ${drag?.from === index ? "opacity-50" : ""}`}>
            <button type="button" disabled={rows.length < 2}
              aria-label={`Mover ${row.title || "nueva entrada"}`}
              className="mt-1 flex size-10 shrink-0 touch-none select-none items-center justify-center rounded-lg text-muted enabled:cursor-grab enabled:hover:bg-surface enabled:active:cursor-grabbing focus-visible:outline-2 focus-visible:outline-primary-600 disabled:opacity-40"
              onPointerDown={(event) => {
                if (event.button !== 0 || activePointer.current !== null) return;
                event.currentTarget.focus();
                event.currentTarget.setPointerCapture(event.pointerId);
                activePointer.current = event.pointerId;
                setDrag({ from: index, to: index });
              }}
              onPointerMove={(event) => {
                if (activePointer.current !== event.pointerId) return;
                const to = targetAt(event.clientX, event.clientY);
                setDrag({ from: index, to: to ?? index });
                if (event.clientY < 80) window.scrollBy(0, -16);
                else if (event.clientY > window.innerHeight - 64) window.scrollBy(0, 16);
              }}
              onPointerUp={(event) => {
                if (activePointer.current !== event.pointerId) return;
                const to = targetAt(event.clientX, event.clientY);
                if (to !== null) move(index, to);
                cancelDrag();
              }}
              onPointerCancel={cancelDrag}
              onLostPointerCapture={cancelDrag}
              onKeyDown={(event) => {
                if (event.key === "Escape") cancelDrag();
                if (event.key !== "ArrowUp" && event.key !== "ArrowDown") return;
                event.preventDefault();
                move(index, index + (event.key === "ArrowUp" ? -1 : 1));
              }}
            ><GripVertical size={20} aria-hidden="true" /></button>
          <details className="min-w-0 flex-1" open={row.orderKey > 0 || undefined}>
            <summary className="cursor-pointer break-words px-4 py-3 text-sm font-semibold text-primary-800">
              {row.period && <span className={row.highlightPeriod ? "mr-3 inline-block rounded-md bg-green-700 px-2 py-0.5 text-xs text-white" : "mr-3 font-normal text-muted"}>{row.period}</span>}{row.title || "Nueva entrada"}
            </summary>
            <div className="grid gap-3 border-t border-line p-4 sm:grid-cols-[minmax(0,1fr)_minmax(0,3fr)]">
              <label className="text-sm">Período<input className={inputClass} value={row.period} onChange={(e) => update(index, { period: e.target.value })} /></label>
              <label className="text-sm">Título<input className={inputClass} value={row.title} onChange={(e) => update(index, { title: e.target.value })} /></label>
              <label className="flex items-center gap-2 text-sm sm:col-span-2">
                <input type="checkbox" checked={row.highlightPeriod === true} onChange={(e) => update(index, { highlightPeriod: e.target.checked })} />
                Destacar período con fondo verde
              </label>
              <label className="text-sm sm:col-span-2">Detalles (uno por línea)<textarea className={inputClass} rows={3} value={row.detailText} onChange={(e) => update(index, { detailText: e.target.value })} /></label>
              <div className="flex flex-wrap gap-2 sm:col-span-2">
                <button type="button" className={button} onClick={() => setRows(rows.filter((_, i) => i !== index))}>Quitar entrada</button>
              </div>
            </div>
          </details>
          </div>
        ))}
        <div className="flex flex-wrap gap-2 pt-2">
          <button className="rounded-lg bg-primary-700 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">{saving ? "Guardando…" : "Guardar cambios"}</button>
        </div>
      </fieldset>
      <p role="status" className="mt-3 text-sm text-ink">{message}</p>
    </form>
  );
}
