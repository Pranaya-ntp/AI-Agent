"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { Icon } from "./Icon";
import { clearSession, saveSession, useBooleanPreference, useSessionProfile, type SessionProfile } from "./session";

export default function SettingsPageContent() {
  const profile = useSessionProfile();
  if (!profile) return <div className="settings-loading">Loading your settings…</div>;
  return <SettingsForm key={profile.email} profile={profile} />;
}

function SettingsForm({ profile }: { profile: SessionProfile }) {
  const router = useRouter();
  const [profileName, setProfileName] = useState(profile.name);
  const [profileEmail, setProfileEmail] = useState(profile.email);
  const [alertsEnabled, setAlertsEnabled] = useBooleanPreference("sentinel-critical-alerts", true);
  const [weeklySummary, setWeeklySummary] = useBooleanPreference("sentinel-weekly-summary", false);
  const [saved, setSaved] = useState(false);

  const save = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const remembered = Boolean(window.localStorage.getItem("sentinel-session"));
    saveSession({ name: profileName, email: profileEmail }, remembered);
    setSaved(true);
    window.setTimeout(() => setSaved(false), 3000);
  };

  const signOut = () => {
    clearSession();
    router.replace("/login");
  };

  return (
    <>
      <div className="page-heading">
        <div><p className="eyebrow"><span className="heading-rule" /> PREFERENCES</p><h1>Workspace settings</h1><p>Manage your profile and the way important reviews reach you.</p></div>
      </div>
      {saved && <div className="inline-notice" role="status"><Icon name="check" size={15} />Your settings have been saved.</div>}
      <form className="settings-layout" onSubmit={save}>
        <div className="settings-main">
          <section className="panel-card settings-panel">
            <div className="settings-panel-heading"><span className="settings-heading-icon"><Icon name="user" size={17} /></span><div><h2>Profile information</h2><p>Keep your reviewer details up to date.</p></div></div>
            <div className="settings-fields">
              <label>Full name<input value={profileName} onChange={(event) => setProfileName(event.target.value)} required /></label>
              <label>Work email<input type="email" value={profileEmail} onChange={(event) => setProfileEmail(event.target.value)} required /></label>
              <label>Role<select defaultValue="Security reviewer"><option>Security reviewer</option><option>Workspace administrator</option><option>Auditor</option></select></label>
              <label>Workspace<input value="Northstar Labs" readOnly /></label>
            </div>
          </section>
          <section className="panel-card settings-panel">
            <div className="settings-panel-heading"><span className="settings-heading-icon"><Icon name="bell" size={17} /></span><div><h2>Notifications</h2><p>Choose which review updates you want to see.</p></div></div>
            <label className="setting-toggle-row"><span><strong>Critical action alerts</strong><small>Show a notification when a critical action needs a reviewer.</small></span><input type="checkbox" checked={alertsEnabled} onChange={(event) => setAlertsEnabled(event.target.checked)} /></label>
            <label className="setting-toggle-row"><span><strong>Weekly activity summary</strong><small>Receive a weekly overview of review activity.</small></span><input type="checkbox" checked={weeklySummary} onChange={(event) => setWeeklySummary(event.target.checked)} /></label>
          </section>
          <div className="settings-form-actions"><button className="primary-link-button" type="submit"><Icon name="check" size={15} /> Save changes</button></div>
        </div>
        <aside className="settings-side">
          <section className="panel-card account-panel">
            <p className="eyebrow">CURRENT SESSION</p>
            <span className="account-shield"><Icon name="shield" size={22} /></span>
            <h2>Protected workspace</h2>
            <p>Your current sign-in is active for this browser session.</p>
            <div className="account-detail"><span>Signed in as</span><strong>{profile.email}</strong></div>
            <button type="button" className="sign-out-action" onClick={signOut}><Icon name="logout" size={15} /> Sign out</button>
          </section>
          <section className="settings-tip"><Icon name="lock" size={16} /><div><strong>Human review stays central</strong><p>Review preferences do not change agent access or action permissions.</p></div></section>
        </aside>
      </form>
    </>
  );
}
