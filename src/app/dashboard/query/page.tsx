"use client";

import { useState, useEffect, useRef } from "react";
import DashboardLayout from "../../../components/dashboard/DashboardLayout";
import { getUserConnections, runCustomQuery, analyzeImpactAction } from "../../../actions/db";
import { getDataQualityMetrics, getStructuralAnalysis } from "../../../actions/dataQuality";
import { authClient } from "@/src/components/landing/auth";
import { Loader2, Play, FileJson, Database, ShieldAlert, Zap, Network, BarChart3, AlertTriangle, CheckCircle2, Code2, ScrollText, Copy, Download } from "lucide-react";
import { Progress } from "../../../components/ui/progress";
import { toast } from "sonner";

const DEFAULT_SQL = `-- Query your startup_db database
SELECT *
FROM companies
LIMIT 25;`;

function stripLeadingSqlComments(sql: string) {
  return sql.replace(/^\s*(?:(?:--[^\n]*\n)|(?:\/\*[\s\S]*?\*\/\s*))*/, "").trimStart();
}

export default function QueryPage() {
  const { data: session } = authClient.useSession();
  const [connections, setConnections]         = useState<any[]>([]);
  const [selectedConn, setSelectedConn]       = useState("");
  const [sqlText, setSqlText]                 = useState(DEFAULT_SQL);
  const [results, setResults]                 = useState<any[]>([]);
  const [isRunning, setIsRunning]             = useState(false);
  const [error, setError]                     = useState<string | null>(null);
  const [impactAnalysis, setImpactAnalysis]   = useState<any>(null);
  const [activeTab, setActiveTab]             = useState<"graph" | "quality" | "execution">("graph");
  const [qualityResults, setQualityResults]   = useState<any>(null);
  const [isAnalyzingQuality, setIsAnalyzingQuality] = useState(false);
  const [riskLevel, setRiskLevel]             = useState<"LOW" | "MEDIUM" | "HIGH">("LOW");
  const [structuralInsights, setStructuralInsights] = useState<any>(null);
  const [execTime, setExecTime]               = useState<number | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    const init = async () => {
      const uid = session?.user?.id || "guest";
      const res = await getUserConnections(uid);
      const conns = res.success ? (res.data || []) : [];
      setConnections(conns);
      if (conns.length > 0) {
        setSelectedConn(conns[0].id);
        setSqlText(DEFAULT_SQL);
      }
    };
    init();
  }, [session]);

  const execute = async () => {
    const sql = sqlText.trim();
    if (!sql) return;
    const normalizedSql = stripLeadingSqlComments(sql);

    // Use fallback URI if no connection selected yet
    const connToUse = selectedConn || (connections[0]?.id ?? "");
    if (!connToUse) {
      setError("No database connection available. Please connect a database first.");
      return;
    }
    if (connToUse !== selectedConn) setSelectedConn(connToUse);

    const readOnly = /^(SELECT|WITH|SHOW|DESCRIBE|EXPLAIN)\b/i;
    if (!readOnly.test(normalizedSql)) {
      setError("Security: Only read-only queries are permitted (SELECT, WITH, SHOW, DESCRIBE, EXPLAIN).");
      return;
    }

    setIsRunning(true);
    setError(null);
    setResults([]);
    setImpactAnalysis(null);
    setQualityResults(null);
    setExecTime(null);
    const t0 = Date.now();

    try {
      const [dbRes, analysisRes] = await Promise.all([
        runCustomQuery(connToUse, session?.user?.id || "guest", sql),
        analyzeImpactAction(sql),
      ]);

      setExecTime(Date.now() - t0);
      setImpactAnalysis(analysisRes.success ? analysisRes.data : null);
      setRiskLevel("LOW");

      if (dbRes.success) {
        const data = (dbRes.data as any[]) || [];
        setResults(data);
        if (data.length === 0) setError("Query returned 0 rows.");

        const tableMatch = normalizedSql.match(/FROM\s+(\w+)/i);
        if (tableMatch?.[1]) fetchQuality(tableMatch[1], connToUse);
      } else {
        setError(dbRes.error || "Query execution failed.");
      }
    } catch (err: any) {
      setError(err.message || "Execution failed.");
    } finally {
      setIsRunning(false);
    }
  };

  const fetchQuality = async (tableName: string, connId?: string) => {
    setIsAnalyzingQuality(true);
    const conn = connId || selectedConn;
    const res = await getDataQualityMetrics(tableName, conn, session?.user?.id || "guest");
    if (res.success) setQualityResults(res.data);
    setIsAnalyzingQuality(false);

    const structRes = await getStructuralAnalysis(conn);
    if (structRes.success) setStructuralInsights(structRes.data);
  };

  const copyResults = () => {
    if (!results.length) return;
    const csv = [Object.keys(results[0]).join(","), ...results.map(r => Object.values(r).join(","))].join("\n");
    navigator.clipboard.writeText(csv);
    toast.success("Results copied as CSV");
  };

  const tabs = [
    { id: "graph",     label: "Impact",   icon: Network },
    { id: "quality",   label: "Quality",  icon: BarChart3 },
    { id: "execution", label: "Execution",icon: ScrollText },
  ] as const;

  return (
    <DashboardLayout>
      <div className="flex flex-col h-[calc(100vh-8rem)] gap-3 overflow-hidden animate-fade-in">

        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 shrink-0">
          <div>
            <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
              SQL Lab
              <span className="text-[10px] px-2 py-1 rounded-full bg-primary/10 text-primary font-bold uppercase tracking-wider">AI Enhanced</span>
            </h1>
            <p className="text-xs text-muted-foreground mt-0.5">Execute queries with automated impact & quality analysis.</p>
          </div>
          <div className="flex items-center gap-2">
            <select
              className="h-9 w-52 rounded-xl border border-border bg-card px-3 text-sm focus:ring-2 focus:ring-primary/50 outline-none transition-all"
              value={selectedConn}
              onChange={(e) => setSelectedConn(e.target.value)}
            >
              {connections.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
            <button
              onClick={execute}
              disabled={isRunning}
              className="h-9 px-4 rounded-xl bg-primary text-primary-foreground text-sm font-bold flex items-center gap-2 hover:bg-primary/90 disabled:opacity-50 transition-all shadow-md shadow-primary/20"
            >
              {isRunning ? <Loader2 className="w-4 h-4 animate-spin" /> : <Play className="w-4 h-4" />}
              {isRunning ? "Running…" : "Run Query"}
            </button>
          </div>
        </div>

        {/* Main grid */}
        <div className="flex-1 grid grid-cols-1 lg:grid-cols-3 gap-3 min-h-0 overflow-hidden">

          {/* Left: Editor + Results */}
          <div className="lg:col-span-2 flex flex-col gap-3 min-h-0 overflow-hidden">

            {/* SQL Editor */}
            <div className="flex-1 min-h-0 rounded-2xl border border-border overflow-hidden flex flex-col" style={{ background: "hsl(222 20% 5%)" }}>
              {/* Editor toolbar */}
              <div className="flex items-center justify-between px-4 py-2 border-b border-border/50 bg-card/30">
                <div className="flex items-center gap-2">
                  <Code2 className="w-3.5 h-3.5 text-primary" />
                  <span className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">SQL Editor</span>
                </div>
                <div className="flex items-center gap-2">
                  {execTime && (
                    <span className="text-[10px] font-mono text-emerald-400 flex items-center gap-1">
                      <Zap className="w-2.5 h-2.5" />{execTime}ms
                    </span>
                  )}
                  <span className="text-[10px] text-muted-foreground font-mono">⌘↵ to run</span>
                </div>
              </div>
              <textarea
                ref={textareaRef}
                value={sqlText}
                onChange={(e) => setSqlText(e.target.value)}
                onKeyDown={(e) => { if ((e.metaKey || e.ctrlKey) && e.key === "Enter") { e.preventDefault(); execute(); } }}
                className="flex-1 w-full p-5 bg-transparent text-emerald-300 font-mono text-[13px] outline-none resize-none leading-relaxed"
                spellCheck={false}
                placeholder="-- Write your SQL query here…"
              />
            </div>

            {/* Results */}
            <div className="h-[38%] min-h-0 rounded-2xl border border-border overflow-hidden flex flex-col bg-card">
              <div className="flex items-center justify-between px-4 py-2.5 border-b border-border bg-muted/20 shrink-0">
                <span className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground flex items-center gap-2">
                  <FileJson className="w-3 h-3 text-primary" />
                  Result Set {results.length > 0 && <span className="badge-info">{results.length} rows</span>}
                </span>
                {results.length > 0 && (
                  <button onClick={copyResults} className="flex items-center gap-1 text-[10px] font-semibold text-muted-foreground hover:text-foreground transition-colors">
                    <Copy className="w-3 h-3" /> Copy CSV
                  </button>
                )}
              </div>

              <div className="flex-1 overflow-auto">
                {error && (
                  <div className="m-3 p-3 bg-destructive/10 border border-destructive/20 rounded-xl text-destructive text-xs flex items-start gap-2">
                    <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />{error}
                  </div>
                )}
                {results.length > 0 ? (
                  <table className="w-full text-left border-collapse min-w-max">
                    <thead className="sticky top-0 bg-muted/90 backdrop-blur-md">
                      <tr>
                        {Object.keys(results[0]).map((k) => (
                          <th key={k} className="px-4 py-2.5 text-[10px] font-bold uppercase tracking-wider border-b border-border text-muted-foreground whitespace-nowrap">{k}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {results.map((row, i) => (
                        <tr key={i} className={`border-b border-border/30 transition-colors hover:bg-primary/5 ${i % 2 === 0 ? "" : "bg-muted/10"}`}>
                          {Object.values(row).map((val: any, j) => (
                            <td key={j} className="px-4 py-2 text-[11px] font-mono text-foreground/80 whitespace-nowrap max-w-[200px] truncate">
                              {val === null ? <span className="text-muted-foreground/40 italic">null</span> : val?.toString()}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                ) : !error && (
                  <div className="h-full flex items-center justify-center opacity-20">
                    <Database className="w-10 h-10" />
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Right: Analysis Panel */}
          <div className="flex flex-col min-h-0 overflow-hidden rounded-2xl border border-primary/20 bg-primary/[0.02]">
            {/* Tabs */}
            <div className="flex shrink-0 border-b border-primary/10">
              {tabs.map(({ id, label, icon: Icon }) => (
                <button
                  key={id}
                  onClick={() => setActiveTab(id)}
                  className={`flex-1 flex items-center justify-center gap-1.5 py-3 text-[9px] font-bold uppercase tracking-wider transition-colors ${
                    activeTab === id ? "bg-primary/10 text-primary border-b-2 border-primary" : "text-muted-foreground hover:bg-primary/5"
                  }`}
                >
                  <Icon className="w-3 h-3" />{label}
                </button>
              ))}
            </div>

            <div className="flex-1 overflow-auto p-4 space-y-4">
              {/* Impact tab */}
              {activeTab === "graph" && (
                impactAnalysis ? (
                  <div className="space-y-3 animate-fade-in">
                    <div className="flex items-center justify-between p-3 bg-background rounded-xl border border-border">
                      <span className="text-[10px] text-muted-foreground font-bold uppercase">Graph Depth</span>
                      <span className="text-2xl font-black text-primary">{impactAnalysis.depth}</span>
                    </div>
                    <div>
                      <p className="text-[9px] font-bold text-muted-foreground uppercase tracking-widest mb-2">Schema Relations</p>
                      <div className="flex flex-wrap gap-1.5">
                        {impactAnalysis.relations?.map((rel: string, i: number) => (
                          <span key={i} className="data-chip text-[9px]">{rel}</span>
                        ))}
                      </div>
                    </div>
                    <div className="p-3 bg-amber-500/10 border border-amber-500/20 rounded-xl">
                      <p className={`text-[9px] font-bold uppercase mb-1.5 ${riskLevel === "HIGH" ? "text-destructive" : "text-amber-400"}`}>
                        <ShieldAlert className="inline w-3 h-3 mr-1" />
                        Risk: {riskLevel}
                      </p>
                      <p className="text-[11px] leading-relaxed text-foreground/80">{impactAnalysis.impact}</p>
                    </div>
                  </div>
                ) : (
                  <div className="h-40 flex flex-col items-center justify-center opacity-30">
                    <Network className="w-8 h-8 mb-2" />
                    <p className="text-[10px] uppercase text-center">Run a query to see<br />graph impact analysis</p>
                  </div>
                )
              )}

              {/* Quality tab */}
              {activeTab === "quality" && (
                isAnalyzingQuality ? (
                  <div className="h-40 flex flex-col items-center justify-center gap-3">
                    <Loader2 className="w-6 h-6 animate-spin text-primary" />
                    <p className="text-[10px] uppercase animate-pulse text-muted-foreground">Analyzing…</p>
                  </div>
                ) : qualityResults ? (
                  <div className="space-y-3 animate-fade-in">
                    <div className="p-4 bg-background rounded-xl border border-border">
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-[10px] font-bold uppercase text-muted-foreground">Health Score</span>
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                          qualityResults.health.status === "GOOD" ? "bg-emerald-500/10 text-emerald-400" :
                          qualityResults.health.status === "WARNING" ? "bg-amber-500/10 text-amber-400" :
                          "bg-destructive/10 text-destructive"
                        }`}>{qualityResults.health.status}</span>
                      </div>
                      <div className="flex items-baseline gap-1 mb-2">
                        <span className="text-3xl font-black">{qualityResults.health.score}</span>
                        <span className="text-muted-foreground/40 text-sm">/ 100</span>
                      </div>
                      <Progress value={qualityResults.health.score} className="h-1.5" />
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      {[
                        { label: "Orphans", value: qualityResults.orphans?.reduce((s: number, o: any) => s + o.orphan_count, 0) ?? 0, danger: true },
                        { label: "Duplicates", value: qualityResults.duplicates?.reduce((s: number, d: any) => s + d.count, 0) ?? 0, danger: true },
                        { label: "Null Issues", value: qualityResults.nullViolations?.length ?? 0, danger: qualityResults.nullViolations?.length > 0 },
                        { label: "Freshness", value: `${qualityResults.freshness?.freshness_days ?? "?"}d`, danger: false },
                      ].map(stat => (
                        <div key={stat.label} className="p-3 bg-background border border-border rounded-xl">
                          <p className="text-[9px] font-bold text-muted-foreground uppercase mb-1">{stat.label}</p>
                          <span className={`text-lg font-black ${stat.danger && stat.value !== 0 ? "text-destructive" : "text-foreground"}`}>
                            {stat.value}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div className="h-40 flex flex-col items-center justify-center opacity-30">
                    <BarChart3 className="w-8 h-8 mb-2" />
                    <p className="text-[10px] uppercase text-center">Run a query to see<br />quality metrics</p>
                  </div>
                )
              )}

              {/* Execution tab */}
              {activeTab === "execution" && (
                <div className="space-y-4 animate-fade-in">
                  {qualityResults?.executedQueries?.length > 0 ? (
                    qualityResults.executedQueries.map((q: any, i: number) => (
                      <div key={i} className="space-y-1.5">
                        <p className="text-[9px] font-mono text-primary/70 uppercase">{q.type}</p>
                        <pre className="p-3 bg-black/50 border border-primary/10 rounded-xl text-[9px] font-mono text-emerald-400 overflow-x-auto whitespace-pre-wrap leading-relaxed">{q.query}</pre>
                      </div>
                    ))
                  ) : (
                    <div className="h-40 flex flex-col items-center justify-center opacity-30">
                      <Code2 className="w-8 h-8 mb-2" />
                      <p className="text-[10px] uppercase text-center">No execution logs.<br />Run a query first.</p>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
