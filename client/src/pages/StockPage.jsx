import { Fragment, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  getStockLevels,
  getAvailablePieces,
  getWarehouses,
  getColors,
  stockIn,
  transferStock,
} from "../api/resources";

function ColorSwatch({ hexCode }) {
  return (
    <span
      className="mr-2 inline-block h-3 w-3 rounded-full border border-brand-200 align-middle"
      style={{ backgroundColor: hexCode || "#ccc" }}
    />
  );
}

function StockLevelsTab() {
  const [expandedKey, setExpandedKey] = useState(null);

  const { data: levels, isLoading } = useQuery({
    queryKey: ["stock-levels"],
    queryFn: () => getStockLevels(),
  });

  const [detailWarehouseId, detailColorId] = expandedKey ? expandedKey.split(":") : [null, null];

  const { data: detail, isLoading: detailLoading } = useQuery({
    queryKey: ["available-pieces", expandedKey],
    queryFn: () => getAvailablePieces(detailWarehouseId, detailColorId),
    enabled: !!expandedKey,
  });

  return (
    <div className="mt-4 overflow-hidden rounded-xl border border-brand-100 bg-cream-50 shadow-soft">
      <table className="w-full text-left text-sm">
        <thead className="bg-brand-50/60 text-xs uppercase tracking-wide text-ink-400">
          <tr>
            <th className="px-4 py-3">Shop</th>
            <th className="px-4 py-3">Color</th>
            <th className="px-4 py-3"># Pieces</th>
            <th className="px-4 py-3">Total Meters</th>
            <th className="px-4 py-3"></th>
          </tr>
        </thead>
        <tbody className="divide-y divide-brand-50">
          {isLoading ? (
            <tr><td colSpan={5} className="px-4 py-6 text-center text-ink-400">Loading…</td></tr>
          ) : levels?.length === 0 ? (
            <tr><td colSpan={5} className="px-4 py-6 text-center text-ink-400">No stock recorded yet.</td></tr>
          ) : (
            levels?.map((l) => {
              const key = `${l.warehouseId}:${l.colorId}`;
              const isOpen = expandedKey === key;
              return (
                <Fragment key={key}>
                  <tr className="transition-colors hover:bg-brand-50/40">
                    <td className="px-4 py-3">{l.warehouseName}</td>
                    <td className="px-4 py-3 font-medium text-ink-800">
                      <ColorSwatch hexCode={l.hexCode} />
                      {l.colorName}
                    </td>
                    <td className="px-4 py-3">{l.pieceCount}</td>
                    <td className="px-4 py-3">{l.totalMeters}m</td>
                    <td className="px-4 py-3 text-right">
                      <button
                        onClick={() => setExpandedKey(isOpen ? null : key)}
                        className="text-xs font-medium text-brand-600 hover:underline"
                      >
                        {isOpen ? "Hide pieces" : "View pieces"}
                      </button>
                    </td>
                  </tr>
                  {isOpen && (
                    <tr>
                      <td colSpan={5} className="bg-brand-50/30 px-4 py-3 animate-fadeIn">
                        {detailLoading ? (
                          <div className="text-xs text-ink-400">Loading pieces…</div>
                        ) : (
                          <table className="w-full text-xs">
                            <thead className="text-ink-400">
                              <tr>
                                <th className="py-1 text-left">Received Date</th>
                                <th className="py-1 text-left">Source</th>
                                <th className="py-1 text-left">Meters</th>
                                <th className="py-1 text-left">Cost / meter</th>
                              </tr>
                            </thead>
                            <tbody>
                              {detail?.map((t) => (
                                <tr key={t.id} className="border-t border-brand-100">
                                  <td className="py-1.5">{new Date(t.receivedDate).toLocaleDateString("en-IN")}</td>
                                  <td className="py-1.5">{t.source}</td>
                                  <td className="py-1.5 font-medium">{t.meters}m</td>
                                  <td className="py-1.5">₹{Number(t.pricePerMeter).toFixed(2)}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        )}
                      </td>
                    </tr>
                  )}
                </Fragment>
              );
            })
          )}
        </tbody>
      </table>
    </div>
  );
}

function StockInTab() {
  const queryClient = useQueryClient();
  const { data: warehouses } = useQuery({ queryKey: ["warehouses"], queryFn: getWarehouses });
  const { data: colors } = useQuery({ queryKey: ["colors"], queryFn: getColors });
  const [rolls, setRolls] = useState([""]);
  const [feedback, setFeedback] = useState(null);

  const mutation = useMutation({
    mutationFn: stockIn,
    onSuccess: (data) => {
      setFeedback({ type: "ok", text: `Recorded ${data.count} piece(s) into stock.` });
      setRolls([""]);
      queryClient.invalidateQueries({ queryKey: ["stock-levels"] });
      queryClient.invalidateQueries({ queryKey: ["color-breakdown"] });
    },
    onError: (e) => setFeedback({ type: "err", text: e?.response?.data?.message || "Failed to record stock" }),
  });

  function handleSubmit(e) {
    e.preventDefault();
    setFeedback(null);
    const form = new FormData(e.currentTarget);
    const takkaMeters = rolls.map((r) => Number(r)).filter((n) => n > 0);

    if (takkaMeters.length === 0) {
      setFeedback({ type: "err", text: "Enter the meter length of at least one piece." });
      return;
    }

    mutation.mutate({
      colorId: String(form.get("colorId")),
      warehouseId: String(form.get("warehouseId")),
      source: String(form.get("source")),
      receivedDate: String(form.get("receivedDate")),
      pricePerMeter: Number(form.get("pricePerMeter")),
      takkaMeters,
    });
  }

  const inputClass =
    "rounded-lg border border-brand-200 bg-cream-50 px-3 py-2 text-sm focus:border-brand-400 focus:outline-none focus:ring-2 focus:ring-brand-100";

  return (
    <form onSubmit={handleSubmit} className="mt-4 max-w-xl space-y-3 rounded-xl border border-brand-100 bg-cream-50 p-4 shadow-soft">
      {feedback && (
        <div className={`rounded-lg px-3 py-2 text-sm ${feedback.type === "ok" ? "bg-emerald-50 text-emerald-700" : "bg-rose-50 text-rose-700"}`}>
          {feedback.text}
        </div>
      )}

      <div className="grid grid-cols-2 gap-3">
        <select name="colorId" required className={inputClass}>
          <option value="">Select color…</option>
          {colors?.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <select name="warehouseId" required className={inputClass}>
          <option value="">Select shop…</option>
          {warehouses?.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
        </select>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <input name="source" placeholder="Received from (party / supplier)" required className={inputClass} />
        <input name="receivedDate" type="date" required className={inputClass} defaultValue={new Date().toISOString().slice(0, 10)} />
      </div>

      <input name="pricePerMeter" type="number" step="0.01" min="0" placeholder="Price per meter given by this party (₹)" required className={`w-full ${inputClass}`} />

      <div>
        <label className="mb-1 block text-xs font-medium text-ink-600">
          Pieces received — enter the length (in meters) of each one
        </label>
        <div className="space-y-2">
          {rolls.map((val, idx) => (
            <div key={idx} className="flex gap-2">
              <input
                type="number"
                step="0.1"
                min="0"
                placeholder={`Piece #${idx + 1} — meters`}
                value={val}
                onChange={(e) => {
                  const next = [...rolls];
                  next[idx] = e.target.value;
                  setRolls(next);
                }}
                className={`flex-1 ${inputClass}`}
              />
              {rolls.length > 1 && (
                <button
                  type="button"
                  onClick={() => setRolls(rolls.filter((_, i) => i !== idx))}
                  className="px-2 text-ink-400 hover:text-rose-600"
                >
                  ✕
                </button>
              )}
            </div>
          ))}
        </div>
        <button
          type="button"
          onClick={() => setRolls([...rolls, ""])}
          className="mt-2 text-xs font-medium text-brand-600 hover:underline"
        >
          + Add another piece
        </button>
      </div>

      <button
        disabled={mutation.isPending}
        className="rounded-lg bg-brand-500 px-4 py-2 text-sm font-medium text-cream-50 shadow-soft transition-all hover:bg-brand-600 hover:shadow-lifted disabled:opacity-60"
      >
        {mutation.isPending ? "Recording…" : "Record stock in"}
      </button>
    </form>
  );
}

function TransferTab() {
  const queryClient = useQueryClient();
  const { data: warehouses } = useQuery({ queryKey: ["warehouses"], queryFn: getWarehouses });
  const { data: colors } = useQuery({ queryKey: ["colors"], queryFn: getColors });
  const [fromWarehouseId, setFromWarehouseId] = useState("");
  const [colorId, setColorId] = useState("");
  const [toWarehouseId, setToWarehouseId] = useState("");
  const [selectedIds, setSelectedIds] = useState([]);
  const [feedback, setFeedback] = useState(null);

  const { data: pieces, isLoading: piecesLoading } = useQuery({
    queryKey: ["available-pieces", fromWarehouseId, colorId],
    queryFn: () => getAvailablePieces(fromWarehouseId, colorId),
    enabled: !!fromWarehouseId && !!colorId,
  });

  const mutation = useMutation({
    mutationFn: transferStock,
    onSuccess: (data) => {
      setFeedback({ type: "ok", text: `Transferred ${data.count} piece(s).` });
      setSelectedIds([]);
      queryClient.invalidateQueries({ queryKey: ["stock-levels"] });
      queryClient.invalidateQueries({ queryKey: ["available-pieces"] });
      queryClient.invalidateQueries({ queryKey: ["color-breakdown"] });
    },
    onError: (e) => setFeedback({ type: "err", text: e?.response?.data?.message || "Transfer failed" }),
  });

  function toggle(id) {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  }

  function handleSubmit(e) {
    e.preventDefault();
    setFeedback(null);
    if (selectedIds.length === 0) {
      setFeedback({ type: "err", text: "Select at least one piece to transfer." });
      return;
    }
    mutation.mutate({ takkaIds: selectedIds, toWarehouseId });
  }

  const inputClass =
    "rounded-lg border border-brand-200 bg-cream-50 px-3 py-2 text-sm focus:border-brand-400 focus:outline-none focus:ring-2 focus:ring-brand-100";

  return (
    <form onSubmit={handleSubmit} className="mt-4 max-w-2xl space-y-3 rounded-xl border border-brand-100 bg-cream-50 p-4 shadow-soft">
      {feedback && (
        <div className={`rounded-lg px-3 py-2 text-sm ${feedback.type === "ok" ? "bg-emerald-50 text-emerald-700" : "bg-rose-50 text-rose-700"}`}>
          {feedback.text}
        </div>
      )}

      <div className="grid grid-cols-3 gap-3">
        <select value={colorId} onChange={(e) => { setColorId(e.target.value); setSelectedIds([]); }} required className={inputClass}>
          <option value="">Color…</option>
          {colors?.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <select value={fromWarehouseId} onChange={(e) => { setFromWarehouseId(e.target.value); setSelectedIds([]); }} required className={inputClass}>
          <option value="">From shop…</option>
          {warehouses?.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
        </select>
        <select value={toWarehouseId} onChange={(e) => setToWarehouseId(e.target.value)} required className={inputClass}>
          <option value="">To shop…</option>
          {warehouses?.filter((w) => w.id !== fromWarehouseId).map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
        </select>
      </div>

      {fromWarehouseId && colorId && (
        <div>
          <label className="mb-1 block text-xs font-medium text-ink-600">
            Select which pieces to move ({selectedIds.length} selected)
          </label>
          <div className="max-h-56 overflow-y-auto rounded-lg border border-brand-100">
            {piecesLoading ? (
              <div className="p-3 text-xs text-ink-400">Loading pieces…</div>
            ) : pieces && pieces.length === 0 ? (
              <div className="p-3 text-xs text-ink-400">No pieces of this color available here.</div>
            ) : (
              pieces?.map((p) => (
                <label
                  key={p.id}
                  className="flex cursor-pointer items-center gap-3 border-b border-brand-50 px-3 py-2 text-xs last:border-0 hover:bg-brand-50/50"
                >
                  <input
                    type="checkbox"
                    checked={selectedIds.includes(p.id)}
                    onChange={() => toggle(p.id)}
                    className="h-4 w-4 rounded border-brand-300 text-brand-500 focus:ring-brand-300"
                  />
                  <span className="font-medium text-ink-800">{p.meters}m</span>
                  <span className="text-ink-400">received {new Date(p.receivedDate).toLocaleDateString("en-IN")} from {p.source}</span>
                </label>
              ))
            )}
          </div>
        </div>
      )}

      <button
        disabled={mutation.isPending}
        className="rounded-lg bg-brand-500 px-4 py-2 text-sm font-medium text-cream-50 shadow-soft transition-all hover:bg-brand-600 hover:shadow-lifted disabled:opacity-60"
      >
        {mutation.isPending ? "Transferring…" : "Transfer selected pieces"}
      </button>
    </form>
  );
}

export function StockPage() {
  const [tab, setTab] = useState("levels");

  return (
    <div>
      <h1 className="font-display text-2xl font-semibold text-ink-900">Stock (Takka)</h1>
      <p className="mt-1 text-sm text-ink-400">
        Every piece is tracked individually — where it came from, when it arrived, and at what
        cost.
      </p>

      <div className="mt-5 flex gap-1 border-b border-brand-100">
        {[
          ["levels", "Stock Levels"],
          ["stock-in", "Stock In"],
          ["transfer", "Transfer"],
        ].map(([key, label]) => (
          <button
            key={key}
            onClick={() => setTab(key)}
            className={`relative px-3 py-2 text-sm font-medium transition-colors ${
              tab === key ? "text-brand-700" : "text-ink-400 hover:text-ink-700"
            }`}
          >
            {label}
            {tab === key && (
              <span className="absolute bottom-0 left-0 right-0 h-0.5 rounded-full bg-brand-500" />
            )}
          </button>
        ))}
      </div>

      {tab === "levels" && <StockLevelsTab />}
      {tab === "stock-in" && <StockInTab />}
      {tab === "transfer" && <TransferTab />}
    </div>
  );
}
