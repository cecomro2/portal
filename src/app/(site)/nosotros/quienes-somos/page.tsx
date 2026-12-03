export const revalidate = 3600;

import type { Metadata } from "next";
import { PageHeader } from "@/components/site/page-header";
import { Reveal } from "@/components/site/reveal";
import { Timeline } from "@/components/site/timeline";
import { getSiteSetting } from "@/lib/data";
import { desarrollamos as defaultDesarrollamos, impulsamos as defaultImpulsamos, parseTimeline } from "@/lib/timelines";
import { QUIENES_SOMOS_FULL } from "@/lib/content";

export const metadata: Metadata = { title: "Quiénes Somos" };

const pertenecemos = [
  "CIPAR – AIP",
  "CIPAC – AIP",
  "CEMCIT – AIP",
  "Fundación Circuito del Café",
  "REDCADET",
  "Consejo Nacional Logístico (COEL)",
];

export default async function QuienesSomosPage() {
  const [developed, promoted] = await Promise.all([
    getSiteSetting("timeline_desarrollamos"),
    getSiteSetting("timeline_impulsamos"),
  ]);
  const desarrollamos = parseTimeline(developed, defaultDesarrollamos);
  const impulsamos = parseTimeline(promoted, defaultImpulsamos);
  const paragraphs = QUIENES_SOMOS_FULL.split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean);

  return (
    <>
      <PageHeader
        kicker="Nosotros"
        title="Quiénes Somos"
        subtitle="Una Fundación de Interés Privado sin fines de lucro, de carácter público-privado, dedicada a impulsar la competitividad de la Región Occidental de Panamá."
      />

      <section className="bg-white py-16 lg:py-20">
        <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
          <Reveal>
            <div className="space-y-5 text-base leading-relaxed text-ink/80">
              {paragraphs.map((p, i) => (
                <p key={i}>{p}</p>
              ))}
            </div>
          </Reveal>

          <div className="mt-12 grid gap-4 sm:grid-cols-3">
            {[
              { value: "2015", label: "Año de fundación" },
              { value: "84", label: "Asociados y aliados" },
              { value: "Público-Privado", label: "Carácter institucional" },
            ].map((s) => (
              <div
                key={s.label}
                className="rounded-xl border border-line bg-surface p-6 text-center"
              >
                <p className="text-3xl font-bold text-primary-700">{s.value}</p>
                <p className="mt-1 text-sm text-muted">{s.label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="bg-surface/50 py-16 lg:py-20">
        <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
          <Reveal>
            <p className="text-xs font-bold uppercase tracking-widest text-accent-500">
              Nuestra trayectoria
            </p>
            <h2 className="mt-2 text-3xl font-bold text-primary-700">
              Desarrollamos
            </h2>
          </Reveal>

          <div className="mt-10">
            <Timeline entries={desarrollamos} />
          </div>
        </div>
      </section>

      <section className="bg-white py-16 lg:py-20">
        <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
          <Reveal>
            <p className="text-xs font-bold uppercase tracking-widest text-accent-500">
              En alianza
            </p>
            <h2 className="mt-2 text-3xl font-bold text-primary-700">
              Impulsamos
            </h2>
          </Reveal>

          <div className="mt-10">
            <Timeline entries={impulsamos} />
          </div>
        </div>
      </section>

      <section className="bg-surface/50 py-16 lg:py-20">
        <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
          <Reveal>
            <p className="text-xs font-bold uppercase tracking-widest text-accent-500">
              Redes y asociaciones
            </p>
            <h2 className="mt-2 text-3xl font-bold text-primary-700">
              Pertenecemos a
            </h2>

            <ol className="mt-8 space-y-3">
              {pertenecemos.map((item, i) => (
                <li
                  key={item}
                  className="flex items-center gap-4 rounded-xl border border-line bg-white px-5 py-4"
                >
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary-600 text-sm font-bold text-white">
                    {i + 1}
                  </span>
                  <span className="text-base font-medium text-ink">{item}</span>
                </li>
              ))}
            </ol>
          </Reveal>
        </div>
      </section>
    </>
  );
}
