import * as Sentry from "@sentry/react";
import type { AnyRouter } from "@tanstack/react-router";

// Errors and page timings from the live app. Off until VITE_SENTRY_DSN is set, and off
// in dev unless VITE_SENTRY_DEV=1, so local mistakes don't fill the inbox.
const dsn = import.meta.env.VITE_SENTRY_DSN as string | undefined;

export function startSentry(router: AnyRouter) {
  if (!dsn) return;
  Sentry.init({
    dsn,
    environment: import.meta.env.MODE,
    enabled: import.meta.env.PROD || import.meta.env.VITE_SENTRY_DEV === "1",
    // Names each page load and navigation by its route, e.g. "/".
    integrations: [Sentry.tanstackRouterBrowserTracingIntegration(router)],
    tracesSampleRate: import.meta.env.PROD ? 0.2 : 1,
    // Habits are personal: no automatic user details, cookies, headers, query strings or
    // request bodies, and no session replay. The only user field is the id we set below.
    dataCollection: {
      userInfo: false,
      cookies: false,
      httpHeaders: false,
      httpBodies: [],
      urlQueryParams: false,
    },
  });
}

// React 19 reports errors through createRoot's options; this sends them to Sentry.
export const reportReactError = Sentry.reactErrorHandler();

// Ties errors to a signed-in person by their WorkOS id only: never a name or email.
export function setSentryUser(id: string | null) {
  Sentry.setUser(id ? { id } : null);
}
