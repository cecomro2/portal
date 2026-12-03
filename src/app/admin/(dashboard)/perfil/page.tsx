import { redirect } from "next/navigation";
import { AdminPageHeader, Card } from "@/components/admin/ui";
import { getCurrentAdmin } from "@/lib/auth";

export default async function ProfilePage() {
  const user = await getCurrentAdmin();
  if (!user) redirect("/admin/login");

  return (
    <>
      <AdminPageHeader title="Perfil" />
      <Card className="max-w-xl">
        <dl className="space-y-4 text-sm">
          <div>
            <dt className="text-muted">Correo</dt>
            <dd className="break-words font-semibold text-ink">{user.email ?? "Sin correo registrado"}</dd>
          </div>
          <div>
            <dt className="text-muted">Rol</dt>
            <dd className="font-semibold text-ink">Administrador</dd>
          </div>
        </dl>
      </Card>
    </>
  );
}
