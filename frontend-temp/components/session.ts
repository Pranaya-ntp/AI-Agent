"use client";

import { useMemo, useSyncExternalStore } from "react";

export interface SessionProfile {
  email: string;
  name: string;
}

const sessionKey = "sentinel-session";
const sessionEvent = "sentinel-session-updated";
const loginResetEvent = "sentinel-login-reset";
let loginResetVersion = 0;

const subscribeToNothing = () => () => {};
const getClientReadySnapshot = () => true;
const getServerReadySnapshot = () => false;

function getSnapshot() {
  return window.sessionStorage.getItem(sessionKey) ?? window.localStorage.getItem(sessionKey) ?? "";
}

function getServerSnapshot() {
  return "";
}

function subscribe(onChange: () => void) {
  window.addEventListener(sessionEvent, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(sessionEvent, onChange);
    window.removeEventListener("storage", onChange);
  };
}

function readProfile(snapshot: string): SessionProfile | null {
  if (!snapshot) return null;
  try {
    const parsed: unknown = JSON.parse(snapshot);
    if (
      typeof parsed === "object" &&
      parsed !== null &&
      "email" in parsed &&
      "name" in parsed &&
      typeof parsed.email === "string" &&
      typeof parsed.name === "string"
    ) {
      return { email: parsed.email, name: parsed.name };
    }
    console.error("The current sign-in details are invalid.");
  } catch (error) {
    console.error("Could not read the current sign-in details.", error);
  }
  return null;
}

export function useSessionProfile() {
  const snapshot = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  return useMemo(() => readProfile(snapshot), [snapshot]);
}

export function useSessionReady() {
  return useSyncExternalStore(subscribeToNothing, getClientReadySnapshot, getServerReadySnapshot);
}

export function saveSession(profile: SessionProfile, remember = false) {
  window.sessionStorage.setItem(sessionKey, JSON.stringify(profile));
  if (remember) window.localStorage.setItem(sessionKey, JSON.stringify(profile));
  else window.localStorage.removeItem(sessionKey);
  window.dispatchEvent(new Event(sessionEvent));
}

export function clearSession() {
  window.sessionStorage.removeItem(sessionKey);
  window.localStorage.removeItem(sessionKey);
  window.dispatchEvent(new Event(sessionEvent));
  loginResetVersion += 1;
  window.dispatchEvent(new Event(loginResetEvent));
}

export function useLoginResetVersion() {
  const subscribeReset = (onChange: () => void) => {
    window.addEventListener(loginResetEvent, onChange);
    return () => window.removeEventListener(loginResetEvent, onChange);
  };
  const getVersion = () => loginResetVersion;
  const getServerVersion = () => 0;
  return useSyncExternalStore(subscribeReset, getVersion, getServerVersion);
}

export function useBooleanPreference(key: string, defaultValue: boolean) {
  const getPreference = () => window.localStorage.getItem(key) ?? String(defaultValue);
  const getServerPreference = () => String(defaultValue);
  const subscribePreference = (onChange: () => void) => {
    window.addEventListener("sentinel-preference-updated", onChange);
    window.addEventListener("storage", onChange);
    return () => {
      window.removeEventListener("sentinel-preference-updated", onChange);
      window.removeEventListener("storage", onChange);
    };
  };
  const snapshot = useSyncExternalStore(subscribePreference, getPreference, getServerPreference);
  const setPreference = (value: boolean) => {
    window.localStorage.setItem(key, String(value));
    window.dispatchEvent(new Event("sentinel-preference-updated"));
  };
  return [snapshot === "true", setPreference] as const;
}
