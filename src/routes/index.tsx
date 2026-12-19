import { useEffect, useMemo } from "react";
import { convexQuery, useConvexMutation } from "@convex-dev/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useAuth } from "@workos-inc/authkit-react";
import { Authenticated, AuthLoading, Unauthenticated } from "convex/react";
import { api } from "../../convex/_generated/api";
import type { Id } from "../../convex/_generated/dataModel";
import { BowlMark } from "@/BowlMark";
import { Button } from "@/components/ui/button";
import { Today } from "@/components/today/Today";
import { habitsQuery, monthQuery } from "@/lib/queries";
import { toDate } from "@/lib/dates";
import { setSentryUser } from "@/lib/sentry";

const currentUser = convexQuery(api.users.current, {});

export const Route = createFileRoute("/")({
  // Starts the subscriptions when a link here is hovered or touched, without
  // blocking the page: auth-dependent queries wait on sign-in, so awaiting one
  // here could hold the whole page. Convex keeps them live after.
  loader: ({ context }) => {
    if (!context.authConfigured) return;
    void context.queryClient.prefetchQuery(currentUser);
    void context.queryClient.prefetchQuery(habitsQuery);
    void context.queryClient.prefetchQuery(monthQuery(toDate(new Date()).slice(0, 7)));
  },
  component: Home,
});

function Home() {
  const { authConfigured } = Route.useRouteContext();
  if (!authConfigured) return <Landing note="Sign-in isn't connected yet." />;
  return (
    <>
      <SentryUser />
      <AuthLoading>
        <Landing note="Checking your session" />
      </AuthLoading>
      <Unauthenticated>
        <Landing>
          <SignIn />
        </Landing>
      </Unauthenticated>
      <Authenticated>
        <EnsureUser />
        <Today />
      </Authenticated>
    </>
  );
}

function Landing({ note, children }: { note?: string; children?: React.ReactNode }) {
  return (
    <main className="safe-area grid h-full grid-rows-[1fr_auto_1fr] place-items-center gap-6 bg-cornflower text-white">
      <BowlMark
        size="min(42vw, 260px)"
        className="row-start-2 drop-shadow-[0_18px_30px_rgb(34_38_74/0.25)]"
      />
      <div className="row-start-3 grid justify-items-center gap-3 self-start">
        {note && <p className="text-[15px] opacity-80">{note}</p>}
        {children}
      </div>
    </main>
  );
}

function SignIn() {
  const { signIn } = useAuth();
  return (
    <Button size="touch" variant="secondary" onClick={() => void signIn()}>
      Sign in
    </Button>
  );
}

// Errors carry the WorkOS user id, so one person's trouble can be followed. Nothing else.
function SentryUser() {
  const { user } = useAuth();
  const id = user?.id ?? null;
  useEffect(() => setSentryUser(id), [id]);
  return null;
}

// Creates the user record on first sign-in. Optimistic, so the name is there at once.
function EnsureUser() {
  const { user: authUser } = useAuth();
  const ensureMutation = useConvexMutation(api.users.ensure);
  const firstName = authUser?.firstName;
  // Memoised: withOptimisticUpdate returns a new function every render.
  const ensure = useMemo(
    () =>
      ensureMutation.withOptimisticUpdate((localStore) => {
        if (localStore.getQuery(api.users.current, {}) !== null) return;
        localStore.setQuery(
          api.users.current,
          {},
          { _id: crypto.randomUUID() as Id<"users">, name: firstName ?? undefined },
        );
      }),
    [ensureMutation, firstName],
  );
  useEffect(() => {
    void ensure();
  }, [ensure]);
  return null;
}
