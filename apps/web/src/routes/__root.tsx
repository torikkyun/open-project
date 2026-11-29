import type { ReactNode } from "react";
import appCss from "@/assets/styles/globals.css?url";
import {
  Outlet,
  createRootRoute,
  HeadContent,
  Scripts,
} from "@tanstack/react-router";
import { useEffect } from "react";
import { AuthProvider } from "@/context/auth-provider";
import { QueryProvider } from "@/lib/query-client";
import { applyTheme, onThemeChange, readTheme } from "@/lib/theme";

export const Route = createRootRoute({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      {
        name: "viewport",
        content:
          "width=device-width, initial-scale=1, viewport-fit=cover, interactive-widget=resizes-content",
      },
      {
        name: "theme-color",
        media: "(prefers-color-scheme: light)",
        content: "#ffffff",
      },
      {
        name: "theme-color",
        media: "(prefers-color-scheme: dark)",
        content: "#141417",
      },
      { name: "color-scheme", content: "light dark" },
      { title: "Open Project" },
    ],
    links: [{ rel: "stylesheet", href: appCss }],
  }),
  component: RootComponent,
});

function RootComponent() {
  // ponytail: áp theme sau khi mount nên trang nháy sáng lúc tải; thêm script
  // inline ở head nếu cần hết nháy.
  useEffect(() => {
    applyTheme(readTheme());
    return onThemeChange(() => applyTheme(readTheme()));
  }, []);

  return (
    <QueryProvider>
      <AuthProvider>
        <RootDocument>
          <Outlet />
        </RootDocument>
      </AuthProvider>
    </QueryProvider>
  );
}

function RootDocument({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html>
      <head>
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}
