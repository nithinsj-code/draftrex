const PLACEHOLDER_VALUES = new Set([
  "your-anon-key",
  "https://your-project.supabase.co",
  "",
]);

export function getSupabaseEnv() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();

  if (!url || !key || PLACEHOLDER_VALUES.has(url) || PLACEHOLDER_VALUES.has(key)) {
    throw new Error(
      "Missing Supabase env. Copy apps/web/.env.local.example to .env.local and set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY from your Supabase dashboard (Settings → API).",
    );
  }

  return { url, key };
}

export function hasSupabaseEnv(): boolean {
  try {
    getSupabaseEnv();
    return true;
  } catch {
    return false;
  }
}
