import { NavLink, Outlet, useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";

const NAV_ITEMS = [
  { to: "/dashboard", label: "Dashboard", icon: "◧" },
  { to: "/stock", label: "Stock (Takka)", icon: "▦" },
  { to: "/orders", label: "Orders", icon: "▥" },
  { to: "/warehouses", label: "Shops", icon: "▣" },
];

export function AppLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  async function handleLogout() {
    await logout();
    navigate("/login");
  }

  return (
    <div className="flex h-screen bg-cream-100">
      <aside className="flex w-60 flex-shrink-0 flex-col border-r border-brand-100 bg-cream-50">
        <div className="flex items-center gap-2.5 border-b border-brand-100 px-5 py-5">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-500 font-display text-sm font-bold text-cream-50 shadow-soft">
            FW
          </div>
          <span className="font-display text-base font-semibold tracking-tight text-ink-900">
            Fabric WMS
          </span>
        </div>

        <nav className="flex-1 space-y-1 px-3 py-4">
          {NAV_ITEMS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `group relative flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-all duration-200 ${
                  isActive
                    ? "bg-brand-500 text-cream-50 shadow-soft"
                    : "text-ink-600 hover:bg-brand-50 hover:text-brand-700 hover:pl-4"
                }`
              }
            >
              <span className="w-4 text-center opacity-80">{item.icon}</span>
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="border-t border-brand-100 px-4 py-4">
          <div className="mb-2.5 text-xs">
            <div className="font-medium text-ink-800">{user?.name}</div>
            <div className="mt-1 inline-block rounded-full bg-brand-100 px-2 py-0.5 font-mono text-[10px] uppercase tracking-wide text-brand-700">
              {user?.role}
            </div>
          </div>
          <button
            onClick={handleLogout}
            className="w-full rounded-lg border border-brand-200 py-1.5 text-xs font-medium text-ink-600 transition-colors hover:bg-brand-50 hover:text-brand-700"
          >
            Sign out
          </button>
        </div>
      </aside>

      <main className="flex-1 overflow-y-auto">
        <div key={location.pathname} className="mx-auto max-w-6xl animate-fadeIn px-8 py-8">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
