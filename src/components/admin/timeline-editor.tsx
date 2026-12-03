"use client";

import { useState } from "react";
import { inputClass } from "@/components/admin/ui";
import { saveSiteSetting } from "@/lib/actions/settings";
import type { TimelineEntry } from "@/components/site/timeline";
import type { TimelineSection } from "@/lib/timelines";

let nextId = 0;
type Row = TimelineEntry & { orderKey: number; detailText: string };

export function TimelineEditor({ developed, promoted }: { developed: TimelineEntry[]; promoted: TimelineEntry[] }) {
  const [section, setSection] = useState<TimelineSection>("desarrollamos");
  return (
    <div className="space-y-4">
      <label className="block max-w-xs text-sm font-semibold text-primary-800">
        Sección
        <select className={inputClass} value={section} onChange={(e) => setSection(e.target.value as TimelineSection)}>
          <option value="desarrollamos">Desarrollamos</option>
          <option value="impulsamos">Impulsamos</option>
        </select>
      </label>
      <div hidden={section !== "desarrollamos"}><TimelineForm section="desarrollamos" entries={developed} /></div>
      <div hidden={section !== "impulsamos"}><TimelineForm section="impulsamos" entries={promoted} /></div>
    </div>
  );
}

const button = "rounded-lg border border-line bg-white px-3 py-2 text-sm font-medium text-primary-800 hover:bg-surface disabled:opacity-50";

function TimelineForm({ section, entries }: { section: TimelineSection; entries: TimelineEntry[] }) {
  const [rows, setRows] = useState<Row[]>(() => entries.map((entry, index) => ({ ...entry, orderKey: -index - 1, detailText: entry.details.join("\n") })));
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  function update(index: number, patch: Partial<Row>) {
    setRows((current) => current.map((row, i) => i === index ? { ...row, ...patch } : row));
  }
  function move(index: number, target: number) {
    setRows((current) => {
      const updated = [...current];
      [updated[index], updated[target]] = [updated[target], updated[index]];
      return updated;
    });
  }
  async function save() {
    const value = rows.map(({ period, title, detailText }) => ({
      period: period.trim(), title: title.trim(),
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
      <fieldset disabled={saving} className="space-y-2">
        {rows.length === 0 && <p className="text-sm text-muted">Agrega una entrada para comenzar.</p>}
        {rows.map((row, index) => (
          <details key={row.orderKey} className="rounded-xl border border-line bg-white">
            <summary className="cursor-pointer break-words px-4 py-3 text-sm font-semibold text-primary-800">
              {row.period && <span className="mr-3 font-normal text-muted">{row.period}</span>}{row.title || "Nueva entrada"}
            </summary>
            <div className="grid gap-3 border-t border-line p-4 sm:grid-cols-[minmax(0,1fr)_minmax(0,3fr)]">
              <label className="text-sm">Período<input className={inputClass} value={row.period} onChange={(e) => update(index, { period: e.target.value })} /></label>
              <label className="text-sm">Título<input className={inputClass} value={row.title} onChange={(e) => update(index, { title: e.target.value })} /></label>
              <label className="text-sm sm:col-span-2">Detalles (uno por línea)<textarea className={inputClass} rows={3} value={row.detailText} onChange={(e) => update(index, { detailText: e.target.value })} /></label>
              <div className="flex flex-wrap gap-2 sm:col-span-2">
                <button type="button" className={button} disabled={index === 0} onClick={() => move(index, index - 1)}>Subir</button>
                <button type="button" className={button} disabled={index === rows.length - 1} onClick={() => move(index, index + 1)}>Bajar</button>
                <button type="button" className={button} onClick={() => setRows(rows.filter((_, i) => i !== index))}>Quitar entrada</button>
              </div>
            </div>
          </details>
        ))}
        <div className="flex flex-wrap gap-2 pt-2">
          <button type="button" className={button} onClick={() => {
            const orderKey = ++nextId;
            setRows([...rows, { orderKey, period: "", title: "", details: [], detailText: "" }]);
          }}>Agregar entrada</button>
          <button className="rounded-lg bg-primary-700 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">{saving ? "Guardando…" : "Guardar cambios"}</button>
        </div>
      </fieldset>
      <p role="status" className="mt-3 text-sm text-ink">{message}</p>
    </form>
  );
}
