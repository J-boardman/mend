import { createFileRoute, redirect } from "@tanstack/react-router";
import { BowlMark } from "@/BowlMark";

// WorkOS sends you back here after sign-in. AuthKit reads the code from the URL,
// then onRedirectCallback in main.tsx moves you on to the app.
export const Route = createFileRoute("/callback")({
  validateSearch: (search: Record<string, unknown>): { code?: string } => ({
    code: typeof search.code === "string" ? search.code : undefined,
  }),
  // Opened without a sign-in code (a bookmark, say): nothing to wait for.
  beforeLoad: ({ search }) => {
    if (!search.code) throw redirect({ to: "/", replace: true });
  },
  component: () => (
    <main className="safe-area grid h-full place-items-center bg-cornflower text-white">
      <div className="grid justify-items-center gap-4">
        <BowlMark size="min(30vw, 160px)" />
        <p className="text-[15px] opacity-80">Signing you in</p>
      </div>
    </main>
  ),
});
