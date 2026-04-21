"use client";

import { useState, useEffect } from "react";
import {
  ReactFlow, Background, Controls, useNodesState, useEdgesState,
  ConnectionLineType, Handle, Position, MarkerType, Node, Edge,
  BackgroundVariant,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import dagre from "dagre";

import DashboardLayout from "../../../components/dashboard/DashboardLayout";
import { getUserConnections, getDatabaseRelations, getConnectionStringById } from "../../../actions/db";
import { authClient } from "@/src/components/landing/auth";
import { Loader2, Table2, Network, Key, GitBranch } from "lucide-react";

const dagreGraph = new dagre.graphlib.Graph();
dagreGraph.setDefaultEdgeLabel(() => ({}));

const getLayoutedElements = (nodes: Node[], edges: Edge[]) => {
  dagreGraph.setGraph({ rankdir: "LR", nodesep: 60, ranksep: 200 });
  nodes.forEach((n) => dagreGraph.setNode(n.id, { width: 240, height: Math.max(120, 40 + (n.data as any).columns.length * 22) }));
  edges.forEach((e) => dagreGraph.setEdge(e.source, e.target));
  dagre.layout(dagreGraph);
  return {
    nodes: nodes.map((n) => {
      const pos = dagreGraph.node(n.id);
      return { ...n, position: { x: pos.x - 120, y: pos.y - 60 } };
    }),
    edges,
  };
};

const TableNode = ({ data }: any) => (
  <div className="relative" style={{ minWidth: 220 }}>
    <Handle type="target" position={Position.Left}
      style={{ width: 10, height: 10, background: "hsl(var(--primary))", border: "2px solid hsl(var(--background))" }} />
    <div style={{
      background: "hsl(222 16% 9%)",
      border: "1px solid hsl(222 14% 18%)",
      borderRadius: 14,
      overflow: "hidden",
      boxShadow: "0 8px 32px -8px rgba(0,0,0,0.5)",
    }}>
      {/* Header */}
      <div style={{
        background: "linear-gradient(135deg, hsl(var(--primary)/0.15), hsl(var(--primary)/0.05))",
        borderBottom: "1px solid hsl(var(--primary)/0.15)",
        padding: "8px 10px",
        display: "flex", alignItems: "center", gap: 6,
      }}>
        <Table2 style={{ width: 12, height: 12, color: "hsl(var(--primary))" }} />
        <span style={{ fontSize: 11, fontWeight: 700, letterSpacing: "0.08em", color: "hsl(var(--foreground))", textTransform: "uppercase" }}>
          {data.label}
        </span>
      </div>
      {/* Columns */}
      <div style={{ padding: "6px 0" }}>
        {data.columns.slice(0, 12).map((col: string) => {
          const isKey = col.toLowerCase().endsWith("_id") || col.toLowerCase() === "id";
          return (
            <div key={col} style={{
              display: "flex", alignItems: "center", justifyContent: "space-between",
              padding: "3px 10px", gap: 8, borderBottom: "1px solid hsl(222 14% 12%)",
            }}>
              <span style={{
                fontSize: 10, fontFamily: "monospace",
                color: isKey ? "hsl(var(--primary))" : "hsl(var(--muted-foreground))",
                fontWeight: isKey ? 700 : 400,
              }}>{col}</span>
              {isKey && (
                <Key style={{ width: 9, height: 9, color: "hsl(var(--primary))", opacity: 0.8 }} />
              )}
            </div>
          );
        })}
        {data.columns.length > 12 && (
          <div style={{ padding: "4px 10px", fontSize: 9, color: "hsl(var(--muted-foreground))", textAlign: "center" }}>
            +{data.columns.length - 12} more columns
          </div>
        )}
      </div>
    </div>
    <Handle type="source" position={Position.Right}
      style={{ width: 10, height: 10, background: "hsl(var(--primary))", border: "2px solid hsl(var(--background))" }} />
  </div>
);

const nodeTypes = { table: TableNode };
const proOptions = { hideAttribution: true };

export default function LineagePage() {
  const { data: session, isPending } = authClient.useSession();
  const [connections, setConnections] = useState<any[]>([]);
  const [selectedConn, setSelectedConn] = useState("");
  const [nodes, setNodes, onNodesChange] = useNodesState<Node>([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState<Edge>([]);
  const [loading, setLoading] = useState(false);
  const [stats, setStats] = useState<{ tables: number; relations: number } | null>(null);

  useEffect(() => {
    if (!isPending) {
      const uid = session?.user?.id || "guest";
      getUserConnections(uid).then((res) => {
        if (res.success && res.data && res.data.length > 0) {
          setConnections(res.data);
          visualizeLineage(res.data[0].id);
        }
      });
    }
  }, [session, isPending]);

  const visualizeLineage = async (connId: string) => {
    if (!connId) return;
    setSelectedConn(connId);
    setLoading(true);
    setStats(null);
    try {
      const uid = session?.user?.id || "guest";
      const uri = await getConnectionStringById(connId, uid);
      if (!uri) throw new Error("No connection string found");

      const res = await getDatabaseRelations(uri);
      if (res.success && res.data) {
        const data = res.data as any;
        const tableGroups: Record<string, string[]> = data.schema.reduce((acc: any, curr: any) => {
          const t = curr.table_name || curr.TABLE_NAME;
          const c = curr.column_name || curr.COLUMN_NAME;
          if (!acc[t]) acc[t] = [];
          acc[t].push(c);
          return acc;
        }, {});

        const relations = data.relations || [];
        setStats({ tables: Object.keys(tableGroups).length, relations: relations.length });

        const initNodes: Node[] = Object.entries(tableGroups).map(([name, columns]) => ({
          id: name, type: "table", position: { x: 0, y: 0 },
          data: { label: name, columns },
        }));

        const initEdges: Edge[] = relations.map((rel: any, i: number) => ({
          id: `e-${i}`,
          source: rel.source_table,
          target: rel.target_table,
          animated: true,
          type: ConnectionLineType.SmoothStep,
          markerEnd: { type: MarkerType.ArrowClosed, width: 16, height: 16, color: "hsl(var(--primary))" },
          style: { stroke: "hsl(var(--primary))", strokeWidth: 1.5, opacity: 0.7 },
          label: rel.fk_column || undefined,
          labelStyle: { fontSize: 9, fill: "hsl(var(--muted-foreground))", fontFamily: "monospace" },
          labelBgStyle: { fill: "hsl(222 16% 9%)", fillOpacity: 0.9 },
        }));

        const { nodes: lNodes, edges: lEdges } = getLayoutedElements(initNodes, initEdges);
        setNodes(lNodes as Node[]);
        setEdges(lEdges as Edge[]);
      }
    } catch (err) {
      console.error("Lineage Error:", err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <DashboardLayout>
      <style>{`
        .react-flow__controls { background: hsl(222 16% 9%) !important; border: 1px solid hsl(222 14% 16%) !important; border-radius: 12px !important; }
        .react-flow__controls-button { background: transparent !important; border: none !important; color: hsl(var(--muted-foreground)) !important; }
        .react-flow__controls-button:hover { background: hsl(222 14% 14%) !important; color: hsl(var(--foreground)) !important; }
        .react-flow__controls-button svg { fill: currentColor !important; }
        .react-flow__edge-label { font-family: monospace; }
      `}</style>

      <div className="h-[calc(100vh-8rem)] flex flex-col animate-fade-in">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
              <GitBranch className="w-6 h-6 text-purple-400" />
              Data Lineage
            </h1>
            <p className="text-sm text-muted-foreground mt-0.5">
              Visualize foreign key relationships across your schema.
            </p>
          </div>

          <div className="flex items-center gap-3">
            {stats && (
              <div className="flex items-center gap-3 text-[10px] font-bold uppercase tracking-widest">
                <span className="badge-info">{stats.tables} Tables</span>
                <span className="badge-info">{stats.relations} Relations</span>
              </div>
            )}
            {connections.length > 0 && (
              <select
                className="h-9 w-56 rounded-xl border border-border bg-card px-3 text-sm focus:ring-2 focus:ring-primary/50 outline-none transition-all"
                onChange={(e) => visualizeLineage(e.target.value)}
                value={selectedConn}
              >
                {connections.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            )}
          </div>
        </div>

        {/* Graph */}
        <div className="flex-1 border border-border rounded-2xl bg-card/30 relative overflow-hidden">
          {loading && (
            <div className="absolute inset-0 z-50 flex flex-col items-center justify-center bg-background/70 backdrop-blur-sm">
              <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center mb-3 animate-pulse-glow">
                <Loader2 className="w-6 h-6 animate-spin text-primary" />
              </div>
              <p className="text-xs font-semibold text-muted-foreground">Building lineage graph…</p>
            </div>
          )}

          {!selectedConn && !loading && (
            <div className="absolute inset-0 flex flex-col items-center justify-center text-muted-foreground opacity-40">
              <Network className="w-12 h-12 mb-3" />
              <p className="text-sm font-medium">Select a connection to view lineage</p>
            </div>
          )}

          <ReactFlow
            nodes={nodes} edges={edges}
            nodeTypes={nodeTypes}
            onNodesChange={onNodesChange}
            onEdgesChange={onEdgesChange}
            proOptions={proOptions}
            fitView
            fitViewOptions={{ padding: 0.15 }}
          >
            <Background variant={BackgroundVariant.Dots} gap={20} size={1} color="hsl(var(--border))" />
            <Controls showInteractive={false} />
          </ReactFlow>
        </div>
      </div>
    </DashboardLayout>
  );
}