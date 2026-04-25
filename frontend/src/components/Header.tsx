import { Link } from "react-router-dom";
import { Shield } from "lucide-react";

export const Header = () => (
  <header className="w-full border-b border-border/40 backdrop-blur-md bg-background/60 sticky top-0 z-50">
    <div className="container mx-auto flex items-center justify-between py-4">
      <Link to="/" className="flex items-center gap-2 font-semibold text-lg">
        <div className="h-9 w-9 rounded-xl bg-gradient-hero flex items-center justify-center shadow-glow">
          <Shield className="h-5 w-5 text-primary-foreground" strokeWidth={2.5} />
        </div>
        <span>SecureShare</span>
      </Link>
      <nav className="flex items-center gap-6 text-sm">
        <a href="/#features" className="text-muted-foreground hover:text-foreground transition-smooth">Features</a>
        <Link
          to="/upload"
          className="px-4 py-2 rounded-lg bg-foreground text-background font-medium hover:opacity-90 transition-smooth"
        >
          Upload
        </Link>
      </nav>
    </div>
  </header>
);
