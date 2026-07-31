import { useEffect, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { getCustomers, createCustomer } from "../api/resources";

export function CustomerCombobox({ value, onChange }) {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [addingNew, setAddingNew] = useState(false);
  const [newPhone, setNewPhone] = useState("");
  const containerRef = useRef(null);
  const queryClient = useQueryClient();

  const { data: customers } = useQuery({
    queryKey: ["customers", query],
    queryFn: () => getCustomers(query),
  });

  const createMutation = useMutation({
    mutationFn: createCustomer,
    onSuccess: (customer) => {
      queryClient.invalidateQueries({ queryKey: ["customers"] });
      onChange(customer);
      setOpen(false);
      setAddingNew(false);
      setQuery("");
    },
  });

  useEffect(() => {
    function handleClickOutside(e) {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
        setAddingNew(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  function selectCustomer(customer) {
    onChange(customer);
    setOpen(false);
    setQuery("");
  }

  const exactMatchExists =
    customers && customers.some((c) => c.name.toLowerCase() === query.trim().toLowerCase());

  return (
    <div ref={containerRef} className="relative">
      <input
        type="text"
        value={value ? value.name : query}
        onChange={(e) => {
          onChange(null);
          setQuery(e.target.value);
          setOpen(true);
          setAddingNew(false);
        }}
        onFocus={() => setOpen(true)}
        placeholder="Search or type customer name…"
        required
        className="w-full rounded-lg border border-brand-200 bg-cream-50 px-3 py-2 text-sm text-ink-900 placeholder:text-ink-400/70 transition-colors focus:border-brand-400 focus:outline-none focus:ring-2 focus:ring-brand-100"
      />

      {open && (
        <div className="absolute z-20 mt-1.5 w-full animate-fadeIn overflow-hidden rounded-lg border border-brand-100 bg-cream-50 shadow-lifted">
          {!addingNew ? (
            <>
              <div className="max-h-52 overflow-y-auto py-1">
                {customers && customers.length > 0 ? (
                  customers.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => selectCustomer(c)}
                      className="flex w-full items-center justify-between px-3 py-2 text-left text-sm transition-colors hover:bg-brand-50"
                    >
                      <span className="font-medium text-ink-800">{c.name}</span>
                      {c.phone && <span className="text-xs text-ink-400">{c.phone}</span>}
                    </button>
                  ))
                ) : (
                  <div className="px-3 py-2 text-xs text-ink-400">
                    {query ? "No matching customers." : "Start typing to search…"}
                  </div>
                )}
              </div>
              {query.trim() && !exactMatchExists && (
                <button
                  type="button"
                  onClick={() => setAddingNew(true)}
                  className="w-full border-t border-brand-100 px-3 py-2 text-left text-sm font-medium text-brand-600 transition-colors hover:bg-brand-50"
                >
                  + Add "{query.trim()}" as a new customer
                </button>
              )}
            </>
          ) : (
            <div className="p-3">
              <div className="mb-2 text-xs font-medium text-ink-600">
                New customer: <span className="text-brand-600">{query.trim()}</span>
              </div>
              <input
                type="text"
                value={newPhone}
                onChange={(e) => setNewPhone(e.target.value)}
                placeholder="Phone number (optional)"
                className="mb-2 w-full rounded-md border border-brand-200 px-2.5 py-1.5 text-sm focus:border-brand-400 focus:outline-none"
              />
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={createMutation.isPending}
                  onClick={() => createMutation.mutate({ name: query.trim(), phone: newPhone || undefined })}
                  className="flex-1 rounded-md bg-brand-500 px-3 py-1.5 text-xs font-medium text-cream-50 transition-colors hover:bg-brand-600 disabled:opacity-60"
                >
                  {createMutation.isPending ? "Saving…" : "Save customer"}
                </button>
                <button
                  type="button"
                  onClick={() => setAddingNew(false)}
                  className="rounded-md border border-brand-200 px-3 py-1.5 text-xs font-medium text-ink-600 hover:bg-brand-50"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
