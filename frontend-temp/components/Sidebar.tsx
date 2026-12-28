"use client";

import Link from "next/link";
import { Suspense } from "react";
import { usePathname } from "next/navigation";
import { Icon } from "./Icon";
import type { IconName } from "./Icon";

export interface NavigationItem {
  label: string;
  icon: IconName;
  href: string;
}

interface SidebarNavigationLinkProps {
  item: NavigationItem;
  active: boolean;
  pendingCount: number;
  onClose: () => void;
}

function SidebarNavigationLink({ item, active, pendingCount, onClose }: SidebarNavigationLinkProps) {
  return (
    <Link
      href={item.href}
      className={`nav-item${active ? " nav-item-active" : ""}`}
      aria-current={active ? "page" : undefined}
      onClick={onClose}
    >
      <Icon name={item.icon} size={18} />
      <span>{item.label}</span>
      {item.href === "/pending-actions" && pendingCount > 0 && (
        <span className="nav-count">{pendingCount}</span>
      )}
    </Link>
  );
}

function PathAwareSidebarNavigationLink({
  item,
  pendingCount,
  onClose,
}: Omit<SidebarNavigationLinkProps, "active">) {
  const pathname = usePathname();
  return (
    <SidebarNavigationLink
      item={item}
      active={pathname === item.href}
      pendingCount={pendingCount}
      onClose={onClose}
    />
  );
}

export const workspaceNavigation: NavigationItem[] = [
  { label: "Overview", icon: "grid", href: "/overview" },
  { label: "Pending Actions", icon: "inbox", href: "/pending-actions" },
  { label: "Decision History", icon: "history", href: "/decision-history" },
  { label: "Audit Logs", icon: "clipboard", href: "/audit-logs" },
  { label: "Analytics", icon: "chart", href: "/analytics" },
  { label: "Settings", icon: "settings", href: "/settings" },
];

interface SidebarProps {
  open: boolean;
  onClose: () => void;
  onSignOut: () => void;
  userName: string;
  pendingCount: number;
}

export default function Sidebar({
  open,
  onClose,
  onSignOut,
  userName,
  pendingCount,
}: SidebarProps) {
  const initials = userName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join("") || "SC";

  return (
    <aside className={`sidebar${open ? " sidebar-open" : ""}`}>
      <div className="brand-row">
        <Link className="brand-link" href="/overview" onClick={onClose}>
          <span className="brand-mark"><Icon name="shield" size={21} /></span>
          <span className="brand-copy"><strong>Sentinel<span>AI</span></strong><small>SAFETY WORKSPACE</small></span>
        </Link>
        <button className="icon-button sidebar-close" aria-label="Close menu" onClick={onClose}><Icon name="close" /></button>
      </div>
      <div className="workspace-switcher">
        <span className="workspace-avatar">N</span>
        <span className="workspace-copy"><strong>Northstar Labs</strong><small>Workspace</small></span>
        <Icon name="chevron" size={15} />
      </div>
      <div className="sidebar-section-label">WORKSPACE</div>
      <nav className="sidebar-nav" aria-label="Main navigation">
        {workspaceNavigation.map((item) => (
          <Suspense
            key={item.href}
            fallback={<SidebarNavigationLink item={item} active={false} pendingCount={pendingCount} onClose={onClose} />}
          >
            <PathAwareSidebarNavigationLink item={item} pendingCount={pendingCount} onClose={onClose} />
          </Suspense>
        ))}
      </nav>
      <div className="sidebar-bottom">
        <div className="sidebar-trust-card">
          <span className="trust-card-icon"><Icon name="lock" size={16} /></span>
          <strong>Human-first review</strong>
          <p>Every sensitive action deserves context and a careful second look.</p>
          <Link href="/settings" onClick={onClose}>Review workspace settings <Icon name="arrowUpRight" size={13} /></Link>
        </div>
        <div className="sidebar-user">
          <span className="profile-avatar">{initials}</span>
          <span className="sidebar-user-copy"><strong>{userName}</strong><small>Security reviewer</small></span>
          <button className="sign-out-button" onClick={onSignOut} aria-label="Sign out" title="Sign out">
            <Icon name="logout" size={16} />
          </button>
        </div>
      </div>
    </aside>
  );
}
