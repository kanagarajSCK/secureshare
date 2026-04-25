import { Github, Linkedin } from "lucide-react";

const socialLinks = [
  {
    href: "https://www.linkedin.com/in/kanagarajsck/",
    label: "LinkedIn",
    icon: Linkedin,
  },
  {
    href: "https://github.com/kanagarajSCK",
    label: "GitHub",
    icon: Github,
  },
];

export const Footer = () => (
  <footer className="relative mt-20 overflow-hidden border-t border-border/40 py-10">
    <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-hero opacity-70" />

    <div className="container mx-auto px-4">
      <div className="mx-auto max-w-4xl rounded-[28px] border border-border/60 bg-gradient-card px-6 py-8 shadow-soft backdrop-blur">
        <div className="flex flex-col items-center justify-between gap-6 text-center md:flex-row md:text-left">
          <div className="space-y-2">
            <p className="text-lg font-semibold tracking-tight text-foreground">SecureShare</p>
            <p className="text-sm text-muted-foreground">
              End-to-end protected file sharing with timed expiry and a clean handoff experience.
            </p>
          </div>

          <div className="flex items-center gap-3">
            {socialLinks.map(({ href, label, icon: Icon }) => (
              <a
                key={label}
                href={href}
                target="_blank"
                rel="noreferrer"
                aria-label={label}
                className="footer-social group inline-flex items-center gap-2 rounded-full border border-border/70 bg-background/80 px-4 py-2.5 text-sm font-medium text-muted-foreground shadow-soft transition-smooth hover:-translate-y-1 hover:border-primary/40 hover:text-foreground hover:shadow-card focus:outline-none focus:ring-2 focus:ring-ring/40"
              >
                <Icon className="h-4 w-4 transition-smooth group-hover:scale-110 group-hover:text-primary" />
                <span>{label}</span>
              </a>
            ))}
          </div>
        </div>
      </div>
    </div>
  </footer>
);
