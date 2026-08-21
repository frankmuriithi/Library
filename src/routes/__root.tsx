import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  HeadContent,
  Scripts,
} from "@tanstack/react-router";
import { useEffect, type ReactNode } from "react";
import { Toaster } from "@/components/ui/sonner";

import appCss from "../styles.css?url";
import { reportLovableError } from "../lib/lovable-error-reporting";
import { AtmosphereProvider } from "@/lib/atmosphere";
import { LightingOverlay } from "@/components/LightingOverlay";

function NotFoundComponent() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="parchment-panel max-w-md rounded-md p-8 text-center">
        <h1 className="font-display text-5xl text-ink">404</h1>
        <h2 className="mt-3 font-display text-lg text-ink">This corridor leads nowhere</h2>
        <p className="mt-3 font-fell text-sm italic leading-relaxed text-ink-faded">
          The library is vast, but this particular corner of it does not exist.
        </p>
        <div className="mt-6">
          <Link
            to="/"
            className="btn-plaque inline-flex items-center justify-center rounded-md px-5 py-2.5 text-sm"
          >
            Return to the Entrance
          </Link>
        </div>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: { error: Error; reset: () => void }) {
  console.error(error);
  const router = useRouter();
  useEffect(() => {
    reportLovableError(error, { boundary: "tanstack_root_error_component" });
  }, [error]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="parchment-panel max-w-md rounded-md p-8 text-center">
        <h1 className="font-display text-xl tracking-wide text-ink">A candle has gone out</h1>
        <p className="mt-3 font-fell text-sm italic leading-relaxed text-ink-faded">
          Something faltered in the dark. Relight the flame, or return to the entrance.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <button
            onClick={() => {
              router.invalidate();
              reset();
            }}
            className="btn-plaque inline-flex items-center justify-center rounded-md px-5 py-2.5 text-sm"
          >
            Relight the candle
          </button>
          <a
            href="/"
            className="btn-plaque inline-flex items-center justify-center rounded-md px-5 py-2.5 text-sm"
          >
            Entrance
          </a>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "The Library of Thoughts" },
      {
        name: "description",
        content:
          "A personal digital library of ancient scrolls — thoughts, philosophy, reflections and stories, preserved in candlelight.",
      },
      { name: "author", content: "The Keeper of the Library" },
      { property: "og:title", content: "The Library of Thoughts" },
      {
        property: "og:description",
        content:
          "A personal digital library of ancient scrolls, preserved in candlelight.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Cinzel:wght@400..900&family=Cormorant+Garamond:ital,wght@0,400;0,500;0,600;0,700;1,400;1,500&family=EB+Garamond:ital,wght@0,400;0,500;0,600;1,400&family=IM+Fell+English:ital@0;1&family=MedievalSharp&display=swap",
      },
      {
        rel: "stylesheet",
        href: appCss,
      },
      { rel: "icon", href: "/favicon.ico", type: "image/x-icon" },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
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

function RootComponent() {
  const { queryClient } = Route.useRouteContext();
  // Auth is handled by Django JWT (see src/lib/session.ts) — no Supabase listener.

  return (
    <QueryClientProvider client={queryClient}>
      <AtmosphereProvider>
        {/* Required: nested routes render here. Removing <Outlet /> breaks all child routes. */}
        <Outlet />
        <LightingOverlay />
        <Toaster position="bottom-center" />
      </AtmosphereProvider>
    </QueryClientProvider>
  );
}
