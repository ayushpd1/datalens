"use client";

import { Suspense, useEffect, useState } from "react";
import { ArrowRight, CheckCircle2, Loader2, Lock, Database, Zap, Shield, AlertCircle } from "lucide-react";
import { SiPostgresql, SiMysql, SiSnowflake } from "react-icons/si";
import { getDatabaseMetadata } from "../../actions/db";
import { useRouter, useSearchParams } from "next/navigation";
import { authClient } from "@/src/components/landing/auth";
import { saveConnection } from "@/src/actions/db";

type DBType = "postgresql" | "mysql" | "snowflake" | null;

const databases = [
  { id: "postgresql", name: "PostgreSQL", icon: SiPostgresql, color: "text-blue-400", border: "border-blue-500/30", bg: "bg-blue-500/5", glow: "hover:shadow-blue-500/10" },
  { id: "mysql",      name: "MySQL",      icon: SiMysql,      color: "text-cyan-400",  border: "border-cyan-500/30",  bg: "bg-cyan-500/5",  glow: "hover:shadow-cyan-500/10" },
  { id: "snowflake",  name: "Snowflake",  icon: SiSnowflake,  color: "text-sky-400",   border: "border-sky-500/30",   bg: "bg-sky-500/5",   glow: "hover:shadow-sky-500/10" },
];

const placeholders: Record<string, string> = {
  mysql:      "mysql://user:password@host:3306/dbname",
  snowflake:  "snowflake://user:pass@account.region.azure/db/schema?warehouse=wh",
  postgresql: "postgresql://user:password@localhost:5432/dbname",
};

function ConnectPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { data: session } = authClient.useSession();
  const [selectedDB, setSelectedDB] = useState<DBType>(null);
  const [connString, setConnString] = useState("");
  const [isConnecting, setIsConnecting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [step, setStep] = useState<"idle" | "validating" | "saving" | "syncing">("idle");

  useEffect(() => {
    const demo = searchParams.get("demo");
    if (demo === "retail-ops") {
      setSelectedDB("postgresql");
      setConnString("mock://retail-ops-demo");
      setError(null);
    }
  }, [searchParams]);

  const handleConnect = async () => {
    const userId = session?.user?.id || "guest";
    setIsConnecting(true);
    setError(null);
    setStep("validating");

    try {
      const result = await getDatabaseMetadata(connString);
      if (!result.success || !result.data) {
        setError(result.error || "Failed to connect — check your connection string.");
        return;
      }
      setStep("saving");
      const saveResult = await saveConnection({
        userId,
        name: `${selectedDB?.toUpperCase()} Source`,
        provider: selectedDB!,
        uri: connString,
      });

      if (saveResult.success && "id" in saveResult && saveResult.id) {
        setStep("syncing");
        try {
          const { syncTableMetadata } = await import("../../actions/metadata");
          const organized = result.data.schema.reduce((acc: any, curr: any) => {
            if (!acc[curr.table_name]) acc[curr.table_name] = { name: curr.table_name, columns: [] };
            acc[curr.table_name].columns.push(curr);
            return acc;
          }, {});
          await syncTableMetadata(saveResult.id, Object.values(organized));
        } catch (syncErr) {
          console.error("Silent sync error:", syncErr);
        }
        router.push(`/dashboard/tables/${saveResult.id}`);
      } else {
        setError((saveResult as any).error || "Failed to save connection.");
      }
    } catch (err) {
      setError("A critical error occurred. Please try again.");
    } finally {
      setIsConnecting(false);
      setStep("idle");
    }
  };

  const stepLabel = { idle: "", validating: "Validating connection…", saving: "Saving to vault…", syncing: "Syncing schema…" }[step];

  const fillRetailDemo = () => {
    setSelectedDB("postgresql");
    setConnString("mock://retail-ops-demo");
    setError(null);
  };

  return (
    <div className="min-h-screen ambient-bg flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-3xl animate-fade-in">

        {/* Header */}
        <div className="text-center mb-10">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-primary/10 border border-primary/20 text-primary text-xs font-semibold mb-4">
            <Shield className="w-3 h-3" /> Encrypted Connection Vault
          </div>
          <h1 className="text-3xl font-bold tracking-tight text-foreground mb-2">
            Connect your <span className="text-gradient">Data Source</span>
          </h1>
          <p className="text-muted-foreground">Select a database type and provide your connection string.</p>
        </div>

        <div className="mb-8 rounded-2xl border border-emerald-500/20 bg-card/80 p-5 shadow-lg shadow-emerald-500/5">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-emerald-400">New Demo Database</p>
              <h2 className="mt-1 text-lg font-bold text-foreground">Retail Ops Demo DB</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                8 related tables, 100 rows per table, and foreign keys across orders, items, shipments, products, suppliers, warehouses, and customers.
              </p>
              <p className="mt-2 font-mono text-xs text-emerald-300">mock://retail-ops-demo</p>
            </div>
            <button
              onClick={fillRetailDemo}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-emerald-500 px-5 text-sm font-bold text-black transition-all hover:bg-emerald-400"
            >
              <Zap className="h-4 w-4" />
              Use This DB
            </button>
          </div>
        </div>

        {/* DB Type Cards */}
        <div className="grid grid-cols-3 gap-4 mb-8">
          {databases.map((db) => {
            const Icon = db.icon;
            const isSelected = selectedDB === db.id;
            return (
              <button
                key={db.id}
                onClick={() => { setSelectedDB(db.id as DBType); setConnString(""); setError(null); }}
                className={`relative p-6 rounded-2xl border-2 transition-all duration-200 cursor-pointer hover:shadow-xl ${db.glow} ${
                  isSelected
                    ? `${db.border} ${db.bg} shadow-lg`
                    : "border-border bg-card hover:border-border/80"
                }`}
              >
                {isSelected && (
                  <CheckCircle2 className="absolute top-3 right-3 w-4 h-4 text-primary" />
                )}
                <div className="flex flex-col items-center gap-3">
                  <Icon className={`w-10 h-10 transition-transform duration-200 ${isSelected ? db.color : "text-muted-foreground"} ${isSelected ? "scale-110" : ""}`} />
                  <span className={`font-semibold text-sm transition-colors ${isSelected ? "text-foreground" : "text-muted-foreground"}`}>
                    {db.name}
                  </span>
                </div>
              </button>
            );
          })}
        </div>

        {/* Connection Form */}
        {selectedDB && (
          <div className="bg-card border border-border rounded-2xl p-6 space-y-5 animate-scale-in">
            <div>
              <label className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground mb-2">
                <Lock className="w-3 h-3" /> {selectedDB.toUpperCase()} Connection String
              </label>
              <input
                type="password"
                placeholder={placeholders[selectedDB] || placeholders.postgresql}
                value={connString}
                onChange={(e) => setConnString(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && connString && !isConnecting && handleConnect()}
                className="w-full h-12 px-4 rounded-xl border border-border bg-background text-sm font-mono focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition-all placeholder:text-muted-foreground/40"
              />
              <p className="text-[10px] text-muted-foreground mt-2 font-mono opacity-60">
                {placeholders[selectedDB]}
              </p>
            </div>

            {error && (
              <div className="flex items-start gap-3 p-4 bg-destructive/10 border border-destructive/20 rounded-xl text-destructive text-sm">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            <button
              className="w-full h-12 rounded-xl bg-primary text-primary-foreground text-sm font-bold flex items-center justify-center gap-2 transition-all hover:bg-primary/90 disabled:opacity-50 disabled:cursor-not-allowed shadow-lg shadow-primary/20"
              disabled={!connString || isConnecting}
              onClick={handleConnect}
            >
              {isConnecting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  {stepLabel}
                </>
              ) : (
                <>
                  <Database className="w-4 h-4" />
                  Connect & Analyze
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>

            {/* Progress steps */}
            {isConnecting && (
              <div className="flex items-center justify-center gap-6 pt-2">
                {["validating", "saving", "syncing"].map((s, i) => (
                  <div key={s} className="flex items-center gap-1.5">
                    <div className={`w-2 h-2 rounded-full transition-colors ${step === s ? "bg-primary animate-pulse" : ["validating","saving","syncing"].indexOf(step) > i ? "bg-primary/40" : "bg-border"}`} />
                    <span className={`text-[10px] capitalize font-semibold ${step === s ? "text-primary" : "text-muted-foreground"}`}>{s}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        <p className="text-center text-[10px] text-muted-foreground mt-6">
          Your connection string is encrypted in transit and never stored in plaintext.
        </p>
      </div>
    </div>
  );
}

export default function ConnectPage() {
  return (
    <Suspense fallback={<div className="min-h-screen ambient-bg" />}>
      <ConnectPageContent />
    </Suspense>
  );
}
