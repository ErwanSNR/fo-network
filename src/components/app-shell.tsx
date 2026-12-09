"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { ApiError, toApiError } from "@/lib/api/errors";
import { getCurrentUser, logout } from "@/lib/api/client";
import type { BackendUser } from "@/lib/api/backend-contract";

const navigation = [
  {
    label: "Overview",
    items: [{ label: "Dashboard", href: "/", icon: "grid" }],
  },
  {
    label: "Network infrastructure",
    items: [
      { label: "Sites", href: "/sites", icon: "closure" },
      { label: "Cables", href: "/cables", icon: "cable" },
      { label: "Closures", href: "/closures", icon: "closure" },
      { label: "Connections", href: "/connections", icon: "core" },
      { label: "Clients", href: "/clients", icon: "clients" },
      { label: "Circuits", href: "/circuits", icon: "trace" },
    ],
  },
  {
    label: "Network tools",
    items: [
      { label: "Network topology", href: "/topology", icon: "topology" },
      { label: "Network tracing", href: "/trace", icon: "trace" },
    ],
  },
  { label: "System", items: [{ label: "Settings", href: "/settings", icon: "settings" }] },
];

const icons: Record<string, ReactNode> = {
  grid: <><rect x="3" y="3" width="7" height="7" rx="1" /><rect x="14" y="3" width="7" height="7" rx="1" /><rect x="14" y="14" width="7" height="7" rx="1" /><rect x="3" y="14" width="7" height="7" rx="1" /></>,
  cable: <><path d="M7 7h10v10H7z" /><path d="M7 10H4a2 2 0 0 1-2-2V6m15 8h3a2 2 0 0 0 2-2v-2M9 10v4m4-4v4" /></>,
  closure: <><path d="M5 4h14l2 4-2 12H5L3 8l2-4Z" /><path d="M3 8h18M8 12h8" /></>,
  core: <><circle cx="12" cy="12" r="8" /><circle cx="12" cy="12" r="3" /><path d="M12 2v3m10 7h-3M12 22v-3M2 12h3" /></>,
  clients: <><path d="M16 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" /><circle cx="10" cy="7" r="4" /><path d="M20 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" /></>,
  trace: <><circle cx="11" cy="11" r="7" /><path d="m20 20-4-4m-5-8v6m-3-3h6" /></>,
  topology: <><circle cx="5" cy="6" r="2" /><circle cx="19" cy="6" r="2" /><circle cx="12" cy="18" r="2" /><path d="m7 7 4 9m6-9-4 9M7 6h10" /></>,
  settings: <><circle cx="12" cy="12" r="3" /><path d="m19.4 15 .1.1 1.4 1.1-1.4 2.4-1.7-.7a7.8 7.8 0 0 1-1.5.9l-.3 1.8h-2.8l-.3-1.8a7.8 7.8 0 0 1-1.5-.9l-1.7.7L6.3 16l1.4-1.1a7 7 0 0 1 0-1.8L6.3 12l1.4-2.4 1.7.7a7.8 7.8 0 0 1 1.5-.9l.3-1.8H14l.3 1.8a7.8 7.8 0 0 1 1.5.9l1.7-.7 1.4 2.4-1.4 1.1a7 7 0 0 1-.1 1.9Z" /></>,
};

function Icon({ name }: { name: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
      {icons[name]}
    </svg>
  );
}

function currentTitle(pathname: string) {
  if (pathname === "/") return "Dashboard";
  if (pathname.startsWith("/cables")) return "Cable inventory";
  if (pathname.startsWith("/sites")) return "Site inventory";
  if (pathname.startsWith("/closures")) return "Closure inventory";
  if (pathname.startsWith("/connections")) return "Core connections";
  if (pathname.startsWith("/clients")) return "Client inventory";
  if (pathname.startsWith("/circuits")) return "Circuit inventory";
  if (pathname.startsWith("/trace")) return "Network tracing";
  if (pathname.startsWith("/topology")) return "Topology workspace";
  if (pathname.startsWith("/settings")) return "Settings";
  return "Network operations";
}

export default function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [collapsed, setCollapsed] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [user, setUser] = useState<BackendUser | null>(null);
  const [sessionLoading, setSessionLoading] = useState(true);
  const [sessionError, setSessionError] = useState<string | null>(null);
  const [loggingOut, setLoggingOut] = useState(false);

  useEffect(() => {
    function refreshSession() {
      getCurrentUser()
        .then((currentUser) => {
          setSessionError(null);
          setUser(currentUser);
        })
        .catch((error: unknown) => {
          if (error instanceof ApiError && error.status === 401) {
            setUser(null);
            return;
          }
          setSessionError(toApiError(error).message);
        })
        .finally(() => setSessionLoading(false));
    }

    refreshSession();
    window.addEventListener("datacore:session-changed", refreshSession);
    return () => window.removeEventListener("datacore:session-changed", refreshSession);
  }, []);

  async function signOut() {
    setLoggingOut(true);
    setSessionError(null);
    try {
      await logout();
      setUser(null);
      router.replace("/login");
      router.refresh();
    } catch (error) {
      setSessionError(toApiError(error).message);
    } finally {
      setLoggingOut(false);
    }
  }

  return (
    <div className={`app-shell${collapsed ? " sidebar-collapsed" : ""}`}>
      <aside className="sidebar">
        <Link className="brand" href="/" aria-label="DATACORE home">
          <span className="brand-mark"><span /></span>
          <span className="brand-copy">
            <strong>DATACORE</strong>
            <small>NETWORK OPERATIONS</small>
          </span>
        </Link>
        <div className="workspace-label">WORKSPACE</div>
        <nav className="side-nav" aria-label="Main navigation">
          {navigation.map((group) => (
            <div className="nav-group" key={group.label}>
              <p>{group.label}</p>
              {group.items.map((item) => {
                const active = item.href === "/"
                  ? pathname === "/"
                  : pathname === item.href || pathname.startsWith(`${item.href}/`);
                return (
                  <Link className={`nav-link${active ? " active" : ""}`} href={item.href} key={item.href} aria-current={active ? "page" : undefined} title={collapsed ? item.label : undefined}>
                    <Icon name={item.icon} />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </div>
          ))}
        </nav>
        <div className="sidebar-footer">
          <span className="environment-dot" />
          <div><strong>Live backend integration</strong><small>Writes require a confirmed demo database</small></div>
        </div>
      </aside>
      <div className="main-column">
        <header className="topbar">
          <div className="topbar-left">
            <button className="icon-button collapse-button" type="button" onClick={() => setCollapsed((value) => !value)} aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"} title={collapsed ? "Expand sidebar" : "Collapse sidebar"}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M4 5h16M4 12h16M4 19h16" /><path d="M9 5v14" /></svg>
            </button>
            <div className="breadcrumb"><span>Network operations</span><span className="breadcrumb-slash">/</span><strong>{currentTitle(pathname)}</strong></div>
          </div>
          <div className="topbar-right">
            {sessionError && <span className="inline-error" role="alert">{sessionError}</span>}
            <span className="preview-chip"><span /> Live API</span>
            <div className="notification-wrap">
              <button className="icon-button notification-button" type="button" aria-label="Notifications" aria-expanded={notificationsOpen} onClick={() => setNotificationsOpen((value) => !value)}>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7"><path d="M18 9a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9" /><path d="M10 21h4" /></svg>
                <span className="notification-dot" />
              </button>
              {notificationsOpen && <div className="notification-popover"><strong>Notifications</strong><p>No new system alerts.</p><small>Demo workspace</small></div>}
            </div>
            {sessionLoading ? (
              <span className="user-name" role="status">Checking session…</span>
            ) : user ? (
              <>
                <span className="user-avatar" aria-hidden="true">{user.name.slice(0, 2).toUpperCase()}</span>
                <span className="user-name">{user.name}<small>{user.role}</small></span>
                <button className="button button-secondary" type="button" onClick={signOut} disabled={loggingOut}>
                  {loggingOut ? "Signing out…" : "Sign out"}
                </button>
              </>
            ) : (
              <Link className="button button-primary" href="/login">Sign in</Link>
            )}
          </div>
        </header>
        <main className="page-content">{children}</main>
      </div>
    </div>
  );
}
