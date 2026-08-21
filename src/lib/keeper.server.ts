import type { SupabaseClient } from "@supabase/supabase-js";

export async function assertKeeper(supabase: SupabaseClient, userId: string): Promise<void> {
  const { data, error } = await supabase.rpc("has_role", {
    _user_id: userId,
    _role: "keeper",
  });
  if (error || data !== true) {
    throw new Error("Only the keeper of the library may pass this door.");
  }
}

export async function findKeeperId(): Promise<string | null> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data, error } = await supabaseAdmin
    .from("user_roles")
    .select("user_id")
    .eq("role", "keeper")
    .limit(1)
    .maybeSingle();
  if (error) throw new Error(error.message);
  return data?.user_id ?? null;
}

export function slugify(title: string): string {
  const base = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
  return base || "untitled-scroll";
}

export function toParagraphs(content: string): string[] {
  return content
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);
}

export function makeExcerpt(content: string): string {
  const first = toParagraphs(content)[0] ?? "";
  return first.length > 140 ? `${first.slice(0, 137)}…` : first;
}
