import { Menu, Package2, X } from "lucide-react";
import { useState, type ReactNode } from "react";
import type { PageName } from "../../App";
import { ToastContainer } from "../toast/ToastContainer";

type NavItem = {
  id: PageName;
  label: string;
  icon: React.ComponentType<{ size?: number }>;
};

export function AppLayout({
  nav,
  activePage,
  onNavigate,
  children
}: {
  nav: NavItem[];
  activePage: PageName;
  onNavigate: (page: PageName) => void;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const Sidebar = (
    <aside className="sidebar">
      <div className="brand">
        <span className="brand-icon"><Package2 size={22} /></span>
        <div>
          <strong>IMS</strong>
          <small>ERP Inventory</small>
        </div>
      </div>
      <nav className="nav-list">
        {nav.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              className={`nav-item ${activePage === item.id ? "active" : ""}`}
              onClick={() => {
                onNavigate(item.id);
                setOpen(false);
              }}
            >
              <Icon size={18} />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>
    </aside>
  );

  return (
    <div className="app-shell">
      <div className="desktop-sidebar">{Sidebar}</div>
      <header className="mobile-topbar">
        <button className="icon-button" onClick={() => setOpen(true)} aria-label="Open navigation">
          <Menu size={20} />
        </button>
        <strong>Inventory Management</strong>
      </header>
      {open && (
        <div className="mobile-drawer">
          <button className="drawer-close" onClick={() => setOpen(false)} aria-label="Close navigation">
            <X size={20} />
          </button>
          {Sidebar}
        </div>
      )}
      <main className="main-content">{children}</main>
      <ToastContainer />
    </div>
  );
}
