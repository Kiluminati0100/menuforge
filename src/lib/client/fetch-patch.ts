"use client";

import { navigate } from "./router";

export function installFetchCredentialsPatch() {
  if (typeof window === "undefined") return;
  if ((window as any).__fetchPatched) return;
  const originalFetch = window.fetch;
  window.fetch = async function (input: RequestInfo | URL, init?: RequestInit) {
    init = init || {};
    if (!init.credentials) init.credentials = "include";
    const response = await originalFetch.call(this, input, init);
    const url = typeof input === "string" ? input : (input as Request).url || String(input);
    if (response.status === 401 && url.includes("/api/") && !url.includes("/api/auth/")) {
      if (window.location.hash.includes("/dashboard")) navigate("/login");
    }
    return response;
  };
  (window as any).__fetchPatched = true;
}