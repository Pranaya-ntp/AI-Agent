"use client";

import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Icon } from "../../components/Icon";
import { saveSession, useLoginResetVersion, useSessionProfile } from "../../components/session";

function displayNameFromEmail(email: string) {
  const localPart = email.split("@")[0] ?? "";
  const name = localPart
    .replace(/[._-]+/g, " ")
    .split(" ")
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
  return name || "Security Reviewer";
}

const demoProfile = {
  email: "reviewer@northstar.test",
  name: "Security Reviewer",
};

function getPostLoginPath() {
  const fallback = "/overview";
  const requestedPath = new URLSearchParams(window.location.search).get("next");
  if (!requestedPath) return fallback;

  try {
    const destination = new URL(requestedPath, window.location.origin);
    if (destination.origin !== window.location.origin || destination.pathname === "/login") {
      return fallback;
    }
    return `${destination.pathname}${destination.search}${destination.hash}`;
  } catch {
    return fallback;
  }
}

export default function LoginPage() {
  const resetVersion = useLoginResetVersion();
  return <LoginForm key={resetVersion} />;
}

function LoginForm() {
  const router = useRouter();
  const profile = useSessionProfile();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [passwordVisible, setPasswordVisible] = useState(false);
  const [remember, setRemember] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (profile) router.replace(getPostLoginPath());
  }, [profile, router]);

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    if (!email.trim() || password.length < 8) {
      setError("Enter a valid work email and a password with at least 8 characters.");
      return;
    }

    saveSession({
      email: email.trim(),
      name: displayNameFromEmail(email.trim()),
    }, remember);
    router.replace(getPostLoginPath());
  };

  const logInWithDemo = () => {
    setError("");
    saveSession(demoProfile, remember);
    router.replace(getPostLoginPath());
  };

  return (
    <main className="login-page">
      <section className="login-story">
        <a className="login-brand" href="/login">
          <span className="brand-mark"><Icon name="shield" size={22} /></span>
          <span>Sentinel<span>AI</span></span>
        </a>
        <div className="login-story-copy">
          <p className="login-kicker"><span /> ACTION VERIFICATION, MADE HUMAN</p>
          <h1>Trust the work.<br /><em>Verify the action.</em></h1>
          <p className="login-story-intro">A considered place to review what AI agents are about to do — before it matters.</p>
          <div className="login-story-quote">
            <span className="quote-mark">“</span>
            <p>Good security doesn’t slow the work down. It makes the important moments clearer.</p>
            <span className="quote-credit">THE SENTINEL PRINCIPLE</span>
          </div>
        </div>
        <div className="login-story-footer"><span>AI AGENT SAFETY &amp; ACTION VERIFICATION</span></div>
      </section>

      <section className="login-form-side">
        <div className="login-card">
          <span className="login-card-icon"><Icon name="lock" size={20} /></span>
          <p className="login-kicker">WELCOME BACK</p>
          <h2>Sign in to your workspace</h2>
          <p className="login-subtitle">Use your work email to continue to Sentinel AI.</p>

          <button type="button" className="login-demo" onClick={logInWithDemo}>
            Log in with demo
            <Icon name="arrowRight" size={16} />
          </button>
          <div className="login-method-divider"><span /> <span>OR SIGN IN WITH YOUR ACCOUNT</span> <span /></div>

          <form onSubmit={submit} className="login-form">
            <label htmlFor="login-email">Work email</label>
            <div className="login-input-wrap">
              <Icon name="mail" size={17} />
              <input
                id="login-email"
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="name@company.com"
                autoComplete="email"
                required
              />
            </div>
            <div className="login-label-row">
              <label htmlFor="login-password">Password</label>
              <button type="button" className="text-button" onClick={() => setError("Please contact your workspace administrator to reset your password.")}>Forgot password?</button>
            </div>
            <div className="login-input-wrap">
              <Icon name="key" size={17} />
              <input
                id="login-password"
                type={passwordVisible ? "text" : "password"}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="At least 8 characters"
                autoComplete="current-password"
                minLength={8}
                required
              />
              <button type="button" className="password-toggle" aria-label={passwordVisible ? "Hide password" : "Show password"} onClick={() => setPasswordVisible((visible) => !visible)}>
                <Icon name={passwordVisible ? "eyeOff" : "eye"} size={17} />
              </button>
            </div>
            {error && <p className="login-error" role="alert"><Icon name="alert" size={15} />{error}</p>}
            <label className="remember-row"><input type="checkbox" checked={remember} onChange={(event) => setRemember(event.target.checked)} /> <span>Keep me signed in on this device</span></label>
            <button type="submit" className="login-submit">
              Sign in
              <Icon name="arrowRight" size={16} />
            </button>
          </form>

          <div className="login-divider"><span /> <span>SECURE WORKSPACE</span> <span /></div>
          <p className="login-security-note"><Icon name="shield" size={15} /> Your workspace is designed around human review and clear accountability.</p>
        </div>
        <footer className="login-legal"><span>© 2026 Sentinel AI</span><span><Icon name="lock" size={12} /> Private workspace</span></footer>
      </section>
    </main>
  );
}
