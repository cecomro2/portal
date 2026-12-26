import { NextRequest } from "next/server";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const source = req.nextUrl.searchParams.get("url");
  const name = req.nextUrl.searchParams.get("name") ?? "archivo";
  if (!source) return new Response("Parámetro 'url' requerido", { status: 400 });

  try {
    const target = new URL(source, req.url);
    const r2Base = process.env.R2_PUBLIC_URL?.replace(/\/$/, "");
    const isLocalUpload = source.startsWith("/uploads/") &&
      target.origin === req.nextUrl.origin && target.pathname.startsWith("/uploads/");
    const isR2 = Boolean(r2Base && target.href.startsWith(`${r2Base}/`));
    if (!isLocalUpload && !isR2) return new Response("No permitido", { status: 403 });

    const downloadUrl = isLocalUpload && r2Base
      ? `${r2Base}/migration-public${target.pathname}`
      : target.href;
    const upstream = await fetch(downloadUrl, { redirect: "error" });
    if (!upstream.ok) return new Response("No se pudo descargar el archivo", { status: 404 });

    return new Response(upstream.body, {
      headers: {
        "Content-Type": upstream.headers.get("content-type") ?? "application/octet-stream",
        "Content-Disposition": `attachment; filename*=UTF-8''${encodeURIComponent(name)}`,
        "Cache-Control": "public, max-age=3600",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    return new Response("No se pudo descargar el archivo", { status: 404 });
  }
}
