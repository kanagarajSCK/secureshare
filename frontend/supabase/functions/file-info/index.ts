import { createClient } from "npm:@supabase/supabase-js@2.45.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
};

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  try {
    const url = new URL(req.url);
    const id = url.searchParams.get("id") ?? "";
    if (!UUID_RE.test(id)) return json({ error: "Invalid id" }, 400);

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    );

    const { data, error } = await supabase
      .from("files")
      .select("id, original_name, size, mime_type, expires_at, password_hash, download_count")
      .eq("id", id)
      .maybeSingle();

    if (error) {
      console.error(error);
      return json({ error: "Lookup failed" }, 500);
    }
    if (!data) return json({ error: "File not found" }, 404);

    const expired = new Date(data.expires_at).getTime() < Date.now();
    if (expired) return json({ error: "Link has expired" }, 410);

    return json({
      id: data.id,
      originalName: data.original_name,
      size: data.size,
      mimeType: data.mime_type,
      expiresAt: data.expires_at,
      passwordProtected: !!data.password_hash,
      downloadCount: data.download_count,
    });
  } catch (e) {
    console.error(e);
    return json({ error: "Internal error" }, 500);
  }
});

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}
