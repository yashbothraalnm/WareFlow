import { createPortal } from "react-dom";

function BillContent({ order }) {
  const billDate = order.fulfilledAt ? new Date(order.fulfilledAt) : new Date();

  return (
    <div className="rounded-xl border border-brand-100 bg-cream-50 p-6 font-sans print:rounded-none print:border-0 print:p-8">
      <div className="flex items-start justify-between border-b-2 border-dashed border-brand-200 pb-4">
        <div>
          <div className="font-display text-xl font-bold text-brand-700">{order.warehouse?.name}</div>
          {order.warehouse?.location && (
            <div className="text-xs text-ink-400">{order.warehouse.location}</div>
          )}
        </div>
        <div className="text-right">
          <div className="font-display text-lg font-semibold text-ink-900">
            Bill No. {order.invoiceNumber ?? "—"}
          </div>
          <div className="text-xs text-ink-400">
            {billDate.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })}
          </div>
        </div>
      </div>

      <div className="mt-4 flex justify-between text-sm">
        <div>
          <div className="text-xs uppercase tracking-wide text-ink-400">Customer</div>
          <div className="font-medium text-ink-900">{order.customer?.name}</div>
          {order.customer?.phone && <div className="text-xs text-ink-400">{order.customer.phone}</div>}
        </div>
        <div className="text-right">
          <div className="text-xs uppercase tracking-wide text-ink-400">Order Ref.</div>
          <div className="font-mono text-xs text-ink-600">{order.orderNumber}</div>
        </div>
      </div>

      <table className="mt-5 w-full text-sm">
        <thead>
          <tr className="border-b border-brand-200 text-left text-xs uppercase tracking-wide text-ink-400">
            <th className="pb-2">Color</th>
            <th className="pb-2 text-right">Pieces</th>
            <th className="pb-2 text-right">Meters</th>
            <th className="pb-2 text-right">Rate/m</th>
            <th className="pb-2 text-right">Amount</th>
          </tr>
        </thead>
        <tbody>
          {order.items?.map((item) => {
            const meters = item.allocations?.reduce((s, a) => s + Number(a.metersAllocated), 0) ?? 0;
            const pieces = item.allocations?.length ?? 0;
            return (
              <tr key={item.id} className="border-b border-dashed border-brand-100">
                <td className="py-2 font-medium text-ink-800">{item.color?.name}</td>
                <td className="py-2 text-right">{pieces}</td>
                <td className="py-2 text-right">{meters}m</td>
                <td className="py-2 text-right">₹{Number(item.sellingPricePerMeter).toFixed(2)}</td>
                <td className="py-2 text-right font-medium">₹{Number(item.lineTotal).toFixed(2)}</td>
              </tr>
            );
          })}
        </tbody>
      </table>

      <div className="mt-4 flex justify-end border-t-2 border-dashed border-brand-200 pt-3">
        <div className="w-56">
          <div className="flex justify-between text-sm font-semibold text-ink-900">
            <span>Grand Total</span>
            <span>₹{Number(order.totalAmount).toFixed(2)}</span>
          </div>
        </div>
      </div>
    </div>
  );
}

export function Bill({ order }) {
  if (!order) return null;

  return (
    <>
      {}
      <div>
        <BillContent order={order} />
        <div className="mt-6 flex justify-end print:hidden">
          <button
            onClick={() => window.print()}
            className="rounded-lg bg-brand-500 px-4 py-2 text-sm font-medium text-cream-50 transition-colors hover:bg-brand-600"
          >
            Print Bill
          </button>
        </div>
      </div>

      {}
      {createPortal(
        <div id="printable-bill" className="hidden print:block">
          <BillContent order={order} />
        </div>,
        document.body
      )}
    </>
  );
}