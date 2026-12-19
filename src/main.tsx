import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { AuthKitProvider, useAuth } from "@workos-inc/authkit-react";
import { ConvexProvider, ConvexReactClient } from "convex/react";
import { ConvexProviderWithAuthKit } from "@convex-dev/workos";
import "./index.css";
import App from "./App.tsx";

// Installable app and offline start. Production only: in dev it would fight live reload.
if (import.meta.env.PROD && "serviceWorker" in navigator) {
  void navigator.serviceWorker.register("/sw.js");
}

const convex = new ConvexReactClient(import.meta.env.VITE_CONVEX_URL);
const workosClientId = import.meta.env.VITE_WORKOS_CLIENT_ID;

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    {workosClientId ? (
      <AuthKitProvider
        clientId={workosClientId}
        redirectUri={import.meta.env.VITE_WORKOS_REDIRECT_URI}
        // Keep the session in localStorage everywhere. Without a WorkOS auth domain we own,
        // the session cookie sits on api.workos.com, which browsers block as third-party,
        // so every refresh signed you out on the live site. Revisit with a custom domain.
        devMode
      >
        <ConvexProviderWithAuthKit client={convex} useAuth={useAuth}>
          <App authConfigured />
        </ConvexProviderWithAuthKit>
      </AuthKitProvider>
    ) : (
      // Before WorkOS is connected the app still runs, signed out (see AGENTS.md).
      <ConvexProvider client={convex}>
        <App authConfigured={false} />
      </ConvexProvider>
    )}
  </StrictMode>,
);
