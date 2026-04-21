"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  Table2,
  BarChart3,
  GitBranch,
  ChevronLeft,
  Menu,
  X,
  PlusCircle,
  CodeXml,
  LogOut,
  Zap,
  Activity,
} from "lucide-react";
import { useState, useEffect } from "react";
import { authClient } from "@/src/components/landing/auth";

const navItems = [
  { label: "Overview",      icon: LayoutDashboard, path: "/dashboard",         color: "text-primary" },
  { label: "Tables",        icon: Table2,           path: "/dashboard/tables",  color: "text-blue-400" },
  { label: "Data Quality",  icon: BarChart3,        path: "/dashboard/quality", color: "text-amber-400" },
  { label: "Lineage",       icon: GitBranch,        path: "/dashboard/lineage", color: "text-purple-400" },
  { label: "Query Runner",  icon: CodeXml,          path: "/dashboard/query",   color: "text-emerald-400" },
];

const DashboardLayout = ({ children }: { children: React.ReactNode }) => {
  const [collapsed, setCollapsed]           = useState(false);
  const [isMobileMenuOpen, setMobileMenu]   = useState(false);
  const pathname  = usePathname();
  const router    = useRouter();
  const { data: session } = authClient.useSession();

  useEffect(() => { setMobileMenu(false); }, [pathname]);

  const handleLogout = async () => {
    await authClient.signOut({ fetchOptions: { onSuccess: () => router.push("/") } });
  };

  const isActive = (item: typeof navItems[0]) =>
    item.label === "Overview"
      ? pathname === "/dashboard"
      : item.label === "Tables"
        ? pathname.startsWith("/dashboard/tables")
        : pathname.startsWith(item.path);

  return (
    <div className="flex min-h-screen bg-background text-foreground">
      {/* Mobile overlay */}
      <div
        className={`fixed inset-0 z-40 bg-black/60 backdrop-blur-sm lg:hidden transition-opacity duration-300 ${
          isMobileMenuOpen ? "opacity-100" : "opacity-0 pointer-events-none"
        }`}
        onClick={() => setMobileMenu(false)}
      />

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex flex-col border-r border-sidebar-border transition-all duration-300 ease-in-out lg:static lg:translate-x-0 ${
          isMobileMenuOpen ? "translate-x-0" : "-translate-x-full"
        } ${collapsed ? "lg:w-[68px]" : "lg:w-64"}`}
        style={{ background: "hsl(222 18% 7%)" }}
      >
        {/* Logo */}
        <div className="flex items-center justify-between h-16 px-4 border-b border-sidebar-border">
          <Link href="/" className="flex items-center gap-2.5 select-none group min-w-0">
            <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center shrink-0 group-hover:bg-primary/20 transition-colors border border-primary/20">
              <Zap className="w-4 h-4 text-primary" />
            </div>
            {(!collapsed || isMobileMenuOpen) && (
              <div className="min-w-0">
                <span className="text-sm font-bold tracking-tight text-foreground whitespace-nowrap">
                  DataLens <span className="text-primary">AI</span>
                </span>
                <div className="flex items-center gap-1 mt-0.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-primary animate-pulse" />
                  <span className="text-[9px] text-muted-foreground uppercase tracking-widest font-semibold">Live</span>
                </div>
              </div>
            )}
          </Link>
          <button className="lg:hidden p-1 text-muted-foreground hover:text-foreground" onClick={() => setMobileMenu(false)}>
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* User badge */}
        {(!collapsed || isMobileMenuOpen) && session?.user && (
          <div className="mx-3 mt-3 px-3 py-2 rounded-lg bg-secondary/50 border border-border/50">
            <p className="text-xs font-semibold truncate text-foreground">{session.user.name || "Guest"}</p>
            <p className="text-[10px] text-muted-foreground truncate">{session.user.email || "guest@local"}</p>
          </div>
        )}

        {/* Nav */}
        <nav className="flex-1 py-4 px-2.5 space-y-0.5 overflow-y-auto">
          {(!collapsed || isMobileMenuOpen) && (
            <p className="px-3 mb-2 text-[9px] font-bold uppercase tracking-[0.15em] text-muted-foreground/60">Navigation</p>
          )}
          {navItems.map((item) => {
            const active = isActive(item);
            return (
              <Link
                key={item.label}
                href={item.path}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-150 group relative ${
                  active
                    ? "bg-primary/10 text-primary border border-primary/20"
                    : "text-sidebar-foreground hover:bg-sidebar-accent/60 hover:text-foreground"
                }`}
              >
                {active && (
                  <span className="absolute left-0 top-1/2 -translate-y-1/2 w-0.5 h-5 bg-primary rounded-r-full" />
                )}
                <item.icon className={`w-4.5 h-4.5 shrink-0 transition-colors ${active ? "text-primary" : item.color + " opacity-70 group-hover:opacity-100"}`} />
                {(!collapsed || isMobileMenuOpen) && (
                  <span className={active ? "font-semibold" : ""}>{item.label}</span>
                )}
              </Link>
            );
          })}
        </nav>

        {/* Bottom actions */}
        <div className="p-2.5 border-t border-sidebar-border space-y-0.5">
          <Link
            href="/connect"
            className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm text-primary hover:bg-primary/10 transition-all font-semibold"
          >
            <PlusCircle className="w-4.5 h-4.5 shrink-0" />
            {(!collapsed || isMobileMenuOpen) && <span>Connect Database</span>}
          </Link>
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-all font-medium"
          >
            <LogOut className="w-4.5 h-4.5 shrink-0" />
            {(!collapsed || isMobileMenuOpen) && <span>Sign Out</span>}
          </button>
        </div>

        {/* Collapse toggle */}
        <button
          onClick={() => setCollapsed(!collapsed)}
          className="hidden lg:flex items-center justify-center h-10 border-t border-sidebar-border text-muted-foreground/40 hover:text-muted-foreground hover:bg-sidebar-accent/30 transition-all"
        >
          <ChevronLeft className={`w-4 h-4 transition-transform duration-300 ${collapsed ? "rotate-180" : ""}`} />
        </button>
      </aside>

      {/* Main content */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Mobile top bar */}
        <header className="flex lg:hidden items-center justify-between h-14 px-4 border-b border-border bg-card/80 backdrop-blur-md sticky top-0 z-30">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-primary/10 flex items-center justify-center border border-primary/20">
              <Zap className="w-3.5 h-3.5 text-primary" />
            </div>
            <span className="font-bold text-sm">DataLens <span className="text-primary">AI</span></span>
          </div>
          <button onClick={() => setMobileMenu(true)} className="p-2 rounded-lg bg-secondary hover:bg-secondary/80 transition-colors">
            <Menu className="w-4.5 h-4.5" />
          </button>
        </header>

        <main className="flex-1 overflow-x-hidden">
          <div className="mx-auto w-full max-w-[1680px] p-4 sm:p-6 lg:p-8 animate-fade-in">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
};

export default DashboardLayout;