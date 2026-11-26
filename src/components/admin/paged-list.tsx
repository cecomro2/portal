"use client";

import { useState, type ReactNode } from "react";

const PAGE_SIZE = 12;
const buttonClass = "rounded-lg border border-line bg-white px-3 py-2 text-sm font-medium text-primary-800 hover:bg-surface focus-visible:outline-2 focus-visible:outline-primary-600 disabled:opacity-50";

export function PagedList<T>({ items, children }: {
  items: T[];
  children: (pageItems: T[]) => ReactNode;
}) {
  const [page, setPage] = useState(1);
  const totalPages = Math.max(1, Math.ceil(items.length / PAGE_SIZE));
  const current = Math.min(page, totalPages);
  const start = (current - 1) * PAGE_SIZE;
  const end = Math.min(start + PAGE_SIZE, items.length);

  return (
    <>
      {children(items.slice(start, end))}
      {totalPages > 1 && (
        <nav aria-label="Paginación del listado" className="mt-4 flex flex-wrap items-center justify-between gap-3 px-1 pb-1">
          <p role="status" className="text-sm tabular-nums text-muted">
            {start + 1}–{end} de {items.length}
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" className={buttonClass} disabled={current === 1} onClick={() => setPage(current - 1)}>
              Anterior
            </button>
            <span className="text-sm tabular-nums text-ink">Página {current} de {totalPages}</span>
            <button type="button" className={buttonClass} disabled={current === totalPages} onClick={() => setPage(current + 1)}>
              Siguiente
            </button>
          </div>
        </nav>
      )}
    </>
  );
}
