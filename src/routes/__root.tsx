import {
  Outlet,
  createRootRouteWithContext,
  type ErrorComponentProps,
} from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import type { RouterContext } from "@/router";

export const Route = createRootRouteWithContext<RouterContext>()({
  component: Outlet,
  // React's onCaughtError has already sent the error to Sentry; this is what the person sees.
  errorComponent: Oops,
});

function Oops({ reset }: ErrorComponentProps) {
  return (
    <main className="safe-area grid h-full place-items-center bg-background p-8 text-center text-foreground">
      <div className="grid max-w-[30ch] justify-items-center gap-4">
        <h1 className="font-heading text-2xl">Something went wrong</h1>
        <p className="text-[15px] text-muted-foreground">
          Your habits and check-ins are safe. We've been told, and we're looking into it.
        </p>
        <Button size="touch" onClick={() => (reset(), location.reload())}>
          Try again
        </Button>
      </div>
    </main>
  );
}
