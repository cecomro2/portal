import { SiteShell } from "@/components/site/site-shell";

// El contenido público es común para todos los visitantes. Se sirve desde la
// caché de Next/Vercel. Cada página define su intervalo de respaldo y las
// acciones administrativas invalidan las rutas afectadas al guardar.
export const dynamic = "force-static";

export default function SiteLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <SiteShell>{children}</SiteShell>;
}
