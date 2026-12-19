import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { QueryClientProvider } from "@tanstack/react-query";
import { RouterProvider } from "@tanstack/react-router";
import { AuthKitProvider, useAuth } from "@workos-inc/authkit-react";
import { ConvexProvider } from "convex/react";
import { ConvexProviderWithAuthKit } from "@convex-dev/workos";
import "./index.css";
import { convex, createAppRouter, queryClient } from "./router";
import { reportReactError, startSentry } from "./lib/sentry";

// Installable app and offline start. Production only: in dev it would fight live reload.
if (import.meta.env.PROD && "serviceWorker" in navigator) {
  void navigator.serviceWorker.register("/sw.js");
}

const workosClientId = import.meta.env.VITE_WORKOS_CLIENT_ID;
const router = createAppRouter(Boolean(workosClientId));
startSentry(router);

const app = (
  <QueryClientProvider client={queryClient}>
    <RouterProvider router={router} />
  </QueryClientProvider>
);

createRoot(document.getElementById("root")!, {
  onUncaughtError: reportReactError,
  onCaughtError: reportReactError,
  onRecoverableError: reportReactError,
}).render(
  <StrictMode>
    {workosClientId ? (
      <AuthKitProvider
        clientId={workosClientId}
        redirectUri={import.meta.env.VITE_WORKOS_REDIRECT_URI}
        // Keep the session in localStorage everywhere. Without a WorkOS auth domain we own,
        // the session cookie sits on api.workos.com, which browsers block as third-party,
        // so every refresh signed you out on the live site. Revisit with a custom domain.
        devMode
        // After sign-in, leave /callback for the app.
        onRedirectCallback={() => void router.navigate({ to: "/", replace: true })}
      >
        <ConvexProviderWithAuthKit client={convex} useAuth={useAuth}>
          {app}
        </ConvexProviderWithAuthKit>
      </AuthKitProvider>
    ) : (
      // Before WorkOS is connected the app still runs, signed out (see AGENTS.md).
      <ConvexProvider client={convex}>{app}</ConvexProvider>
    )}
  </StrictMode>,
);
