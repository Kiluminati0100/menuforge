"use client";

import { useEffect, useState, useCallback } from "react";

export interface Route {
  path: string;
  query: URLSearchParams;
  full: string;
}

function parse(): Route {
  if (typeof window === "undefined") {
    return { path: "/", query: new URLSearchParams(), full: "" };
  }
  const hash = window.location.hash.replace(/^#/, "");
  const [path, qs = ""] = hash.split("?");
  return { path: path || "/", query: new URLSearchParams(qs), full: hash };
}

export function useRoute(): Route {
  const [route, setRoute] = useState<Route>(parse);
  useEffect(() => {
    const onChange = () => setRoute(parse());
    window.addEventListener("hashchange", onChange);
    if (!window.location.hash) window.location.hash = "#/";
    return () => window.removeEventListener("hashchange", onChange);
  }, []);
  return route;
}

export function navigate(path: string) {
  if (!path.startsWith("#")) path = "#" + (path.startsWith("/") ? path : "/" + path);
  window.location.hash = path;
}

export function useNavigate() {
  return useCallback((path: string) => navigate(path), []);
}

export function useRouteSegments(): string[] {
  const route = useRoute();
  return route.path.split("/").filter(Boolean);
}