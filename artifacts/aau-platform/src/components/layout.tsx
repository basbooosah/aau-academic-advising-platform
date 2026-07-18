import { Link, useLocation } from "wouter";
import {
  LayoutDashboard, FileText, Mail, GraduationCap,
  Settings, Menu, BarChart2, TrendingUp, MessageSquare,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useState } from "react";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";

const BASE = import.meta.env.BASE_URL;

const NAV_SECTIONS = [
  {
    label: "Overview",
    items: [
      { href: "/", label: "Dashboard", icon: LayoutDashboard },
    ],
  },
  {
    label: "Modules",
    items: [
      { href: "/dean-list", label: "Dean's List", icon: FileText },
      { href: "/dean-list/email-logs", label: "Email Logs", icon: Mail },
      { href: "/workshops", label: "Workshops", icon: GraduationCap },
      { href: "/feedback", label: "Feedback", icon: MessageSquare },
    ],
  },
  {
    label: "Analytics",
    items: [
      { href: "/operations", label: "Operations", icon: BarChart2 },
      { href: "/impact", label: "Impact", icon: TrendingUp },
    ],
  },
  {
    label: "System",
    items: [
      { href: "/settings", label: "Settings", icon: Settings },
    ],
  },
];

// Flat list for mobile
const ALL_NAV = NAV_SECTIONS.flatMap((s) => s.items);

function NavItem({
  href,
  label,
  icon: Icon,
  active,
  onClick,
}: {
  href: string;
  label: string;
  icon: React.ElementType;
  active: boolean;
  onClick?: () => void;
}) {
  return (
    <Link
      href={href}
      onClick={onClick}
      className={cn(
        "flex items-center gap-3 px-3 py-2.5 rounded-md text-sm font-medium transition-colors",
        active
          ? "bg-sidebar-primary text-sidebar-primary-foreground"
          : "text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
      )}
    >
      <Icon className="w-4 h-4 shrink-0" />
      {label}
    </Link>
  );
}

export function AppLayout({ children }: { children: React.ReactNode }) {
  const [location] = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const isActive = (href: string) =>
    href === "/" ? location === "/" : location === href || location.startsWith(href + "/");

  return (
    <div className="min-h-[100dvh] flex flex-col md:flex-row bg-background">
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex w-60 flex-col bg-sidebar text-sidebar-foreground border-r border-sidebar-border shadow-md z-10 shrink-0">
        {/* Logo */}
        <div className="p-5 border-b border-sidebar-border/40">
          <img
            src={`${BASE}aau-logo.png`}
            alt="Arab Open University — Academic Advising Unit"
            className="w-full max-w-[190px] h-auto object-contain"
          />
        </div>

        {/* Nav sections */}
        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
          {NAV_SECTIONS.map((section) => (
            <div key={section.label}>
              <p className="text-sidebar-foreground/40 text-[10px] font-semibold uppercase tracking-widest px-3 mb-1">
                {section.label}
              </p>
              <div className="space-y-0.5">
                {section.items.map((item) => (
                  <NavItem
                    key={item.href}
                    {...item}
                    active={isActive(item.href)}
                  />
                ))}
              </div>
            </div>
          ))}
        </nav>

        <div className="p-4 border-t border-sidebar-foreground/10 text-[11px] text-sidebar-foreground/40 leading-snug">
          Academic Advising Unit<br />Arab Open University
        </div>
      </aside>

      {/* Mobile Top Bar */}
      <header className="md:hidden flex items-center justify-between px-4 py-3 bg-sidebar text-sidebar-foreground shadow-sm sticky top-0 z-20">
        <img
          src={`${BASE}aau-logo.png`}
          alt="Arab Open University — Academic Advising Unit"
          className="h-8 w-auto object-contain"
        />
        <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
          <SheetTrigger asChild>
            <Button variant="ghost" size="icon" className="text-sidebar-foreground hover:bg-sidebar-accent">
              <Menu className="w-5 h-5" />
            </Button>
          </SheetTrigger>
          <SheetContent side="left" className="w-64 bg-sidebar text-sidebar-foreground border-r border-sidebar-border p-0">
            <div className="p-5 border-b border-sidebar-border/40">
              <img
                src={`${BASE}aau-logo.png`}
                alt="Arab Open University — Academic Advising Unit"
                className="w-full max-w-[180px] h-auto object-contain"
              />
            </div>
            <nav className="px-3 py-4 space-y-5 overflow-y-auto">
              {NAV_SECTIONS.map((section) => (
                <div key={section.label}>
                  <p className="text-sidebar-foreground/40 text-[10px] font-semibold uppercase tracking-widest px-3 mb-1">
                    {section.label}
                  </p>
                  <div className="space-y-0.5">
                    {section.items.map((item) => (
                      <NavItem
                        key={item.href}
                        {...item}
                        active={isActive(item.href)}
                        onClick={() => setMobileMenuOpen(false)}
                      />
                    ))}
                  </div>
                </div>
              ))}
            </nav>
          </SheetContent>
        </Sheet>
      </header>

      {/* Main Content */}
      <main className="flex-1 flex flex-col min-w-0 overflow-x-hidden">
        {children}
      </main>
    </div>
  );
}
