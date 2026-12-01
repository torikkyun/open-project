export type Theme = "system" | "light" | "dark";
export type ResolvedTheme = "light" | "dark";

const storageKey = "open-project:theme";
const changeEvent = "open-project:theme-change";
const themeColors: Record<ResolvedTheme, string> = {
  light: "#ffffff",
  dark: "#141417",
};

export function resolveTheme(theme: Theme): ResolvedTheme {
  if (theme === "system") {
    if (typeof window === "undefined") return "light";
    return window.matchMedia("(prefers-color-scheme: dark)").matches
      ? "dark"
      : "light";
  }
  return theme;
}

export function readTheme(): Theme {
  if (typeof window === "undefined") return "system";
  try {
    const stored = window.localStorage.getItem(storageKey);
    return stored === "light" || stored === "dark" ? stored : "system";
  } catch {
    return "system";
  }
}

export function applyTheme(theme: Theme) {
  if (typeof window === "undefined") return;
  const resolved = resolveTheme(theme);
  const root = document.documentElement;
  root.classList.toggle("dark", resolved === "dark");
  root.classList.toggle("light", resolved === "light");
  root.style.colorScheme = resolved;
  document
    .querySelector('meta[name="theme-color"]')
    ?.setAttribute("content", themeColors[resolved]);
}

export function writeTheme(theme: Theme) {
  try {
    window.localStorage.setItem(storageKey, theme);
  } catch {
    // Storage can be unavailable in private mode; the theme still applies.
  }
  applyTheme(theme);
  window.dispatchEvent(new Event(changeEvent));
}

export function onThemeChange(listener: () => void) {
  const media = window.matchMedia("(prefers-color-scheme: dark)");
  window.addEventListener(changeEvent, listener);
  media.addEventListener("change", listener);
  return () => {
    window.removeEventListener(changeEvent, listener);
    media.removeEventListener("change", listener);
  };
}

export function themeScript(
  key = storageKey,
  defaultTheme: Theme = "system",
) {
  const fallback = JSON.stringify(defaultTheme);
  return `(function(){try{var t=localStorage.getItem(${JSON.stringify(key)});if(t!=='light'&&t!=='dark'&&t!=='system'){t=${fallback}}var d=matchMedia('(prefers-color-scheme: dark)').matches;var r=t==='system'?(d?'dark':'light'):t;var e=document.documentElement;e.classList.toggle('dark',r==='dark');e.classList.toggle('light',r==='light');e.style.colorScheme=r;var m=document.querySelector('meta[name="theme-color"]');if(m){m.setAttribute('content',r==='dark'?'#141417':'#ffffff')}}catch(e){}})();`;
}
