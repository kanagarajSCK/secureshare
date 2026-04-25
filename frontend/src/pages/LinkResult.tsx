import { useEffect, useState } from "react";
import { useLocation, useParams, Link } from "react-router-dom";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { Check, Copy, Lock, Clock, ArrowRight } from "lucide-react";
import { toast } from "sonner";

const formatRemaining = (iso: string) => {
  const ms = new Date(iso).getTime() - Date.now();
  if (ms <= 0) return "expired";
  const h = Math.floor(ms / 3_600_000);
  const m = Math.floor((ms % 3_600_000) / 60_000);
  return h > 0 ? `${h}h ${m}m` : `${m}m`;
};

const LinkResult = () => {
  const { id = "" } = useParams();
  const { state } = useLocation() as {
    state?: { expiresAt?: string; passwordProtected?: boolean };
  };
  const [copied, setCopied] = useState(false);
  const [remaining, setRemaining] = useState(state?.expiresAt ? formatRemaining(state.expiresAt) : "");

  const url = `${window.location.origin}/d/${id}`;

  useEffect(() => {
    if (!state?.expiresAt) return;
    const t = setInterval(() => setRemaining(formatRemaining(state.expiresAt!)), 30_000);
    return () => clearInterval(t);
  }, [state?.expiresAt]);

  const copy = async () => {
    await navigator.clipboard.writeText(url);
    setCopied(true);
    toast.success("Link copied");
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      <main className="flex-1 container mx-auto px-4 py-16 max-w-2xl">
        <div className="text-center mb-8">
          <div className="inline-flex h-14 w-14 rounded-2xl bg-success/15 items-center justify-center mb-4">
            <Check className="h-7 w-7 text-success" strokeWidth={3} />
          </div>
          <h1 className="text-4xl font-bold tracking-tight">Your secure link is ready</h1>
          <p className="text-muted-foreground mt-2">Share it. We'll handle access, expiry, and cleanup.</p>
        </div>

        <div className="bg-gradient-card border border-border/60 rounded-2xl p-6 shadow-card space-y-5">
          <div>
            <label className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Download URL</label>
            <div className="mt-2 flex gap-2">
              <input
                readOnly
                value={url}
                onFocus={(e) => e.currentTarget.select()}
                className="flex-1 px-4 py-2.5 rounded-lg bg-background border border-input font-mono text-sm"
              />
              <button
                onClick={copy}
                className="px-4 py-2.5 rounded-lg bg-foreground text-background font-medium text-sm inline-flex items-center gap-2 hover:opacity-90 transition-smooth"
              >
                {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                {copied ? "Copied" : "Copy"}
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 text-sm">
            <div className="rounded-lg border border-border/60 p-3 flex items-center gap-2.5">
              <Clock className="h-4 w-4 text-primary" />
              <div>
                <div className="text-xs text-muted-foreground">Expires in</div>
                <div className="font-semibold">{remaining || "—"}</div>
              </div>
            </div>
            <div className="rounded-lg border border-border/60 p-3 flex items-center gap-2.5">
              <Lock className="h-4 w-4 text-primary" />
              <div>
                <div className="text-xs text-muted-foreground">Password</div>
                <div className="font-semibold">{state?.passwordProtected ? "Required" : "Not set"}</div>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-8 text-center">
          <Link
            to="/upload"
            className="inline-flex items-center gap-2 text-sm font-medium text-primary hover:underline"
          >
            Upload another file <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </main>
      <Footer />
    </div>
  );
};

export default LinkResult;
