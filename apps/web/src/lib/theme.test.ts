import { afterEach, beforeEach, expect, test, vi } from "vitest";
import {
  applyTheme,
  readTheme,
  resolveTheme,
  themeScript,
  writeTheme,
} from "./theme";

function mockPrefersDark(dark: boolean) {
  vi.stubGlobal(
    "matchMedia",
    vi.fn((query: string) => ({
      matches: dark,
      media: query,
      onchange: null,
      addEventListener: () => {},
      removeEventListener: () => {},
      addListener: () => {},
      removeListener: () => {},
      dispatchEvent: () => false,
    })),
  );
}

beforeEach(() => {
  document.documentElement.className = "";
  document.documentElement.style.colorScheme = "";
  window.localStorage.clear();
  if (!document.querySelector('meta[name="theme-color"]')) {
    const meta = document.createElement("meta");
    meta.name = "theme-color";
    document.head.append(meta);
  }
  document
    .querySelector('meta[name="theme-color"]')
    ?.setAttribute("content", "#ffffff");
});

afterEach(() => {
  vi.unstubAllGlobals();
});

test("applyTheme updates class, colorScheme and theme-color", () => {
  mockPrefersDark(false);
  applyTheme("dark");
  expect(document.documentElement.classList.contains("dark")).toBe(true);
  expect(document.documentElement.classList.contains("light")).toBe(false);
  expect(document.documentElement.style.colorScheme).toBe("dark");
  expect(
    document.querySelector('meta[name="theme-color"]')?.getAttribute("content"),
  ).toBe("#141417");

  applyTheme("light");
  expect(document.documentElement.classList.contains("dark")).toBe(false);
  expect(document.documentElement.classList.contains("light")).toBe(true);
  expect(document.documentElement.style.colorScheme).toBe("light");
  expect(
    document.querySelector('meta[name="theme-color"]')?.getAttribute("content"),
  ).toBe("#ffffff");
});

test("system theme follows prefers-color-scheme", () => {
  mockPrefersDark(true);
  expect(resolveTheme("system")).toBe("dark");
  applyTheme("system");
  expect(document.documentElement.classList.contains("dark")).toBe(true);
  expect(document.documentElement.style.colorScheme).toBe("dark");
});

test("writeTheme stores the choice and readTheme restores it", () => {
  mockPrefersDark(false);
  writeTheme("dark");
  expect(window.localStorage.getItem("open-project:theme")).toBe("dark");
  expect(readTheme()).toBe("dark");
});

test("readTheme falls back to system when storage throws", () => {
  mockPrefersDark(false);
  const storage = vi
    .spyOn(window.localStorage, "getItem")
    .mockImplementation(() => {
      throw new Error("blocked");
    });
  expect(readTheme()).toBe("system");
  storage.mockRestore();
});

test("themeScript resolves the stored theme before hydration", () => {
  const script = themeScript();
  expect(script).toContain("localStorage.getItem");
  expect(script).toContain("classList.toggle('dark'");
  expect(script).toContain("colorScheme");
  expect(script).toContain("#141417");
});
