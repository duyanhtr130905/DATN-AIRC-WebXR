import { useCallback, useEffect, useState, type MouseEvent } from "react";

export interface RouteState {
  pathname: string;
  search: string;
}

function currentRoute(): RouteState {
  return {
    pathname: window.location.pathname || "/",
    search: window.location.search || "",
  };
}

export function navigateTo(url: string, options?: { replace?: boolean }): void {
  const next = new URL(url, window.location.origin);
  const full = next.pathname + next.search + next.hash;
  if (options?.replace) {
    window.history.replaceState(null, "", full);
  } else {
    window.history.pushState(null, "", full);
  }
  window.dispatchEvent(new PopStateEvent("popstate"));
}

export function useRouter() {
  const [route, setRoute] = useState<RouteState>(currentRoute);

  useEffect(() => {
    const onPop = () => setRoute(currentRoute());
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  const handleLinkClick = useCallback((event: MouseEvent<HTMLAnchorElement>, href: string) => {
    if (
      event.defaultPrevented ||
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    ) {
      return;
    }
    event.preventDefault();
    navigateTo(href);
  }, []);

  return {
    pathname: route.pathname,
    search: route.search,
    params: new URLSearchParams(route.search),
    navigate: navigateTo,
    handleLinkClick,
  };
}
