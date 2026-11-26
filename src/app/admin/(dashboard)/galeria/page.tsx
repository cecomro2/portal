"use client";

import { PagedList } from "@/components/admin/paged-list";

import { useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Check,
  Copy,
  ExternalLink,
  FileText,
  Loader2,
  Pencil,
  Search,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { createBrowserSupabase } from "@/lib/supabase/client";
import { uploadFile } from "@/lib/upload-client";
import { deleteMediaItem, updateMediaItem } from "@/lib/actions/media";
import type { MediaItem } from "@/lib/types";
import { formatBytes, formatDate } from "@/lib/utils";
import { useAdminList } from "@/components/admin/use-admin-list";
import {
  AdminPageHeader,
  EmptyState,
  Field,
  inputClass,
} from "@/components/admin/ui";

function kindLabel(kind: MediaItem["kind"]) {
  if (kind === "image") return "Imagen";
  if (kind === "video") return "Video";
  return "Documento";
}

function matchesSize(sizeBytes: number, filter: string) {
  if (filter === "all") return true;
  const b = sizeBytes || 0;
  const MB = 1024 * 1024;
  if (filter === "lt1") return b < MB;
  if (filter === "1to5") return b >= MB && b <= 5 * MB;
  if (filter === "5to20") return b > 5 * MB && b <= 20 * MB;
  if (filter === "gt20") return b > 20 * MB;
  return true;
}

export default function GaleriaAdminPage() {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const { items, loading, load } = useAdminList<MediaItem>(async () => {
    const supabase = createBrowserSupabase();
    const { data } = await supabase
      .from("media_items")
      .select("*")
      .order("created_at", { ascending: false });
    return (data ?? []) as MediaItem[];
  });

  const [query, setQuery] = useState("");
  const [sortOrder, setSortOrder] = useState<"desc" | "asc">("desc");
  const [sizeFilter, setSizeFilter] = useState("all");
  const [typeFilter, setTypeFilter] = useState("all");
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const [editing, setEditing] = useState<MediaItem | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [saving, setSaving] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = items.filter((item) => {
      if (q) {
        const hay = [item.title, item.description, item.file_name]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (typeFilter !== "all" && item.kind !== typeFilter) return false;
      if (!matchesSize(item.size_bytes, sizeFilter)) return false;
      return true;
    });
    return [...list].sort((a, b) => {
      const ta = new Date(a.published_at).getTime();
      const tb = new Date(b.published_at).getTime();
      return sortOrder === "desc" ? tb - ta : ta - tb;
    });
  }, [items, query, sortOrder, sizeFilter, typeFilter]);

  async function handleFiles(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []);
    if (!files.length) return;
    setUploading(true);
    setError("");
    for (const file of files) {
      try {
        await uploadFile(file);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Error al subir archivo");
      }
    }
    setUploading(false);
    if (inputRef.current) inputRef.current.value = "";
    await load();
    router.refresh();
  }

  async function onDelete(id: string) {
    if (!window.confirm("¿Eliminar este recurso?")) return;
    await deleteMediaItem(id);
    await load();
    router.refresh();
  }

  function openEdit(m: MediaItem) {
    setEditing(m);
    setEditTitle(m.title);
    setError("");
  }

  async function onSaveEdit() {
    if (!editing) return;
    setSaving(true);
    setError("");
    const res = await updateMediaItem(editing.id, { title: editTitle });
    setSaving(false);
    if (!res.ok) {
      setError(res.error ?? "Error al guardar.");
      return;
    }
    setEditing(null);
    await load();
    router.refresh();
  }

  async function copyUrl(url: string, id: string) {
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      const ta = document.createElement("textarea");
      ta.value = url;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
    }
    setCopiedId(id);
    window.setTimeout(() => setCopiedId(null), 1500);
  }

  return (
    <div>
      <AdminPageHeader
        title="Galería de medios"
        subtitle="Sube fotos, documentos y videos. Los archivos se guardan directamente en tu almacenamiento."
        action={
          <button
            onClick={() => inputRef.current?.click()}
            disabled={uploading}
            className="inline-flex items-center gap-2 rounded-lg bg-primary-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-primary-700 disabled:opacity-60"
          >
            {uploading ? (
              <Loader2 size={16} className="animate-spin" />
            ) : (
              <Upload size={16} />
            )}
            Subir recursos
          </button>
        }
      />

      <input
        ref={inputRef}
        type="file"
        multiple
        className="hidden"
        onChange={handleFiles}
      />

      {error && (
        <p className="mb-4 rounded-lg border border-accent-200 bg-accent-50 px-4 py-2.5 text-sm text-accent-700">
          {error}
        </p>
      )}

      {/* Filtros */}
      <div className="mb-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="relative lg:col-span-2">
          <Search
            size={16}
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar por título o archivo…"
            className="w-full rounded-lg border border-line bg-white py-2.5 pl-9 pr-3 text-sm outline-none transition focus:border-primary-400"
          />
        </div>
        <select
          value={sortOrder}
          onChange={(e) => setSortOrder(e.target.value as "desc" | "asc")}
          className={inputClass}
        >
          <option value="desc">Fecha: Más recientes</option>
          <option value="asc">Fecha: Más antiguos</option>
        </select>
        <select
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
          className={inputClass}
        >
          <option value="all">Tipo: Todos</option>
          <option value="image">Imagen</option>
          <option value="document">Documento</option>
          <option value="video">Video</option>
        </select>
        <select
          value={sizeFilter}
          onChange={(e) => setSizeFilter(e.target.value)}
          className={inputClass}
        >
          <option value="all">Peso: Todos</option>
          <option value="lt1">Menos de 1 MB</option>
          <option value="1to5">1 – 5 MB</option>
          <option value="5to20">5 – 20 MB</option>
          <option value="gt20">Más de 20 MB</option>
        </select>
      </div>

      {loading ? (
        <p className="text-sm text-muted">Cargando…</p>
      ) : filtered.length ? (
        <PagedList items={filtered} key={JSON.stringify([query, sortOrder, sizeFilter, typeFilter])}>
          {(pageItems) => (
        <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4">
          {pageItems.map((m) => (
            <div
              key={m.id}
              className="overflow-hidden rounded-xl border border-line bg-white"
            >
              <div className="relative aspect-[16/10] bg-primary-50">
                {m.kind === "image" ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={m.file_url}
                    alt={m.title}
                    className="h-full w-full object-cover"
                  />
                ) : m.kind === "video" ? (
                  <video
                    src={m.file_url}
                    className="h-full w-full object-contain"
                  />
                ) : (
                  <div className="flex h-full w-full flex-col items-center justify-center gap-1">
                    <FileText size={32} className="text-primary-300" />
                    <span className="text-[10px] font-semibold uppercase tracking-wide text-primary-300">
                      {m.mime_type?.includes("pdf") ? "PDF" : "DOC"}
                    </span>
                  </div>
                )}
              </div>
              <div className="flex items-center justify-between gap-3 p-3">
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-primary-800">
                    {m.title}
                  </p>
                  <p className="text-xs text-muted">
                    {kindLabel(m.kind)} · {formatBytes(m.size_bytes)} ·{" "}
                    {formatDate(m.published_at)}
                  </p>
                </div>
                <div className="flex shrink-0 gap-1">
                  <button
                    onClick={() => openEdit(m)}
                    className="flex h-8 w-8 items-center justify-center rounded-md text-muted transition hover:bg-primary-50 hover:text-primary-700"
                    aria-label="Editar nombre"
                    title="Editar nombre"
                  >
                    <Pencil size={15} />
                  </button>
                  <button
                    onClick={() => copyUrl(m.file_url, m.id)}
                    className="flex h-8 w-8 items-center justify-center rounded-md text-muted transition hover:bg-primary-50 hover:text-primary-700"
                    aria-label="Copiar URL"
                    title="Copiar URL"
                  >
                    {copiedId === m.id ? (
                      <Check size={15} className="text-emerald-600" />
                    ) : (
                      <Copy size={15} />
                    )}
                  </button>
                  <a
                    href={m.file_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex h-8 w-8 items-center justify-center rounded-md text-muted transition hover:bg-primary-50 hover:text-primary-700"
                    aria-label="Ver archivo"
                    title="Ver archivo"
                  >
                    <ExternalLink size={15} />
                  </a>
                  <button
                    onClick={() => onDelete(m.id)}
                    className="flex h-8 w-8 items-center justify-center rounded-md text-muted transition hover:bg-accent-50 hover:text-accent-600"
                    aria-label="Eliminar"
                    title="Eliminar"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
          )}
        </PagedList>
      ) : (
        <EmptyState message="No hay recursos que coincidan." />
      )}

      {editing && (
        <div
          className="fixed inset-0 z-[90] flex items-center justify-center bg-primary-950/70 p-4 backdrop-blur-sm"
          onClick={() => setEditing(null)}
        >
          <div
            className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-lg font-bold text-primary-800">
                Editar nombre
              </h3>
              <button
                onClick={() => setEditing(null)}
                className="flex h-8 w-8 items-center justify-center rounded-md text-muted hover:bg-surface"
                aria-label="Cerrar"
              >
                <X size={18} />
              </button>
            </div>

            <Field label="Nombre">
              <input
                value={editTitle}
                onChange={(e) => setEditTitle(e.target.value)}
                className={inputClass}
                autoFocus
              />
            </Field>

            {error && (
              <p className="mt-3 rounded-lg border border-accent-200 bg-accent-50 px-4 py-2.5 text-sm text-accent-700">
                {error}
              </p>
            )}

            <div className="mt-4 flex gap-2">
              <button
                onClick={onSaveEdit}
                disabled={saving}
                className="rounded-lg bg-primary-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-primary-700 disabled:opacity-60"
              >
                {saving ? "Guardando…" : "Guardar"}
              </button>
              <button
                onClick={() => setEditing(null)}
                className="rounded-lg border border-line px-5 py-2.5 text-sm font-medium text-muted transition hover:bg-surface"
              >
                Cancelar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
