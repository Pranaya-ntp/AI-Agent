"use client";

import { Suspense } from "react";
import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { Icon } from "./Icon";

interface DashboardHeaderProps {
  search: string;
  onSearchChange: (value: string) => void;
  onMenuClick: () => void;
  userName: string;
  pendingCount: number;
}

const pageNames: Record<string, string> = {
  "/overview": "Overview",
  "/pending-actions": "Pending Actions",
  "/decision-history": "Decision History",
  "/audit-logs": "Audit Logs",
  "/analytics": "Analytics",
  "/settings": "Settings",
};

interface SearchFieldProps {
  search: string;
  onSearchChange: (value: string) => void;
  inputRef: (node: HTMLInputElement | null) => void;
}

function SearchField({ search, onSearchChange, inputRef }: SearchFieldProps) {
  return (
    <label className="search-field">
      <Icon name="search" size={17} />
      <input
        ref={inputRef}
        type="search"
        value={search}
        onChange={(event) => onSearchChange(event.target.value)}
        placeholder="Search actions or agents"
        aria-label="Search actions or agents"
      />
      <kbd>⌘ K</kbd>
    </label>
  );
}

function RoutePageName() {
  const pathname = usePathname();
  return <strong>{pageNames[pathname] ?? "Overview"}</strong>;
}

function RouteSearch({
  search,
  onSearchChange,
  inputRef,
}: SearchFieldProps) {
  const pathname = usePathname();
  return pathname === "/settings" ? null : (
    <SearchField search={search} onSearchChange={onSearchChange} inputRef={inputRef} />
  );
}

export default function DashboardHeader({
  search,
  onSearchChange,
  onMenuClick,
  userName,
  pendingCount,
}: DashboardHeaderProps) {
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const searchInput = useRef<HTMLInputElement>(null);
  const setSearchInput = (node: HTMLInputElement | null) => {
    searchInput.current = node;
  };
  const initials = userName.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0].toUpperCase()).join("") || "SC";

  useEffect(() => {
    const handleShortcut = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        searchInput.current?.focus();
      }
    };
    window.addEventListener("keydown", handleShortcut);
    return () => window.removeEventListener("keydown", handleShortcut);
  }, []);

  return (
    <header className="topbar">
      <button className="icon-button mobile-menu-button" onClick={onMenuClick} aria-label="Open navigation menu">
        <Icon name="menu" />
      </button>
      <div className="breadcrumb">
        <span>Northstar Labs</span>
        <span className="breadcrumb-divider">/</span>
        <Suspense fallback={<strong>Overview</strong>}>
          <RoutePageName />
        </Suspense>
      </div>
      <div className="topbar-actions">
        <Suspense fallback={<SearchField search={search} onSearchChange={onSearchChange} inputRef={setSearchInput} />}>
          <RouteSearch search={search} onSearchChange={onSearchChange} inputRef={setSearchInput} />
        </Suspense>
        <div className="notification-wrap">
          <button
            className="icon-button notification-button"
            aria-label="Notifications"
            aria-expanded={notificationsOpen}
            onClick={() => setNotificationsOpen((open) => !open)}
          >
            <Icon name="bell" size={19} /><span className="notification-dot" />
          </button>
          {notificationsOpen && (
            <div className="notification-popover">
              <strong>Notifications</strong>
              <p><span className="notification-popover-dot" /> {pendingCount} {pendingCount === 1 ? "action requires" : "actions require"} a decision.</p>
              <a href="/pending-actions" onClick={() => setNotificationsOpen(false)}>Review pending actions <Icon name="arrowUpRight" size={12} /></a>
            </div>
          )}
        </div>
        <div className="header-divider" />
        <div className="header-profile" aria-label={`Signed in as ${userName}`}>
          <span className="profile-avatar">{initials}</span>
          <span><strong>{userName}</strong><small>Security reviewer</small></span>
        </div>
      </div>
    </header>
  );
}
