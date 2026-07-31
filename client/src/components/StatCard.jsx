import { useEffect, useState } from "react";

const ACCENTS = {
  brand: "border-l-brand-500",
  amber: "border-l-amber-500",
  emerald: "border-l-emerald-600",
  rose: "border-l-rose-500",
};

function useCountUp(target, duration = 600) {
  const [value, setValue] = useState(0);

  useEffect(() => {
    if (typeof target !== "number" || Number.isNaN(target)) return;
    let start = null;
    let raf;

    function tick(ts) {
      if (start === null) start = ts;
      const progress = Math.min((ts - start) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setValue(target * eased);
      if (progress < 1) raf = requestAnimationFrame(tick);
    }

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, duration]);

  return value;
}

export function StatCard({ label, value, accent = "brand", isCurrency, isText }) {
  const numeric = typeof value === "number" ? value : NaN;
  const animated = useCountUp(numeric);

  let display = value;
  if (!isText && typeof value === "number") {
    display = isCurrency
      ? `₹${Math.round(animated).toLocaleString("en-IN")}`
      : Math.round(animated).toLocaleString("en-IN");
  }

  return (
    <div
      className={`rounded-xl border border-brand-100 border-l-4 bg-cream-50 p-4 shadow-soft transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lifted ${ACCENTS[accent]}`}
    >
      <div className="text-xs font-medium uppercase tracking-wide text-ink-400">{label}</div>
      <div className="mt-1 font-display text-2xl font-semibold text-ink-900">{display}</div>
    </div>
  );
}
