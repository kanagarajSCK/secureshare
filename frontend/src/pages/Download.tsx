import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { supabase } from "@/integrations/supabase/client";
import { Loader2, Lock, Download as DownloadIcon, FileIcon, AlertCircle } from "lucide-react";
import { toast } from "sonner";

interface FileMeta {
  id: string;
  originalName: string;
  size: number;
  mimeType: string;
  expiresAt: string;
  passwordProtected: boolean;
  downloadCount: number;
}

const Download = () => {
  const { id = "" } = useParams();
  const [meta, setMeta] = useState<FileMeta | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [password, setPassword] = useState("");
  const [downloading, setDownloading] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const { data, error } = await supabase.functions.invoke(`file-info?id=${encodeURIComponent(id)}`, {
          method: "GET",
        });
        if (error) throw error;
        if (!data?.id) throw new Error("Not found");
        setMeta(data as FileMeta);
      } catch (e: unknown) {
        const msg = e instanceof Error ? e.message : "File not available";
        setError(msg);
      } finally {
        setLoading(false);
      }
    })();
  }, [id]);

  const startDownload = async () => {
    if (meta?.passwordProtected && !password) return toast.error("Password required");
    setDownloading(true);
    try {
      const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;
      const SUPABASE_PUBLISHABLE_KEY = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
      const res = await fetch(`${SUPABASE_URL}/functions/v1/download`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          apikey: SUPABASE_PUBLISHABLE_KEY,
          Authorization: `Bearer ${SUPABASE_PUBLISHABLE_KEY}`,
        },
        body: JSON.stringify({ id, password }),
      });
      if (!res.ok) {
        const j = await res.json().catch(() => ({ error: "Download failed" }));
        throw new Error(j.error || `Error ${res.status}`);
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = meta?.originalName ?? "download";
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      toast.success("Download started");
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : "Download failed");
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      <main className="flex-1 container mx-auto px-4 py-16 max-w-xl">
        {loading ? (
          <div className="text-center py-20"><Loader2 className="h-6 w-6 animate-spin mx-auto text-muted-foreground" /></div>
        ) : error || !meta ? (
          <div className="bg-gradient-card border border-border/60 rounded-2xl p-8 text-center shadow-card">
            <AlertCircle className="h-10 w-10 text-destructive mx-auto mb-3" />
            <h1 className="text-2xl font-bold">{error || "File not available"}</h1>
            <p className="text-muted-foreground mt-2 text-sm">The link may have expired or been removed.</p>
          </div>
        ) : (
          <div className="bg-gradient-card border border-border/60 rounded-2xl p-6 md:p-8 shadow-card">
            <div className="flex items-center gap-4 mb-6">
              <div className="h-14 w-14 rounded-xl bg-primary/10 flex items-center justify-center shrink-0">
                <FileIcon className="h-7 w-7 text-primary" />
              </div>
              <div className="min-w-0">
                <h1 className="text-xl font-semibold truncate">{meta.originalName}</h1>
                <p className="text-sm text-muted-foreground">
                  {(meta.size / 1024).toFixed(1)} KB · expires {new Date(meta.expiresAt).toLocaleString()}
                </p>
              </div>
            </div>

            {meta.passwordProtected && (
              <div className="mb-5">
                <label className="text-sm font-medium flex items-center gap-1.5 mb-2">
                  <Lock className="h-3.5 w-3.5" /> This file is password protected
                </label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter password"
                  className="w-full px-4 py-2.5 rounded-lg bg-background border border-input focus:outline-none focus:ring-2 focus:ring-ring/40 transition-smooth"
                />
              </div>
            )}

            <button
              onClick={startDownload}
              disabled={downloading || (meta.passwordProtected && !password)}
              className="w-full inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-gradient-hero text-primary-foreground font-semibold shadow-glow disabled:opacity-50 disabled:cursor-not-allowed hover:scale-[1.01] transition-smooth"
            >
              {downloading ? <><Loader2 className="h-4 w-4 animate-spin" /> Downloading…</> : <><DownloadIcon className="h-4 w-4" /> Download file</>}
            </button>
          </div>
        )}
      </main>
      <Footer />
    </div>
  );
};

export default Download;
