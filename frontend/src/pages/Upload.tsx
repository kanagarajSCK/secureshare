import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { getApiUrl } from "@/lib/api";
import { Loader2, Upload as UploadIcon, FileIcon, X } from "lucide-react";
import { toast } from "sonner";
import { z } from "zod";

const MAX_SIZE = 10 * 1024 * 1024;

const schema = z.object({
  password: z.string().max(128, "Password too long").optional().or(z.literal("")),
  expirySeconds: z.union([z.literal(3600), z.literal(86400)]),
});

const Upload = () => {
  const [file, setFile] = useState<File | null>(null);
  const [password, setPassword] = useState("");
  const [expiry, setExpiry] = useState<3600 | 86400>(3600);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const onFile = (f: File | undefined | null) => {
    if (!f) return;
    if (f.size === 0) return toast.error("File is empty");
    if (f.size > MAX_SIZE) return toast.error("File exceeds 10MB limit");
    setFile(f);
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) return toast.error("Please select a file");

    const parsed = schema.safeParse({
      password: password || undefined,
      expirySeconds: expiry,
    });
    if (!parsed.success) {
      return toast.error(parsed.error.issues[0].message);
    }
    if (password && password.length < 4) {
      return toast.error("Password must be at least 4 characters");
    }

    setLoading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      if (password) fd.append("password", password);
      fd.append("expirySeconds", String(expiry));

      const res = await fetch(getApiUrl("/api/upload"), {
        method: "POST",
        body: fd,
      });
      const data = await res.json().catch(() => null);

      if (!res.ok) {
        throw new Error(data?.error || "Upload failed");
      }
      if (!data?.id) throw new Error("Upload failed");

      navigate(`/share/${data.id}`, {
        state: { expiresAt: data.expiresAt, passwordProtected: data.passwordProtected },
      });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Upload failed";
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      <main className="flex-1 container mx-auto px-4 py-16 max-w-2xl">
        <div className="text-center mb-10">
          <h1 className="text-4xl font-bold tracking-tight">Upload a file</h1>
          <p className="text-muted-foreground mt-2">Up to 10MB. Optional password. Choose how long the link lives.</p>
        </div>

        <form onSubmit={submit} className="bg-gradient-card border border-border/60 rounded-2xl p-6 md:p-8 shadow-card space-y-6">
          <label
            className={`relative block border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-smooth ${
              file ? "border-primary/60 bg-primary/5" : "border-border hover:border-primary/40 hover:bg-secondary/40"
            }`}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => { e.preventDefault(); onFile(e.dataTransfer.files?.[0]); }}
          >
            <input
              type="file"
              className="absolute inset-0 opacity-0 cursor-pointer"
              onChange={(e) => onFile(e.target.files?.[0])}
            />
            {file ? (
              <div className="flex items-center justify-center gap-3">
                <FileIcon className="h-6 w-6 text-primary" />
                <div className="text-left">
                  <div className="font-medium truncate max-w-xs">{file.name}</div>
                  <div className="text-xs text-muted-foreground">{(file.size / 1024).toFixed(1)} KB</div>
                </div>
                <button
                  type="button"
                  onClick={(e) => { e.preventDefault(); setFile(null); }}
                  className="ml-2 p-1.5 rounded-md hover:bg-destructive/10 text-muted-foreground hover:text-destructive transition-smooth"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            ) : (
              <div>
                <UploadIcon className="h-8 w-8 mx-auto text-muted-foreground mb-3" />
                <div className="font-medium">Drop a file or click to browse</div>
                <div className="text-xs text-muted-foreground mt-1">Maximum 10MB</div>
              </div>
            )}
          </label>

          <div>
            <label className="text-sm font-medium block mb-2">Password (optional)</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Leave blank for no password"
              maxLength={128}
              autoComplete="new-password"
              className="w-full px-4 py-2.5 rounded-lg bg-background border border-input focus:outline-none focus:ring-2 focus:ring-ring/40 focus:border-ring transition-smooth"
            />
          </div>

          <div>
            <label className="text-sm font-medium block mb-2">Link expires in</label>
            <div className="grid grid-cols-2 gap-2">
              {[
                { v: 3600, label: "1 hour" },
                { v: 86400, label: "24 hours" },
              ].map((o) => (
                <button
                  key={o.v}
                  type="button"
                  onClick={() => setExpiry(o.v as 3600 | 86400)}
                  className={`px-4 py-2.5 rounded-lg border font-medium text-sm transition-smooth ${
                    expiry === o.v
                      ? "bg-foreground text-background border-foreground"
                      : "bg-background border-input hover:border-foreground/40"
                  }`}
                >
                  {o.label}
                </button>
              ))}
            </div>
          </div>

          <button
            type="submit"
            disabled={loading || !file}
            className="w-full inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-gradient-hero text-primary-foreground font-semibold shadow-glow disabled:opacity-50 disabled:cursor-not-allowed hover:scale-[1.01] transition-smooth"
          >
            {loading ? <><Loader2 className="h-4 w-4 animate-spin" /> Uploading…</> : <>Generate secure link</>}
          </button>
        </form>
      </main>
      <Footer />
    </div>
  );
};

export default Upload;
