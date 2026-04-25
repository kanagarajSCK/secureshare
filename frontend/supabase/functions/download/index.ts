import { createClient } from "npm:@supabase/supabase-js@2.45.0";
import bcrypt from "npm:bcryptjs@2.4.3";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Expose-Headers": "Content-Disposition, Content-Length, Content-Type",
};

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const RATE_LIMIT = 30; // download attempts / IP / hour

function getIp(req: Request): string {
  return (
    req.headers.get("x-forwarded-for")?.split(",")[0].trim() ||
    req.headers.get("x-real-ip") ||
    "unknown"
  );
}

function jsonErr(msg: string, status: number) {
  return new Response(JSON.stringify({ error: msg }), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  try {
    if (req.method !== "POST") return jsonErr("Method not allowed", 405);

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    );

    const ip = getIp(req);
    const since = new Date(Date.now() - 3600_000).toISOString();
    const { count } = await supabase
      .from("rate_limits")
      .select("*", { count: "exact", head: true })
      .eq("ip_address", ip)
      .eq("action", "download")
      .gte("created_at", since);
    if ((count ?? 0) >= RATE_LIMIT) return jsonErr("Rate limit exceeded", 429);

    const body = await req.json().catch(() => ({}));
    const id: string = (body?.id ?? "").toString();
    const password: string = (body?.password ?? "").toString();

    if (!UUID_RE.test(id)) return jsonErr("Invalid id", 400);

    const { data: row, error } = await supabase
      .from("files")
      .select("id, original_name, stored_name, mime_type, expires_at, password_hash")
      .eq("id", id)
      .maybeSingle();

    if (error) {
      console.error(error);
      return jsonErr("Lookup failed", 500);
    }
    if (!row) return jsonErr("File not found", 404);

    if (new Date(row.expires_at).getTime() < Date.now()) {
      // Best-effort cleanup
      await supabase.storage.from("secure-files").remove([row.stored_name]);
      await supabase.from("files").delete().eq("id", row.id);
      return jsonErr("Link has expired", 410);
    }

    if (row.password_hash) {
      if (!password) return jsonErr("Password required", 401);
      const ok = await bcrypt.compare(password, row.password_hash);
      if (!ok) {
        await supabase.from("rate_limits").insert({ ip_address: ip, action: "download" });
        return jsonErr("Invalid password", 403);
      }
    }

    // Stream the file from private storage
    const { data: blob, error: dlErr } = await supabase.storage
      .from("secure-files")
      .download(row.stored_name);
    if (dlErr || !blob) {
      console.error(dlErr);
      return jsonErr("File missing", 404);
    }

    // Increment download count
    const { data: cur } = await supabase
      .from("files").select("download_count").eq("id", row.id).single();
    await supabase
      .from("files")
      .update({ download_count: (cur?.download_count ?? 0) + 1 })
      .eq("id", row.id);

    await supabase.from("rate_limits").insert({ ip_address: ip, action: "download" });

    const safeName = row.original_name.replace(/["\r\n]/g, "_");

    return new Response(blob.stream(), {
      status: 200,
      headers: {
        ...corsHeaders,
        "Content-Type": row.mime_type || "application/octet-stream",
        "Content-Disposition": `attachment; filename="${safeName}"`,
        "Cache-Control": "no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (e) {
    console.error("download exception", e);
    return jsonErr("Internal error", 500);
  }
});
