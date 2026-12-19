import { useEffect } from "react";
import { Authenticated, AuthLoading, Unauthenticated, useMutation, useQuery } from "convex/react";
import { useAuth } from "@workos-inc/authkit-react";
import { api } from "../convex/_generated/api";
import { BowlMark } from "./BowlMark.tsx";

export default function App({ authConfigured }: { authConfigured: boolean }) {
  return (
    <main className="landing">
      <BowlMark size="min(42vw, 260px)" />
      <div className="account">
        {authConfigured ? (
          <>
            <AuthLoading>
              <p className="quiet">Checking your session</p>
            </AuthLoading>
            <Unauthenticated>
              <SignIn />
            </Unauthenticated>
            <Authenticated>
              <SignedIn />
            </Authenticated>
          </>
        ) : (
          <p className="quiet">Sign-in isn't connected yet.</p>
        )}
      </div>
    </main>
  );
}

function SignIn() {
  const { signIn } = useAuth();
  return (
    <button type="button" className="btn" onClick={() => void signIn()}>
      Sign in
    </button>
  );
}

function SignedIn() {
  const { signOut } = useAuth();
  const ensure = useMutation(api.users.ensure);
  const user = useQuery(api.users.current);

  useEffect(() => {
    void ensure();
  }, [ensure]);

  return (
    <>
      <p className="hello">{user?.name ? `Hello, ${user.name}` : "Hello"}</p>
      <button type="button" className="btn ghost" onClick={() => signOut()}>
        Sign out
      </button>
    </>
  );
}
