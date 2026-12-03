import { AdminPageHeader } from "@/components/admin/ui";
import { TimelineEditor } from "@/components/admin/timeline-editor";
import { getSiteSetting } from "@/lib/data";
import { desarrollamos, impulsamos, parseTimeline } from "@/lib/timelines";

export default async function TrayectoriaPage() {
  const [developed, promoted] = await Promise.all([
    getSiteSetting("timeline_desarrollamos"),
    getSiteSetting("timeline_impulsamos"),
  ]);
  return (
    <>
      <AdminPageHeader title="Desarrollamos e Impulsamos" subtitle="Edita las líneas de tiempo de Quiénes Somos." />
      <TimelineEditor developed={parseTimeline(developed, desarrollamos)} promoted={parseTimeline(promoted, impulsamos)} />
    </>
  );
}
