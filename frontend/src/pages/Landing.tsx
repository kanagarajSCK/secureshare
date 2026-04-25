import { Link } from "react-router-dom";
import { Shield, Lock, Clock, Trash2, Upload as UploadIcon, ArrowRight } from "lucide-react";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";

const features = [
  { icon: Lock, title: "Password protection", desc: "Optional bcrypt-hashed passwords. We never store plaintext." },
  { icon: Clock, title: "Time-limited links", desc: "Set links to expire in 1 hour or 24 hours." },
  { icon: Trash2, title: "Auto-deletion", desc: "Expired files are removed from storage automatically." },
  { icon: Shield, title: "Private by default", desc: "Files live in a private bucket. Downloads route through validated endpoints only." },
];

const Landing = () => (
  <div className="min-h-screen flex flex-col">
    <Header />

    <main className="flex-1">
      <section className="container mx-auto px-4 pt-20 pb-24 text-center">
        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-border/60 bg-card/60 backdrop-blur text-xs font-medium text-muted-foreground mb-8">
          <Shield className="h-3.5 w-3.5 text-primary" />
          Zero-knowledge file delivery
        </div>
        <h1 className="text-5xl md:text-7xl font-bold tracking-tight max-w-4xl mx-auto leading-[1.05]">
          Share files that
          <br />
          <span className="text-gradient">expire automatically.</span>
        </h1>
        <p className="mt-6 text-lg md:text-xl text-muted-foreground max-w-2xl mx-auto">
          Time-limited, password-protected file sharing for developers, freelancers and teams.
          Upload up to 10MB, set an expiry, and we'll handle the rest.
        </p>
        <div className="mt-10 flex flex-col sm:flex-row gap-3 justify-center">
          <Link
            to="/upload"
            className="group inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-xl bg-gradient-hero text-primary-foreground font-semibold shadow-glow hover:scale-[1.02] transition-smooth"
          >
            <UploadIcon className="h-4 w-4" />
            Upload a file
            <ArrowRight className="h-4 w-4 group-hover:translate-x-0.5 transition-smooth" />
          </Link>
          <a
            href="#features"
            className="inline-flex items-center justify-center px-7 py-3.5 rounded-xl border border-border bg-card hover:bg-secondary transition-smooth font-medium"
          >
            How it works
          </a>
        </div>
      </section>

      <section id="features" className="container mx-auto px-4 py-16">
        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-5">
          {features.map((f) => (
            <div
              key={f.title}
              className="bg-gradient-card border border-border/60 rounded-2xl p-6 shadow-soft hover:shadow-card transition-smooth"
            >
              <div className="h-11 w-11 rounded-xl bg-primary/10 flex items-center justify-center mb-4">
                <f.icon className="h-5 w-5 text-primary" />
              </div>
              <h3 className="font-semibold text-lg mb-1.5">{f.title}</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">{f.desc}</p>
            </div>
          ))}
        </div>
      </section>
    </main>

    <Footer />
  </div>
);

export default Landing;
