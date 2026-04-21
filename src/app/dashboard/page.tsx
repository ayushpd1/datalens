"use client";

import DashboardLayout from "../../components/dashboard/DashboardLayout";
import {
  Table2, RefreshCw, TrendingUp, Database, Loader2,
  ArrowRight, BarChart3, GitBranch, CodeXml, Sparkles,
  ChevronRight, Zap, Activity, Shield, Clock, ExternalLink
} from "lucide-react";
import { useEffect, useState } from "react";
import { authClient } from "@/src/components/landing/auth";
import { getUserConnections } from "@/src/actions/db";
import Link from "next/link";

const quickActions = [
  {
    title: "Schema Explorer",
    desc: "Browse tables, columns, and AI-generated documentation.",
    icon: Table2,
    href: "/dashboard/tables",
    color: "text-blue-400",
    bg: "bg-blue-500/10",
    border: "border-blue-500/20",
    glow: "hover:shadow-blue-500/10",
  },
  {
    title: "Quality Audit",
    desc: "Null checks, duplicate detection, and data health scoring.",
    icon: BarChart3,
    href: "/dashboard/quality",
    color: "text-amber-400",
    bg: "bg-amber-500/10",
    border: "border-amber-500/20",
    glow: "hover:shadow-amber-500/10",
  },
  {
    title: "Data Lineage",
    desc: "Visualize FK relationships and data flow across tables.",
    icon: GitBranch,
    href: "/dashboard/lineage",
    color: "text-purple-400",
    bg: "bg-purple-500/10",
    border: "border-purple-500/20",
    glow: "hover:shadow-purple-500/10",
  },
  {
    title: "Query Runner",
    desc: "Write and run SQL with AI-powered impact analysis.",
    icon: CodeXml,
    href: "/dashboard/query",
    color: "text-emerald-400",
    bg: "bg-emerald-500/10",
    border: "border-emerald-500/20",
    glow: "hover:shadow-emerald-500/10",
  },
];

function StatCard({ label, value, sub, icon: Icon, iconClass, loading }: any) {
  return (
    <div className="bg-card border border-border rounded-2xl p-5 card-lift group">
      <div className="flex items-center justify-between mb-3">
        <span className="text-[10px] font-bold uppercase tracking-[0.12em] text-muted-foreground">{label}</span>
        <div className={`w-8 h-8 rounded-lg flex items-center justify-center bg-secondary ${iconClass}`}>
          <Icon className="w-4 h-4" />
        </div>
      </div>
      {loading
        ? <div className="skeleton h-8 w-16 rounded-lg mb-2" />
        : <p className="text-3xl font-bold tracking-tight text-foreground">{value}</p>
      }
      <p className="text-[11px] text-muted-foreground mt-1.5 font-medium">{sub}</p>
    </div>
  );
}

export default function DashboardOverview() {
  const { data: session, isPending: authLoading } = authClient.useSession();
  const [connections, setConnections] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const greeting = getGreeting();

  useEffect(() => {
    async function load() {
      if (authLoading) return;
      const uid = session?.user?.id || "guest";
      const result = await getUserConnections(uid);
      if (result.success && Array.isArray(result.data)) setConnections(result.data);
      setIsLoading(false);
    }
    load();
  }, [session, authLoading]);

  return (
    <DashboardLayout>
      {/* ── Hero ──────────────────────────────────────────────── */}
      <div className="mb-8 animate-fade-in">
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <span className="badge-success"><span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />Live</span>
              <span className="text-[10px] text-muted-foreground font-mono">startup_db connected</span>
            </div>
            <h1 className="text-3xl font-bold tracking-tight text-foreground">
              {greeting}, <span className="text-gradient">{session?.user?.name?.split(" ")[0] || "Explorer"}</span>
              <Sparkles className="inline-block w-6 h-6 ml-2 text-amber-400" />
            </h1>
            <p className="text-muted-foreground mt-1.5 leading-relaxed">
              Your intelligent data dictionary is synced and ready for analysis.
            </p>
          </div>
          <Link href="/connect">
            <button className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-primary text-primary-foreground text-sm font-semibold hover:bg-primary/90 transition-all shadow-lg shadow-primary/20 shrink-0 animate-pulse-glow">
              <Database className="w-4 h-4" />
              Connect Database
            </button>
          </Link>
        </div>
      </div>

      {/* ── Stats ─────────────────────────────────────────────── */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <div className="animate-fade-in stagger-1">
          <StatCard
            label="Active Sources"
            value={isLoading ? "…" : connections.length}
            sub="Databases connected"
            icon={Database}
            iconClass="text-primary"
            loading={isLoading}
          />
        </div>
        <div className="animate-fade-in stagger-2">
          <StatCard label="Sync Health" value="100%" sub="All systems operational" icon={RefreshCw} iconClass="text-emerald-400" />
        </div>
        <div className="animate-fade-in stagger-3">
          <StatCard label="AI Engine" value="Ready" sub="Gemini 2.5 Flash active" icon={Sparkles} iconClass="text-blue-400" />
        </div>
        <div className="animate-fade-in stagger-4">
          <StatCard label="Avg Latency" value="~42ms" sub="Query execution time" icon={Zap} iconClass="text-amber-400" />
        </div>
      </div>

      {/* ── Features + Sources ────────────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

        {/* Feature Cards */}
        <div className="lg:col-span-2">
          <p className="divider-label mb-4">Functional Areas</p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {quickActions.map((action, i) => (
              <Link key={action.title} href={action.href}>
                <div className={`card-lift group bg-card border ${action.border} rounded-2xl p-5 h-full cursor-pointer hover:shadow-xl ${action.glow} transition-all duration-200`}>
                  <div className={`w-10 h-10 rounded-xl ${action.bg} ${action.color} flex items-center justify-center mb-4 group-hover:scale-110 transition-transform duration-200 border ${action.border}`}>
                    <action.icon className="w-5 h-5" />
                  </div>
                  <h3 className="font-bold text-foreground mb-1.5 flex items-center gap-2 text-sm">
                    {action.title}
                    <ArrowRight className="w-3.5 h-3.5 opacity-0 -translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 transition-all duration-200" />
                  </h3>
                  <p className="text-sm text-muted-foreground leading-relaxed">{action.desc}</p>
                </div>
              </Link>
            ))}
          </div>
        </div>

        {/* Connected Sources */}
        <div>
          <p className="divider-label mb-4">Connected Sources</p>
          <div className="bg-card border border-border rounded-2xl overflow-hidden">
            {isLoading ? (
              <div className="p-6 space-y-3">
                {[1, 2].map(i => <div key={i} className="skeleton h-14 rounded-xl" />)}
              </div>
            ) : connections.length > 0 ? (
              <div className="divide-y divide-border">
                {connections.slice(0, 6).map((conn) => (
                  <Link key={conn.id} href={`/dashboard/tables/${conn.id}`}>
                    <div className="flex items-center justify-between px-4 py-3.5 hover:bg-secondary/40 transition-colors group">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-8 h-8 rounded-lg bg-primary/10 border border-primary/20 flex items-center justify-center shrink-0">
                          <Database className="w-3.5 h-3.5 text-primary" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-semibold truncate text-foreground">{conn.name}</p>
                          <p className="text-[10px] text-muted-foreground font-mono uppercase">{conn.provider}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="badge-success hidden sm:flex">Live</span>
                        <ChevronRight className="w-4 h-4 text-muted-foreground group-hover:text-primary group-hover:translate-x-0.5 transition-all" />
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            ) : (
              <div className="p-8 text-center">
                <Database className="w-10 h-10 text-muted-foreground/30 mx-auto mb-3" />
                <p className="text-sm text-muted-foreground mb-4 font-medium">No databases connected yet.</p>
                <Link href="/connect">
                  <button className="px-4 py-2 rounded-lg bg-primary/10 text-primary text-sm font-semibold hover:bg-primary/20 transition-colors border border-primary/20">
                    Connect Now →
                  </button>
                </Link>
              </div>
            )}
          </div>

          {/* AI Status Card */}
          <div className="mt-4 bg-card border border-border rounded-2xl p-4">
            <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground mb-3">AI Stack</p>
            <div className="space-y-2">
              {[
                { name: "Gemini 2.5 Flash", role: "Documentation & Analysis", status: true },
                { name: "Groq LLaMA 3.3", role: "Chat Inference", status: true },
                { name: "Mixedbread mxbai", role: "Vector Embeddings", status: true },
              ].map(ai => (
                <div key={ai.name} className="flex items-center justify-between py-1">
                  <div>
                    <p className="text-xs font-semibold text-foreground">{ai.name}</p>
                    <p className="text-[10px] text-muted-foreground">{ai.role}</p>
                  </div>
                  <span className={ai.status ? "badge-success" : "badge-warning"}>
                    {ai.status ? "Ready" : "Offline"}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}

function getGreeting() {
  const h = new Date().getHours();
  if (h < 12) return "Good morning";
  if (h < 17) return "Good afternoon";
  return "Good evening";
}