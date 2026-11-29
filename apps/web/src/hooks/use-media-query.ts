import { useEffect, useState } from "react";

/**
 * Theo dõi một media query ở phía client. Trả về false trong lần render đầu
 * (và trên server) để SSR không lệch cây DOM.
 */
export function useMediaQuery(query: string) {
  const [matches, setMatches] = useState(false);

  useEffect(() => {
    const media = window.matchMedia(query);
    const update = () => setMatches(media.matches);
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, [query]);

  return matches;
}

export function useIsDesktop() {
  return useMediaQuery("(min-width: 1024px)");
}
