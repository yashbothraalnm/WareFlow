import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  getOrders,
  getDispatchQueue,
  getOrderDetail,
  getWarehouses,
  getColors,
  getAvailablePieces,
  createOrder,
  fulfillOrder,
  cancelOrder,
} from "../api/resources";
import { useAuth } from "../contexts/AuthContext";
import { Modal } from "../components/Modal";
import { Bill } from "../components/Bill";
import { CustomerCombobox } from "../components/CustomerCombobox";

const STATUS_STYLES = {
  PENDING: "bg-amber-50 text-amber-700",
  FULFILLED: "bg-emerald-50 text-emerald-700",
  CANCELLED: "bg-ink-50 text-ink-400",
};

const PRIORITY_STYLES = {
  URGENT: "bg-rose-100 text-rose-700",
  HIGH: "bg-amber-100 text-amber-700",
  NORMAL: "bg-brand-50 text-brand-700",
  LOW: "bg-cream-200 text-ink-400",
};

function ColorSwatch({ hexCode }) {
  return (
    <span
      className="mr-1.5 inline-block h-2.5 w-2.5 rounded-full border border-brand-200 align-middle"
      style={{ backgroundColor: hexCode || "#ccc" }}
    />
  );
}

function NewOrderForm({ onCreated }) {
  const { data: warehouses } = useQuery({ queryKey: ["warehouses"], queryFn: getWarehouses });
  const { data: colors } = useQuery({ queryKey: ["colors"], queryFn: getColors });
  const [customer, setCustomer] = useState(null);
  const [warehouseId, setWarehouseId] = useState("");
  const [priority, setPriority] = useState("NORMAL");
  const [rows, setRows] = useState({}); // { colorId: { pieces, price } }
  const [error, setError] = useState(null);

  const createMutation = useMutation({
    mutationFn: createOrder,
    onSuccess: () => {
      setRows({});
      setCustomer(null);
      onCreated();
    },
    onError: (e) => setError(e?.response?.data?.message || "Could not create order"),
  });

  function updateRow(colorId, field, value) {
    setRows((prev) => ({ ...prev, [colorId]: { ...prev[colorId], [field]: value } }));
  }

  function handleSubmit(e) {
    e.preventDefault();
    setError(null);

    if (!customer) {
      setError("Choose or add a customer first.");
      return;
    }

    const items = Object.entries(rows)
      .filter(([, v]) => Number(v?.pieces) > 0)
      .map(([colorId, v]) => ({
        colorId,
        pieces: Number(v.pieces),
        pricePerMeter: Number(v.price) || 0,
      }));

    if (items.length === 0) {
      setError("Enter pieces for at least one color.");
      return;
    }
    if (items.some((i) => i.pricePerMeter <= 0)) {
      setError("Enter a selling price per meter for every color you're including.");
      return;
    }

    createMutation.mutate({
      customerId: customer.id,
      warehouseId,
      priority,
      items,
    });
  }

  const inputClass =
    "rounded-lg border border-brand-200 bg-cream-50 px-3 py-2 text-sm focus:border-brand-400 focus:outline-none focus:ring-2 focus:ring-brand-100";

  return (
    <form onSubmit={handleSubmit} className="mt-4 space-y-4 rounded-xl border border-brand-100 bg-cream-50 p-4 shadow-soft animate-fadeIn">
      {error && <div className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">{error}</div>}

      <div className="grid grid-cols-3 gap-3">
        <div>
          <label className="mb-1 block text-xs font-medium text-ink-600">Customer</label>
          <CustomerCombobox value={customer} onChange={setCustomer} />
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium text-ink-600">Shop</label>
          <select value={warehouseId} onChange={(e) => setWarehouseId(e.target.value)} required className={`w-full ${inputClass}`}>
            <option value="">Select shop…</option>
            {warehouses?.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
          </select>
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium text-ink-600">Priority</label>
          <select value={priority} onChange={(e) => setPriority(e.target.value)} className={`w-full ${inputClass}`}>
            <option value="LOW">Low</option>
            <option value="NORMAL">Normal</option>
            <option value="HIGH">High</option>
            <option value="URGENT">Urgent</option>
          </select>
        </div>
      </div>

      <div>
        <label className="mb-2 block text-xs font-medium text-ink-600">
          Pieces & selling price per color — e.g. "10 pieces of Red at ₹90/m"
        </label>
        <div className="overflow-hidden rounded-lg border border-brand-100">
          <table className="w-full text-sm">
            <thead className="bg-brand-50/60 text-xs uppercase tracking-wide text-ink-400">
              <tr>
                <th className="px-3 py-2 text-left">Color</th>
                <th className="px-3 py-2 text-left">Pieces</th>
                <th className="px-3 py-2 text-left">Price / meter (₹)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-brand-50">
              {colors?.map((c) => (
                <tr key={c.id}>
                  <td className="px-3 py-2">
                    <ColorSwatch hexCode={c.hexCode} />
                    {c.name}
                  </td>
                  <td className="px-3 py-2">
                    <input
                      type="number"
                      min="0"
                      value={rows[c.id]?.pieces || ""}
                      onChange={(e) => updateRow(c.id, "pieces", e.target.value)}
                      className="w-20 rounded-md border border-brand-200 px-2 py-1 text-sm focus:border-brand-400 focus:outline-none"
                      placeholder="0"
                    />
                  </td>
                  <td className="px-3 py-2">
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={rows[c.id]?.price || ""}
                      onChange={(e) => updateRow(c.id, "price", e.target.value)}
                      className="w-24 rounded-md border border-brand-200 px-2 py-1 text-sm focus:border-brand-400 focus:outline-none"
                      placeholder="₹/m"
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <button
        disabled={createMutation.isPending}
        className="rounded-lg bg-brand-500 px-4 py-2 text-sm font-medium text-cream-50 shadow-soft transition-all hover:bg-brand-600 hover:shadow-lifted disabled:opacity-60"
      >
        {createMutation.isPending ? "Creating…" : "Create order"}
      </button>
    </form>
  );
}

function FulfillModal({ order, open, onClose, onFulfilled }) {
  // selections: { [orderItemId]: Set-like array of takkaIds }
  const [selections, setSelections] = useState({});

  const pieceQueries = useQuery({
    queryKey: ["fulfill-pieces", order?.id],
    queryFn: async () => {
      const results = {};
      for (const item of order.items) {
        results[item.id] = await getAvailablePieces(order.warehouseId, item.colorId);
      }
      return results;
    },
    enabled: !!order,
  });

  const mutation = useMutation({
    mutationFn: () =>
      fulfillOrder(
        order.id,
        order.items.map((item) => ({
          orderItemId: item.id,
          takkaIds: selections[item.id] || [],
        }))
      ),
    onSuccess: (updatedOrder) => {
      setSelections({});
      onFulfilled(updatedOrder);
    },
  });

  function toggle(itemId, takkaId) {
    setSelections((prev) => {
      const current = prev[itemId] || [];
      const next = current.includes(takkaId) ? current.filter((x) => x !== takkaId) : [...current, takkaId];
      return { ...prev, [itemId]: next };
    });
  }

  if (!order) return null;

  const allSatisfied = order.items.every(
    (item) => (selections[item.id]?.length || 0) >= item.piecesRequested
  );

  return (
    <Modal open={open} onClose={onClose} title={`Fulfill ${order.orderNumber}`} maxWidth="max-w-3xl">
      {mutation.isError && (
        <div className="mb-4 rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">
          {mutation.error?.response?.data?.message || "Could not fulfill order"}
        </div>
      )}

      <div className="space-y-5">
        {order.items.map((item) => {
          const pieces = pieceQueries.data?.[item.id] || [];
          const selected = selections[item.id] || [];
          const enough = selected.length >= item.piecesRequested;

          return (
            <div key={item.id} className="rounded-lg border border-brand-100 p-3">
              <div className="mb-2 flex items-center justify-between">
                <div className="flex items-center gap-2 text-sm font-semibold text-ink-800">
                  <ColorSwatch hexCode={item.color.hexCode} />
                  {item.color.name}
                </div>
                <span className={`text-xs font-medium ${enough ? "text-emerald-600" : "text-rose-600"}`}>
                  Selected {selected.length} / {item.piecesRequested} requested
                </span>
              </div>

              {pieceQueries.isLoading ? (
                <div className="text-xs text-ink-400">Loading available pieces…</div>
              ) : pieces.length === 0 ? (
                <div className="text-xs text-rose-600">No pieces of this color available in this shop.</div>
              ) : (
                <div className="max-h-40 overflow-y-auto rounded-md border border-brand-50">
                  {pieces.map((p) => (
                    <label
                      key={p.id}
                      className="flex cursor-pointer items-center gap-3 border-b border-brand-50 px-2.5 py-1.5 text-xs last:border-0 hover:bg-brand-50/50"
                    >
                      <input
                        type="checkbox"
                        checked={selected.includes(p.id)}
                        onChange={() => toggle(item.id, p.id)}
                        className="h-3.5 w-3.5 rounded border-brand-300 text-brand-500 focus:ring-brand-300"
                      />
                      <span className="font-medium text-ink-800">{p.meters}m</span>
                      <span className="text-ink-400">
                        from {p.source}, {new Date(p.receivedDate).toLocaleDateString("en-IN")}
                      </span>
                    </label>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>

      <div className="mt-5 flex justify-end gap-2">
        <button onClick={onClose} className="rounded-lg border border-brand-200 px-4 py-2 text-sm font-medium text-ink-600 hover:bg-brand-50">
          Cancel
        </button>
        <button
          onClick={() => mutation.mutate()}
          disabled={!allSatisfied || mutation.isPending}
          className="rounded-lg bg-brand-500 px-4 py-2 text-sm font-medium text-cream-50 shadow-soft transition-all hover:bg-brand-600 disabled:cursor-not-allowed disabled:opacity-40"
        >
          {mutation.isPending ? "Fulfilling…" : "Confirm Fulfillment"}
        </button>
      </div>
    </Modal>
  );
}

function BillModal({ orderId, onClose }) {
  const { data: order, isLoading } = useQuery({
    queryKey: ["order-detail", orderId],
    queryFn: () => getOrderDetail(orderId),
    enabled: !!orderId,
  });

  return (
    <Modal open={!!orderId} onClose={onClose} title="Bill" maxWidth="max-w-xl">
      {isLoading ? (
        <div className="py-8 text-center text-sm text-ink-400">Loading bill…</div>
      ) : (
        <Bill order={order} />
      )}
    </Modal>
  );
}

export function OrdersPage() {
  const { user } = useAuth();
  const canManage = user?.role === "ADMIN" || user?.role === "MANAGER";
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [fulfillingOrder, setFulfillingOrder] = useState(null);
  const [billOrderId, setBillOrderId] = useState(null);

  const { data: queue, isLoading: queueLoading } = useQuery({
    queryKey: ["dispatch-queue"],
    queryFn: getDispatchQueue,
    refetchInterval: 15000,
  });

  const { data: allOrders, isLoading: ordersLoading } = useQuery({
    queryKey: ["orders"],
    queryFn: () => getOrders({}),
  });

  function invalidateAll() {
    queryClient.invalidateQueries({ queryKey: ["dispatch-queue"] });
    queryClient.invalidateQueries({ queryKey: ["orders"] });
    queryClient.invalidateQueries({ queryKey: ["stock-levels"] });
    queryClient.invalidateQueries({ queryKey: ["color-breakdown"] });
  }

  const cancelMutation = useMutation({ mutationFn: cancelOrder, onSuccess: invalidateAll });

  return (
    <div>
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-2xl font-semibold text-ink-900">Orders</h1>
          <p className="mt-1 text-sm text-ink-400">
            You pick exactly which pieces go to each customer when you fulfill an order.
          </p>
        </div>
        <button
          onClick={() => setShowForm((v) => !v)}
          className="rounded-lg bg-brand-500 px-4 py-2 text-sm font-medium text-cream-50 shadow-soft transition-all hover:bg-brand-600 hover:shadow-lifted"
        >
          {showForm ? "Cancel" : "+ New Order"}
        </button>
      </div>

      {showForm && <NewOrderForm onCreated={() => { setShowForm(false); invalidateAll(); }} />}

      <h2 className="mt-8 font-display text-sm font-semibold text-ink-900">Dispatch Queue (priority order)</h2>
      <div className="mt-2 overflow-hidden rounded-xl border border-brand-100 bg-cream-50 shadow-soft">
        <table className="w-full text-left text-sm">
          <thead className="bg-brand-50/60 text-xs uppercase tracking-wide text-ink-400">
            <tr>
              <th className="px-4 py-3">Order #</th>
              <th className="px-4 py-3">Customer</th>
              <th className="px-4 py-3">Priority</th>
              <th className="px-4 py-3">Colors requested</th>
              {canManage && <th className="px-4 py-3"></th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-brand-50">
            {queueLoading ? (
              <tr><td colSpan={5} className="px-4 py-6 text-center text-ink-400">Loading…</td></tr>
            ) : queue?.length === 0 ? (
              <tr><td colSpan={5} className="px-4 py-6 text-center text-ink-400">Queue is empty.</td></tr>
            ) : (
              queue?.map((o) => (
                <tr key={o.id} className="transition-colors hover:bg-brand-50/40">
                  <td className="px-4 py-3 font-mono text-xs text-ink-600">{o.orderNumber}</td>
                  <td className="px-4 py-3 font-medium text-ink-800">{o.customer?.name}</td>
                  <td className="px-4 py-3">
                    <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${PRIORITY_STYLES[o.priority]}`}>
                      {o.priority}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-ink-600">
                    {o.items.map((i) => (
                      <span key={i.id} className="mr-2 inline-flex items-center">
                        <ColorSwatch hexCode={i.color.hexCode} />
                        {i.color.name} ({i.piecesRequested} pc)
                      </span>
                    ))}
                  </td>
                  {canManage && (
                    <td className="px-4 py-3 text-right">
                      <button
                        onClick={() => setFulfillingOrder(o)}
                        className="mr-3 text-xs font-medium text-brand-600 hover:underline"
                      >
                        Fulfill
                      </button>
                      <button
                        onClick={() => cancelMutation.mutate(o.id)}
                        className="text-xs font-medium text-rose-600 hover:underline"
                      >
                        Cancel
                      </button>
                    </td>
                  )}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <h2 className="mt-8 font-display text-sm font-semibold text-ink-900">All Orders</h2>
      <div className="mt-2 overflow-hidden rounded-xl border border-brand-100 bg-cream-50 shadow-soft">
        <table className="w-full text-left text-sm">
          <thead className="bg-brand-50/60 text-xs uppercase tracking-wide text-ink-400">
            <tr>
              <th className="px-4 py-3">Bill #</th>
              <th className="px-4 py-3">Order #</th>
              <th className="px-4 py-3">Customer</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Total</th>
              <th className="px-4 py-3"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-brand-50">
            {ordersLoading ? (
              <tr><td colSpan={6} className="px-4 py-6 text-center text-ink-400">Loading…</td></tr>
            ) : (
              allOrders?.items.map((o) => (
                <tr key={o.id} className="transition-colors hover:bg-brand-50/40">
                  <td className="px-4 py-3 font-medium text-ink-800">{o.invoiceNumber ?? "—"}</td>
                  <td className="px-4 py-3 font-mono text-xs text-ink-600">{o.orderNumber}</td>
                  <td className="px-4 py-3 font-medium text-ink-800">{o.customer?.name}</td>
                  <td className="px-4 py-3">
                    <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${STATUS_STYLES[o.status]}`}>
                      {o.status}
                    </span>
                  </td>
                  <td className="px-4 py-3">₹{Number(o.totalAmount).toFixed(2)}</td>
                  <td className="px-4 py-3 text-right">
                    {o.status === "FULFILLED" && (
                      <button onClick={() => setBillOrderId(o.id)} className="text-xs font-medium text-brand-600 hover:underline">
                        View Bill
                      </button>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <FulfillModal
        order={fulfillingOrder}
        open={!!fulfillingOrder}
        onClose={() => setFulfillingOrder(null)}
        onFulfilled={(updatedOrder) => {
          setFulfillingOrder(null);
          invalidateAll();
          setBillOrderId(updatedOrder.id);
        }}
      />

      <BillModal orderId={billOrderId} onClose={() => setBillOrderId(null)} />
    </div>
  );
}
