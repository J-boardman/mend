import { ConvexQueryClient } from "@convex-dev/react-query";
import { QueryClient } from "@tanstack/react-query";
import { createRouter } from "@tanstack/react-router";
import { ConvexReactClient } from "convex/react";
import { routeTree } from "./routeTree.gen";

export type RouterContext = {
  queryClient: QueryClient;
  authConfigured: boolean;
};

export const convex = new ConvexReactClient(import.meta.env.VITE_CONVEX_URL);

// TanStack Query holds Convex query results, so route loaders can fetch them
// before a page renders. Convex keeps them live; nothing ever goes stale.
const convexQueryClient = new ConvexQueryClient(convex);
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      queryKeyHashFn: convexQueryClient.hashFn(),
      queryFn: convexQueryClient.queryFn(),
    },
  },
});
convexQueryClient.connect(queryClient);

export function createAppRouter(authConfigured: boolean) {
  return createRouter({
    routeTree,
    context: { queryClient, authConfigured },
    // Run a route's loader when its link is hovered or touched, so the page opens
    // with its data. Links can opt into preloading when visible: preload="viewport".
    defaultPreload: "intent",
    // TanStack Query owns caching; the router always asks it.
    defaultPreloadStaleTime: 0,
    scrollRestoration: true,
  });
}

declare module "@tanstack/react-router" {
  interface Register {
    router: ReturnType<typeof createAppRouter>;
  }
}
