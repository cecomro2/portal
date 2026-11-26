"use server";

import { revalidatePath } from "next/cache";
import { createServiceSupabase } from "@/lib/supabase/server";
import { getCurrentAdmin } from "@/lib/auth";

export interface SimplePageInput {
  id?: string;
  title: string;
  path: string;
  content: string;
  parent_href: string;
  sort_order: number;
  is_active: boolean;
}

export async function saveSimplePage(
  input: SimplePageInput,
): Promise<{ ok: boolean; error?: string }> {
  try {
    if (!(await getCurrentAdmin())) return { ok: false, error: "No autorizado." };
    const supabase = createServiceSupabase();
    const previous = input.id
      ? await supabase.from("simple_pages").select("title, path, parent_href, sort_order, is_active").eq("id", input.id).single()
      : null;
    if (previous?.error) return { ok: false, error: previous.error.message };
    const payload = {
      title: input.title,
      path: input.path,
      content: input.content,
      parent_href: input.parent_href,
      sort_order: input.sort_order,
      is_active: input.is_active,
    };
    const { error } = input.id
      ? await supabase.from("simple_pages").update(payload).eq("id", input.id)
      : await supabase.from("simple_pages").insert(payload);
    if (error) return { ok: false, error: error.message };
    const before = previous?.data;
    const menuChanged = (before?.is_active ?? false) !== input.is_active ||
      (input.is_active && before && (
        before.title !== input.title || before.path !== input.path ||
        before.parent_href !== input.parent_href || before.sort_order !== input.sort_order
      ));
    if (menuChanged) revalidatePath("/", "layout");
    else if (input.is_active) revalidatePath(input.path);
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : "Error" };
  }
}

export async function deleteSimplePage(
  id: string,
): Promise<{ ok: boolean; error?: string }> {
  try {
    if (!(await getCurrentAdmin())) return { ok: false, error: "No autorizado." };
    const supabase = createServiceSupabase();
    const { error } = await supabase.from("simple_pages").delete().eq("id", id);
    if (error) return { ok: false, error: error.message };
    revalidatePath("/", "layout");
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : "Error" };
  }
}
