import { useEffect, useMemo } from "react";
import { convexQuery, useConvexMutation } from "@convex-dev/react-query";
import { useQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useAuth } from "@workos-inc/authkit-react";
import { Authenticated, AuthLoading, Unauthenticated } from "convex/react";
import { api } from "../../convex/_generated/api";
import type { Id } from "../../convex/_generated/dataModel";
import { BowlMark } from "@/BowlMark";
import { Button } from "@/components/ui/button";

const currentUser = convexQuery(api.users.current, {});

export const Route = createFileRoute("/")({
  // Starts the subscription when a link here is hovered or touched, without
  // blocking the page: auth-dependent queries wait on sign-in, so awaiting one
  // here could hold the whole page. Convex keeps it live after.
  loader: ({ context }) => {
    if (context.authConfigured) void context.queryClient.prefetchQuery(currentUser);
  },
  component: Landing,
});

function Landing() {
  const { authConfigured } = Route.useRouteContext();
  return (
    <main className="safe-area grid h-full grid-rows-[1fr_auto_1fr] place-items-center gap-6 bg-cornflower text-white">
      <BowlMark
        size="min(42vw, 260px)"
        className="row-start-2 drop-shadow-[0_18px_30px_rgb(34_38_74/0.25)]"
      />
      <div className="row-start-3 grid justify-items-center gap-3 self-start">
        {authConfigured ? (
          <>
            <AuthLoading>
              <p className="text-[15px] opacity-80">Checking your session</p>
            </AuthLoading>
            <Unauthenticated>
              <SignIn />
            </Unauthenticated>
            <Authenticated>
              <SignedIn />
            </Authenticated>
          </>
        ) : (
          <p className="text-[15px] opacity-80">Sign-in isn't connected yet.</p>
        )}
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

function SignedIn() {
  const { signOut, user: authUser } = useAuth();
  const { data: user } = useQuery(currentUser);

  // Optimistic: greet by name at once, before the user record is written.
  // Memoised: withOptimisticUpdate returns a new function every render.
  const ensureMutation = useConvexMutation(api.users.ensure);
  const firstName = authUser?.firstName;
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

  return (
    <>
      <p className="m-0 font-heading text-[28px] leading-tight">
        {user?.name ? `Hello, ${user.name}` : "Hello"}
      </p>
      <Button
        size="touch"
        variant="outline"
        className="border-white/60 bg-transparent text-white hover:bg-white/10 hover:text-white"
        onClick={() => signOut()}
      >
        Sign out
      </Button>
    </>
  );
}
