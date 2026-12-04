// Same-origin path to come back to after signing in.
export function safeReturnTo() {
  if (typeof window === "undefined") return "/dashboard";
  const raw = new URLSearchParams(window.location.search).get("returnTo") || "";
  try {
    const url = new URL(raw, window.location.origin);
    if (url.origin === window.location.origin && !/^\/(login|register)/.test(url.pathname)) {
      return url.pathname + url.search;
    }
  } catch {}
  return "/dashboard";
}

export function returnToSearch(returnTo) {
  return returnTo && returnTo !== "/dashboard" ? { returnTo } : {};
}
