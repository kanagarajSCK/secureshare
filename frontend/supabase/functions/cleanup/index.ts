// Scheduled cleanup of expired files. Invoke via cron or manually.
import { createClient } from "npm:@supabase/supabase-js@2.45.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  try {
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    );

    const { data: expired, error } = await supabase.rpc("get_expired_files");
    if (error) throw error;

    let removed = 0;
    if (expired && expired.length) {
      const names = expired.map((f: { stored_name: string }) => f.stored_name);
      await supabase.storage.from("secure-files").remove(names);
      const ids = expired.map((f: { id: string }) => f.id);
      await supabase.from("files").delete().in("id", ids);
      removed = expired.length;
    }

    // Also clean rate_limit rows older than 24h
    const cutoff = new Date(Date.now() - 86400_000).toISOString();
    await supabase.from("rate_limits").delete().lt("created_at", cutoff);

    return new Response(JSON.stringify({ removed }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error(e);
    return new Response(JSON.stringify({ error: "cleanup failed" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
