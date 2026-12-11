import { useEffect, useState } from "react";

/** True when the media query matches. Always false during server rendering. */
export function useMediaQuery(query: string) {
  const [matches, setMatches] = useState(false);
  useEffect(() => {
    const list = window.matchMedia(query);
    const update = () => setMatches(list.matches);
    update();
    list.addEventListener("change", update);
    return () => list.removeEventListener("change", update);
  }, [query]);
  return matches;
}

/** Matches the layout breakpoint where side panels become slide-up sheets. */
export function useCompactLayout() {
  return useMediaQuery("(max-width: 1023px)");
}
