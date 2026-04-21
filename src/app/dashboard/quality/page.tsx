"use client";

import { useState, useEffect } from "react";
import DashboardLayout from "../../../components/dashboard/DashboardLayout";
import { getTableQuality, getUserConnections, getDatabaseMetadata, getConnectionStringById } from "../../../actions/db";
import { authClient } from "@/src/components/landing/auth";
import { Loader2, AlertTriangle, CheckCircle2, BarChart3, Sparkles, Database, TrendingUp, ShieldCheck } from "lucide-react";

const FALLBACK_URI = process.env.NEXT_PUBLIC_FALLBACK_URI!;

function ScoreRing({ score }: { score: number }) {
  const color = score > 90 ? "#22c55e" : score > 70 ? "#f59e0b" : "#ef4444";
  const r = 28; const c = 2 * Math.PI * r;
  const dash = (score / 100) * c;
  return (
    <div className="relative w-20 h-20 flex items-center justify-center">
      <svg className="absolute inset-0 -rotate-90" width="80" height="80" viewBox="0 0 80 80">
        <circle cx="40" cy="40" r={r} fill="none" stroke="hsl(var(--secondary))" strokeWidth="6" />
        <circle cx="40" cy="40" r={r} fill="none" stroke={color} strokeWidth="6"
          strokeDasharray={`${dash} ${c}`} strokeLinecap="round"
          style={{ transition: "stroke-dasharray 1s ease" }} />
      </svg>
      <span className="text-lg font-black" style={{ color }}>{score}%</span>
    </div>
  );
}

export default function QualityPage() {
  const { data: session } = authClient.useSession();
  const [connections, setConnections] = useState<any[]>([]);
  const [selectedConn, setSelectedConn] = useState<string>("");
  const [tables, setTables] = useState<any[]>([]);
  const [selectedTable, setSelectedTable] = useState<string>("");
  const [isFetchingTables, setIsFetchingTables] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [qualityData, setQualityData] = useState<any>(null);

  useEffect(() => {
    const init = async () => {
      const uid = session?.user?.id || "guest";
      const res = await getUserConnections(uid);
      const userConns = res.success ? (res.data || []) : [];
      setConnections(userConns);
      if (userConns.length > 0) fetchTables(userConns[0].id, userConns);
    };
    init();
  }, [session]);

  const getEffectiveUri = async (connId: string, conns: any[] = connections) => {
    const uid = session?.user?.id || "guest";
    const vaultUri = await getConnectionStringById(connId, uid);
    const conn = conns.find(c => c.id === connId);
    return vaultUri || conn?.tableUri || FALLBACK_URI;
  };

  const fetchTables = async (connId: string, conns: any[] = connections) => {
    if (!connId) { setSelectedConn(""); setTables([]); return; }
    setSelectedConn(connId);
    setQualityData(null);
    setTables([]);
    setIsFetchingTables(true);
    try {
      const uri = await getEffectiveUri(connId, conns);
      if (!uri) return;
      const res = await getDatabaseMetadata(uri);
      if (res.success && res.data?.schema) {
        const names = Array.from(new Set(res.data.schema.map((s: any) => s.table_name || s.TABLE_NAME))).filter(Boolean);
        setTables(names.map(name => ({
          name: name as string,
          columns: res.data.schema.filter((s: any) => (s.table_name || s.TABLE_NAME) === name)
        })));
      }
    } finally { setIsFetchingTables(false); }
  };

  const runAudit = async () => {
    const tableObj = tables.find(t => t.name === selectedTable);
    if (!selectedConn || !tableObj) return;
    setIsAnalyzing(true);
    try {
      const uri = await getEffectiveUri(selectedConn);
      if (!uri) throw new Error("No URI");
      const res = await getTableQuality(uri, selectedTable, tableObj.columns);
      if (res.success) setQualityData(res.data);
    } finally { setIsAnalyzing(false); }
  };

  const overallScore = qualityData
    ? Math.round(qualityData.metrics.reduce((s: number, m: any) => s + m.completeness, 0) / qualityData.metrics.length)
    : null;

  return (
    <DashboardLayout>
      <div className="mb-6 animate-fade-in">
        <h1 className="text-2xl font-bold tracking-tight text-foreground">Data Quality Audit</h1>
        <p className="text-sm text-muted-foreground mt-0.5">Analyze completeness, uniqueness, and statistical health of your tables.</p>
      </div>

      {/* Controls */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mb-8 animate-fade-in stagger-1">
        <div className="space-y-1.5">
          <label className="text-[10px] uppercase font-bold text-muted-foreground tracking-widest">Database Source</label>
          <select
            className="flex h-10 w-full rounded-xl border border-border bg-card px-3 py-2 text-sm focus:ring-2 focus:ring-primary/50 outline-none transition-all"
            value={selectedConn}
            onChange={(e) => fetchTables(e.target.value)}
          >
            <option value="">Select Connection</option>
            {connections.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </div>

        <div className="space-y-1.5">
          <label className="text-[10px] uppercase font-bold text-muted-foreground tracking-widest">Schema Table</label>
          <div className="relative">
            <select
              className={`flex h-10 w-full rounded-xl border border-border bg-card px-3 py-2 text-sm outline-none transition-all ${isFetchingTables ? "opacity-50 cursor-not-allowed" : ""}`}
              disabled={!tables.length || isFetchingTables}
              value={selectedTable}
              onChange={(e) => setSelectedTable(e.target.value)}
            >
              <option value="">{isFetchingTables ? "Loading schema…" : "Select Table"}</option>
              {tables.map(t => <option key={t.name} value={t.name}>{t.name}</option>)}
            </select>
            {isFetchingTables && <Loader2 className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 animate-spin text-primary" />}
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="text-[10px] uppercase font-bold text-muted-foreground tracking-widest opacity-0">Action</label>
          <button
            onClick={runAudit}
            className="w-full h-10 rounded-xl bg-primary text-primary-foreground text-sm font-bold flex items-center justify-center gap-2 transition-all hover:bg-primary/90 disabled:opacity-50 disabled:cursor-not-allowed shadow-md shadow-primary/20"
            disabled={!selectedTable || isAnalyzing || isFetchingTables}
          >
            {isAnalyzing ? <Loader2 className="animate-spin w-4 h-4" /> : <Sparkles className="w-4 h-4" />}
            {isAnalyzing ? "Analyzing…" : "Run Quality Audit"}
          </button>
        </div>
      </div>

      {/* Analyzing state */}
      {!qualityData && isAnalyzing && (
        <div className="flex flex-col items-center justify-center py-24 border-2 border-dashed border-border rounded-2xl bg-card/20 animate-fade-in">
          <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mb-4 animate-pulse-glow">
            <BarChart3 className="w-8 h-8 text-primary" />
          </div>
          <p className="text-sm font-medium text-muted-foreground">
            Running statistical analysis on <span className="font-mono font-bold text-primary">{selectedTable}</span>…
          </p>
        </div>
      )}

      {/* Results */}
      {qualityData && (
        <div className="space-y-6 animate-fade-in">
          {/* Summary row */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="md:col-span-1 bg-card border border-border rounded-2xl p-5 flex items-center gap-4">
              {overallScore !== null && <ScoreRing score={overallScore} />}
              <div>
                <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Overall Health</p>
                <p className="text-lg font-bold">{overallScore! > 90 ? "Excellent" : overallScore! > 70 ? "Good" : "Needs Work"}</p>
              </div>
            </div>
            <div className="bg-card border border-border rounded-2xl p-5 flex items-center gap-4">
              <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
                <Database className="w-5 h-5 text-primary" />
              </div>
              <div>
                <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Total Records</p>
                <p className="text-2xl font-black">{qualityData.totalRows.toLocaleString()}</p>
              </div>
            </div>
            <div className="bg-card border border-border rounded-2xl p-5 flex items-center gap-4">
              <div className="w-10 h-10 rounded-xl bg-blue-500/10 flex items-center justify-center">
                <TrendingUp className="w-5 h-5 text-blue-400" />
              </div>
              <div>
                <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Columns</p>
                <p className="text-2xl font-black">{qualityData.metrics.length}</p>
              </div>
            </div>
            <div className="bg-card border border-border rounded-2xl p-5 flex items-center gap-4">
              <div className="w-10 h-10 rounded-xl bg-emerald-500/10 flex items-center justify-center">
                <ShieldCheck className="w-5 h-5 text-emerald-400" />
              </div>
              <div>
                <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Perfect Cols</p>
                <p className="text-2xl font-black">{qualityData.metrics.filter((m: any) => m.completeness === 100).length}</p>
              </div>
            </div>
          </div>

          {/* Column cards */}
          <div>
            <p className="divider-label mb-4">Column Analysis — <span className="font-mono text-primary">{selectedTable}</span></p>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {qualityData.metrics.map((m: any, i: number) => {
                const complete = m.completeness >= 100;
                return (
                  <div
                    key={m.column}
                    className="bg-card border border-border rounded-2xl p-5 card-lift animate-fade-in"
                    style={{ animationDelay: `${i * 40}ms` }}
                  >
                    <div className="flex justify-between items-start mb-4">
                      <div>
                        <h3 className="font-bold text-sm font-mono text-foreground">{m.column}</h3>
                        <code className="text-[10px] text-muted-foreground bg-secondary px-1.5 py-0.5 rounded mt-1 inline-block">{m.type}</code>
                      </div>
                      {complete
                        ? <div className="badge-success"><CheckCircle2 className="w-3 h-3" />100%</div>
                        : <div className="badge-warning"><AlertTriangle className="w-3 h-3" />{m.completeness.toFixed(1)}%</div>
                      }
                    </div>

                    <div className="space-y-1.5 mb-4">
                      <div className="flex justify-between text-[10px] font-semibold">
                        <span className="text-muted-foreground">Completeness</span>
                        <span className={complete ? "text-emerald-400" : "text-amber-400"}>{m.completeness.toFixed(1)}%</span>
                      </div>
                      <div className="h-1.5 w-full bg-secondary rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-1000 ${complete ? "bg-emerald-500" : "bg-amber-500"}`}
                          style={{ width: `${m.completeness}%` }}
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3 pt-3 border-t border-border/50">
                      <div>
                        <p className="text-[9px] text-muted-foreground uppercase font-bold tracking-tight mb-0.5">Uniqueness</p>
                        <p className="text-sm font-black">{m.uniqueness.toFixed(1)}%</p>
                      </div>
                      {m.avg !== null && (
                        <div>
                          <p className="text-[9px] text-muted-foreground uppercase font-bold tracking-tight mb-0.5">Mean</p>
                          <p className="text-sm font-black text-primary">{Number(m.avg).toLocaleString()}</p>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}