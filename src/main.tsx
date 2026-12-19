import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { AuthKitProvider, useAuth } from "@workos-inc/authkit-react";
import { ConvexProvider, ConvexReactClient } from "convex/react";
import { ConvexProviderWithAuthKit } from "@convex-dev/workos";
import "./index.css";
import App from "./App.tsx";

const convex = new ConvexReactClient(import.meta.env.VITE_CONVEX_URL);
const workosClientId = import.meta.env.VITE_WORKOS_CLIENT_ID;

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    {workosClientId ? (
      <AuthKitProvider
        clientId={workosClientId}
        redirectUri={import.meta.env.VITE_WORKOS_REDIRECT_URI}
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
