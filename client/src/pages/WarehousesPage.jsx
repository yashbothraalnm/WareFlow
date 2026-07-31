import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { getWarehouses, createWarehouse } from "../api/resources";
import { useAuth } from "../contexts/AuthContext";

export function WarehousesPage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);

  const { data: warehouses, isLoading } = useQuery({ queryKey: ["warehouses"], queryFn: getWarehouses });

  const createMutation = useMutation({
    mutationFn: createWarehouse,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["warehouses"] });
      setShowForm(false);
    },
  });

  function handleCreate(e) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    createMutation.mutate({
      name: String(form.get("name")),
      location: String(form.get("location") || ""),
    });
  }

  return (
    <div>
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-2xl font-semibold text-ink-900">Shops</h1>
          <p className="mt-1 text-sm text-ink-400">Every physical location that holds takka stock.</p>
        </div>
        {user?.role === "ADMIN" && (
          <button
            onClick={() => setShowForm((v) => !v)}
            className="rounded-lg bg-brand-500 px-4 py-2 text-sm font-medium text-cream-50 shadow-soft transition-all hover:bg-brand-600 hover:shadow-lifted"
          >
            {showForm ? "Cancel" : "+ Add Shop"}
          </button>
        )}
      </div>

      {showForm && (
        <form
          onSubmit={handleCreate}
          className="mt-4 grid max-w-lg grid-cols-2 gap-3 rounded-xl border border-brand-100 bg-cream-50 p-4 shadow-soft animate-fadeIn"
        >
          <input
            name="name"
            placeholder="Shop name"
            required
            className="rounded-lg border border-brand-200 bg-cream-50 px-3 py-2 text-sm focus:border-brand-400 focus:outline-none focus:ring-2 focus:ring-brand-100"
          />
          <input
            name="location"
            placeholder="Location"
            className="rounded-lg border border-brand-200 bg-cream-50 px-3 py-2 text-sm focus:border-brand-400 focus:outline-none focus:ring-2 focus:ring-brand-100"
          />
          <button
            disabled={createMutation.isPending}
            className="col-span-2 rounded-lg bg-brand-500 py-2 text-sm font-medium text-cream-50 transition-colors hover:bg-brand-600 disabled:opacity-60"
          >
            {createMutation.isPending ? "Saving…" : "Save shop"}
          </button>
        </form>
      )}

      <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {isLoading ? (
          <div className="text-sm text-ink-400">Loading…</div>
        ) : warehouses && warehouses.length === 0 ? (
          <div className="col-span-full rounded-xl border border-dashed border-brand-200 bg-cream-50 p-8 text-center text-sm text-ink-400">
            No shops yet. Add your first one above.
          </div>
        ) : (
          warehouses?.map((w) => (
            <div
              key={w.id}
              className="rounded-xl border border-brand-100 bg-cream-50 p-4 shadow-soft transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lifted"
            >
              <div className="font-display font-semibold text-ink-900">{w.name}</div>
              <div className="mt-1 text-sm text-ink-400">{w.location || "No location set"}</div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
