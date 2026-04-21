"use client";

import { useEffect, useState } from "react";
import DashboardLayout from "../../../components/dashboard/DashboardLayout";
import { Database, Plus, Search, ExternalLink, Trash2, ShieldCheck, Loader2, Sparkles, Activity } from "lucide-react";
import Link from "next/link";
import { getUserConnections, deleteConnection } from "../../../actions/db";
import { authClient } from "@/src/components/landing/auth";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/src/components/ui/dropdown-menu";
import { toast } from "sonner";

export default function ConnectionsPage() {
  const { data: session } = authClient.useSession();
  const [connections, setConnections] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const fetchConnections = async () => {
    setLoading(true);
    const uid = session?.user?.id || "guest";
    const result = await getUserConnections(uid);
    if (result.success) setConnections(result.data || []);
    setLoading(false);
  };

  useEffect(() => { fetchConnections(); }, [session]);

  const handleDelete = async (id: string) => {
    const uid = session?.user?.id || "guest";
    if (!confirm("Remove this connection?")) return;
    setDeletingId(id);
    const res = await deleteConnection(id, uid);
    if (res.success) {
      setConnections(prev => prev.filter(c => c.id !== id));
      toast.success("Connection removed.");
    } else {
      toast.error(res.error || "Failed to delete.");
    }
    setDeletingId(null);
  };

  const filtered = connections.filter(c =>
    c.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    c.provider?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <DashboardLayout>
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8 animate-fade-in">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">Data Sources</h1>
          <p className="text-sm text-muted-foreground mt-0.5">Manage and explore your connected databases.</p>
        </div>
        <Link href="/connect">
          <button className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-primary text-primary-foreground text-sm font-semibold hover:bg-primary/90 transition-all shadow-lg shadow-primary/20">
            <Plus className="w-4 h-4" /> Add Connection
          </button>
        </Link>
      </div>

      {/* Search */}
      <div className="relative mb-6 max-w-sm animate-fade-in stagger-1">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
        <input
          placeholder="Search connections…"
          className="w-full h-10 pl-9 pr-4 rounded-xl border border-border bg-card text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all placeholder:text-muted-foreground/50"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
        />
      </div>

      {/* Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3].map(i => <div key={i} className="skeleton h-44 rounded-2xl" />)}
        </div>
      ) : filtered.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((conn, i) => (
            <div
              key={conn.id}
              className={`relative group bg-card border border-border rounded-2xl overflow-hidden card-lift animate-fade-in`}
              style={{ animationDelay: `${i * 60}ms` }}
            >
              {/* Top accent bar */}
              <div className="h-0.5 w-full bg-gradient-to-r from-primary/60 via-primary to-primary/60 group-hover:opacity-100 opacity-0 transition-opacity duration-300" />

              <div className="p-5">
                <div className="flex items-start justify-between mb-4">
                  <div className="w-10 h-10 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center">
                    <Database className="w-5 h-5 text-primary" />
                  </div>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <button className="w-8 h-8 rounded-lg flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors opacity-0 group-hover:opacity-100">
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><circle cx="12" cy="5" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="12" cy="19" r="2"/></svg>
                      </button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="w-40">
                      <DropdownMenuItem
                        className="text-destructive cursor-pointer text-sm"
                        onClick={() => handleDelete(conn.id)}
                        disabled={deletingId === conn.id}
                      >
                        <Trash2 className="w-3.5 h-3.5 mr-2" />
                        {deletingId === conn.id ? "Removing…" : "Remove"}
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>

                <h3 className="font-bold text-foreground truncate mb-1">{conn.name}</h3>
                <div className="flex items-center gap-2 flex-wrap">
                  <code className="text-[10px] px-1.5 py-0.5 rounded-md bg-secondary text-muted-foreground font-mono uppercase">
                    {conn.provider}
                  </code>
                  <span className="flex items-center gap-1 text-[10px] text-emerald-400 font-medium">
                    <ShieldCheck className="w-3 h-3" /> Encrypted
                  </span>
                  <span className="badge-success">Live</span>
                </div>

                <Link href={`/dashboard/tables/${conn.id}`} className="block mt-5">
                  <button className="w-full h-9 rounded-xl border border-border bg-secondary/50 text-sm font-semibold flex items-center justify-center gap-2 hover:bg-primary hover:text-primary-foreground hover:border-primary transition-all duration-200 group/btn">
                    Explore Schema
                    <ExternalLink className="w-3.5 h-3.5 transition-transform group-hover/btn:translate-x-0.5" />
                  </button>
                </Link>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center py-32 border-2 border-dashed border-border rounded-2xl bg-card/20 animate-fade-in">
          <div className="w-16 h-16 rounded-2xl bg-secondary flex items-center justify-center mb-4">
            <Activity className="w-8 h-8 text-muted-foreground/30" />
          </div>
          <h2 className="text-lg font-semibold text-foreground mb-1">
            {searchQuery ? "No Matches Found" : "No Databases Connected"}
          </h2>
          <p className="text-sm text-muted-foreground mb-6">
            {searchQuery ? "Try a different search term." : "Add your first database to get started."}
          </p>
          {!searchQuery && (
            <Link href="/connect">
              <button className="px-5 py-2.5 rounded-xl bg-primary text-primary-foreground text-sm font-semibold hover:bg-primary/90 transition-all shadow-lg shadow-primary/20">
                Connect Database →
              </button>
            </Link>
          )}
        </div>
      )}
    </DashboardLayout>
  );
}