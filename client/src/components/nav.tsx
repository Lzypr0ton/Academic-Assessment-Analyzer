import { Link } from "wouter";
import { BarChart3, FileSpreadsheet } from "lucide-react";

export function Nav() {
  return (
    <nav className="w-full border-b bg-card/50 backdrop-blur-sm sticky top-0 z-50">
      <div className="container mx-auto px-4 h-16 flex items-center justify-between">
        <Link href="/">
          <a className="flex items-center gap-2 font-heading font-bold text-xl text-primary hover:opacity-80 transition-opacity">
            <div className="w-8 h-8 rounded-lg bg-primary text-primary-foreground flex items-center justify-center">
              <BarChart3 className="w-5 h-5" />
            </div>
            <span>PrePost<span className="text-foreground">Analyzer</span></span>
          </a>
        </Link>
        <div className="flex items-center gap-4 text-sm font-medium text-muted-foreground">
          <span className="flex items-center gap-1.5">
            <FileSpreadsheet className="w-4 h-4" />
            v1.0.0 (Prototype)
          </span>
        </div>
      </div>
    </nav>
  );
}
