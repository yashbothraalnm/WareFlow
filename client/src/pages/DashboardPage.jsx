import { useQuery } from "@tanstack/react-query";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Cell } from "recharts";
import { getDashboardStats, getColorBreakdown } from "../api/resources";
import { StatCard } from "../components/StatCard";

export function DashboardPage() {
  const { data: stats, isLoading: statsLoading } = useQuery({
    queryKey: ["dashboard-stats"],
    queryFn: getDashboardStats,
  });

  const { data: colorBreakdown, isLoading: colorLoading } = useQuery({
    queryKey: ["color-breakdown"],
    queryFn: () => getColorBreakdown(),
  });

  return (
    <div>
      <h1 className="font-display text-2xl font-semibold text-ink-900">Dashboard</h1>
      <p className="mt-1 text-sm text-ink-400">A snapshot across all your shops.</p>

      <div className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="Today's Orders" value={statsLoading ? "…" : stats?.todaysOrders ?? 0} accent="brand" />
        <StatCard label="Pending Orders" value={statsLoading ? "…" : stats?.pendingOrders ?? 0} accent="amber" />
        <StatCard
          label="Revenue Today"
          value={statsLoading ? "…" : stats?.revenueToday ?? 0}
          isCurrency
          accent="emerald"
        />
        <StatCard
          label="Inventory Value"
          value={statsLoading ? "…" : stats?.inventoryValue ?? 0}
          isCurrency
          accent="brand"
        />
      </div>

      <div className="mt-4 grid grid-cols-2 gap-4">
        <StatCard
          label="Total Meters In Stock"
          value={statsLoading ? "…" : stats?.totalMetersInStock ?? 0}
          accent="rose"
        />
        <StatCard
          label="Total Pieces (Takka) In Stock"
          value={statsLoading ? "…" : stats?.totalPiecesInStock ?? 0}
          accent="amber"
        />
      </div>

      {!colorLoading && colorBreakdown && colorBreakdown.length > 0 && (
        <div className="mt-8">
          <h2 className="mb-2 font-display text-sm font-semibold text-ink-900">Colors in Stock</h2>
          <div className="no-scrollbar flex gap-3 overflow-x-auto pb-2">
            {colorBreakdown.map((c) => (
              <div
                key={c.colorId}
                className="flex min-w-[132px] flex-shrink-0 flex-col items-center gap-2 rounded-xl border border-brand-100 bg-cream-50 px-4 py-3 shadow-soft transition-all duration-200 hover:-translate-y-1 hover:shadow-lifted"
              >
                <span
                  className="h-8 w-8 rounded-full border-2 border-cream-50 shadow-soft ring-1 ring-brand-100"
                  style={{ backgroundColor: c.hexCode || "#ccc" }}
                />
                <div className="text-center">
                  <div className="text-xs font-semibold text-ink-800">{c.name}</div>
                  <div className="text-[11px] text-ink-400">{c.meters}m · {c.pieces} pcs</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="mt-8 rounded-2xl border border-brand-100 bg-cream-50 p-5 shadow-soft">
        <h2 className="font-display text-sm font-semibold text-ink-900">Stock by Color</h2>
        <p className="mt-0.5 text-xs text-ink-400">Total meters remaining, across all shops.</p>

        <div className="mt-4 h-72">
          {colorLoading ? (
            <div className="flex h-full items-center justify-center text-sm text-ink-400">Loading…</div>
          ) : !colorBreakdown || colorBreakdown.length === 0 ? (
            <div className="flex h-full items-center justify-center text-sm text-ink-400">
              No stock recorded yet — head to Stock → Stock In to add your first takka.
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={colorBreakdown} layout="vertical" margin={{ left: 10 }}>
                <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#EDDDC0" />
                <XAxis type="number" tick={{ fontSize: 12, fill: "#8B8477" }} unit="m" />
                <YAxis dataKey="name" type="category" width={80} tick={{ fontSize: 12, fill: "#5C554A" }} />
                <Tooltip
                  formatter={(value) => [`${value}m`, "In stock"]}
                  contentStyle={{ borderRadius: 8, border: "1px solid #F4DCD2", fontSize: 12 }}
                />
                <Bar dataKey="meters" radius={[0, 6, 6, 0]}>
                  {colorBreakdown.map((entry, idx) => (
                    <Cell key={idx} fill={entry.hexCode || "#A34E2E"} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>
    </div>
  );
}
