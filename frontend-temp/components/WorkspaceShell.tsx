"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import DashboardHeader from "./DashboardHeader";
import Sidebar from "./Sidebar";
import { useWorkspace } from "./WorkspaceProvider";
import { Icon } from "./Icon";
import { clearSession, useSessionProfile, useSessionReady } from "./session";

export default function WorkspaceShell({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const {
    actions,
    search,
    setSearch,
    isLoading,
    error,
    refreshDashboard,
  } = useWorkspace();
  const profile = useSessionProfile();
  const [menuOpen, setMenuOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const sessionReady = useSessionReady();
  const pendingCount = actions.filter(
    (action) =>
      action.safetyDecision === "ESCALATE" &&
      action.humanReviewStatus === "PENDING",
  ).length;

  useEffect(() => {
    if (!sessionReady || profile) return;
    if (signingOut) {
      router.replace("/login");
      return;
    }

    const returnTo = `${window.location.pathname}${window.location.search}`;
    router.replace(`/login?next=${encodeURIComponent(returnTo)}`);
  }, [profile, router, sessionReady, signingOut]);

  const signOut = () => {
    setSigningOut(true);
    clearSession();
    router.replace("/login");
  };

  const hasSession = sessionReady && profile !== null;

  return (
    <>
      <div className={`app-shell${hasSession ? "" : " app-shell-auth-pending"}`} aria-hidden={!hasSession} inert={!hasSession}>
        <Sidebar
          open={menuOpen}
          onClose={() => setMenuOpen(false)}
          onSignOut={signOut}
          userName={profile?.name ?? "Security Reviewer"}
          pendingCount={pendingCount}
        />
        {menuOpen && <button className="sidebar-backdrop" aria-label="Close navigation" onClick={() => setMenuOpen(false)} />}
        <main className="dashboard-main">
          <DashboardHeader
            search={search}
            onSearchChange={setSearch}
            onMenuClick={() => setMenuOpen(true)}
            pendingCount={pendingCount}
          />
          <div className="dashboard-content">
            {error && (
              <div className="api-error-banner" role="alert">
                <Icon name="alert" size={15} />
                <span>{error}</span>
                <button onClick={() => void refreshDashboard().catch(() => undefined)}>
                  Retry
                </button>
              </div>
            )}
            {isLoading ? (
              <div className="dashboard-loading" role="status">Loading dashboard…</div>
            ) : children}
          </div>
        </main>
      </div>
      {!hasSession && (
        <div className="session-loading" role="status">
          <span className="loading-mark"><Icon name="shield" size={21} /></span>
          <span>Opening your workspace…</span>
        </div>
      )}
    </>
  );
}
