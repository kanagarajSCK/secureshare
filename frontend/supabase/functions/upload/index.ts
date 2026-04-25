import { createClient } from "npm:@supabase/supabase-js@2.45.0";
import bcrypt from "npm:bcryptjs@2.4.3";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const MAX_SIZE = 10 * 1024 * 1024; // 10MB
const RATE_LIMIT = 10; // uploads per IP per hour
const ALLOWED_EXPIRY = new Set([3600, 86400]); // 1h, 24h (seconds)

const FORBIDDEN_MIMES = new Set([
  "application/x-msdownload",
  "application/x-msdos-program",
  "application/x-sh",
]);

function getIp(req: Request): string {
  return (
    req.headers.get("x-forwarded-for")?.split(",")[0].trim() ||
    req.headers.get("x-real-ip") ||
    "unknown"
  );
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    if (req.method !== "POST") {
      return json({ error: "Method not allowed" }, 405);
    }

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    );

    const ip = getIp(req);

    // Rate limit: 10 uploads / hour / IP
    const since = new Date(Date.now() - 3600_000).toISOString();
    const { count } = await supabase
      .from("rate_limits")
      .select("*", { count: "exact", head: true })
      .eq("ip_address", ip)
      .eq("action", "upload")
      .gte("created_at", since);
    if ((count ?? 0) >= RATE_LIMIT) {
      return json({ error: "Rate limit exceeded. Try again later." }, 429);
    }

    const form = await req.formData();
    const file = form.get("file");
    const password = (form.get("password") as string | null)?.toString() ?? "";
    const expirySecRaw = Number(form.get("expirySeconds") ?? 3600);

    if (!(file instanceof File)) return json({ error: "No file provided" }, 400);
    if (file.size === 0) return json({ error: "Empty file" }, 400);
    if (file.size > MAX_SIZE) return json({ error: "File exceeds 10MB limit" }, 413);
    if (!ALLOWED_EXPIRY.has(expirySecRaw)) {
      return json({ error: "Invalid expiry. Use 3600 or 86400." }, 400);
    }
    if (FORBIDDEN_MIMES.has(file.type)) {
      return json({ error: "File type not allowed" }, 415);
    }
    if (password && (password.length < 4 || password.length > 128)) {
      return json({ error: "Password must be 4–128 characters" }, 400);
    }

    // Sanitize filename — strip path, control chars
    const safeName = (file.name || "file")
      .replace(/[\\/\x00-\x1f]/g, "_")
      .slice(0, 255);

    const id = crypto.randomUUID();
    const ext = safeName.includes(".") ? safeName.split(".").pop()!.toLowerCase().slice(0, 16) : "bin";
    const storedName = `${id}.${ext.replace(/[^a-z0-9]/g, "")}`;

    // Hash password if provided (bcrypt, cost 10)
    const passwordHash = password ? await bcrypt.hash(password, 10) : null;

    // Upload to private bucket
    const bytes = new Uint8Array(await file.arrayBuffer());
    const { error: upErr } = await supabase.storage
      .from("secure-files")
      .upload(storedName, bytes, {
        contentType: file.type || "application/octet-stream",
        upsert: false,
      });
    if (upErr) {
      console.error("storage upload error", upErr);
      return json({ error: "Upload failed" }, 500);
    }

    const expiresAt = new Date(Date.now() + expirySecRaw * 1000).toISOString();

    const { data: row, error: insErr } = await supabase
      .from("files")
      .insert({
        id,
        original_name: safeName,
        stored_name: storedName,
        size: file.size,
        mime_type: file.type || "application/octet-stream",
        password_hash: passwordHash,
        expires_at: expiresAt,
      })
      .select("id, expires_at, password_hash")
      .single();

    if (insErr || !row) {
      await supabase.storage.from("secure-files").remove([storedName]);
      console.error("db insert error", insErr);
      return json({ error: "Upload failed" }, 500);
    }

    await supabase.from("rate_limits").insert({ ip_address: ip, action: "upload" });

    return json({
      id: row.id,
      expiresAt: row.expires_at,
      passwordProtected: !!row.password_hash,
    }, 200);
  } catch (e) {
    console.error("upload exception", e);
    return json({ error: "Internal error" }, 500);
  }
});

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}
