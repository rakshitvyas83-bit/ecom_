"use client";

import { AppwriteException, type Models } from "appwrite";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { account } from "@/lib/appwrite";
import { useAuth } from "@/context/AuthContext";
import { GoogleIcon } from "@/components/auth/GoogleIcon";
import { getOAuthReturnPath } from "@/lib/auth-redirect";

type AppUser = Models.User<Models.Preferences>;

const panelClass =
  "w-full max-w-md rounded-[2rem] border border-forest/10 bg-pearl/85 p-8 shadow-luxury";

export function GoogleOAuthAuthPage() {
  const { loginWithGoogle } = useAuth();
  const [checking, setChecking] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [returnTo, setReturnTo] = useState("/");

  useEffect(() => {
    let active = true;
    const requestedReturn = new URL(window.location.href).searchParams.get("next");
    setReturnTo(getOAuthReturnPath(requestedReturn));

    const checkSession = async () => {
      try {
        await account.get();
        window.location.replace("/dashboard");
      } catch (err: unknown) {
        if (active) {
          setChecking(false);
          if (!(err instanceof AppwriteException) || err.code !== 401) {
            setError("We couldn't verify your sign-in status. You can still try signing in.");
          }
        }
      }
    };

    void checkSession();
    return () => {
      active = false;
    };
  }, []);

  const onSignIn = async () => {
    setError("");
    setSubmitting(true);
    try {
      await loginWithGoogle(returnTo);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Google sign-in could not be started.");
      setSubmitting(false);
    }
  };

  if (checking) {
    return (
      <main className="flex min-h-[60vh] items-center justify-center px-6 py-20" aria-busy="true">
        <p className="text-sm text-forest/65">Checking your sign-in status...</p>
      </main>
    );
  }

  return (
    <main className="flex min-h-[65vh] items-center justify-center px-6 py-20">
      <section className={panelClass}>
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-moss">Kota Karigari</p>
        <h1 className="mt-4 font-serif text-4xl text-forest">Welcome</h1>
        <p className="mt-3 text-sm leading-6 text-forest/65">
          Sign in to continue to your account.
        </p>
        {error && <p className="mt-5 text-sm text-rose" role="alert">{error}</p>}
        <button
          type="button"
          onClick={onSignIn}
          disabled={submitting}
          className="mt-7 inline-flex min-h-14 w-full items-center justify-center gap-3 rounded-full bg-forest px-6 font-semibold text-pearl shadow-silk transition hover:bg-[#421d29] disabled:cursor-not-allowed disabled:opacity-60"
        >
          <GoogleIcon />
          {submitting ? "Connecting..." : "Sign in with Google"}
        </button>
      </section>
    </main>
  );
}

export function GoogleOAuthSuccessPage() {
  const started = useRef(false);
  const [error, setError] = useState("");
  const [returnTo, setReturnTo] = useState("/");

  useEffect(() => {
    if (started.current) return;
    started.current = true;

    const createSession = async () => {
      try {
        const url = new URL(window.location.href);
        const secret = url.searchParams.get("secret");
        const userId = url.searchParams.get("userId");
        const next = getOAuthReturnPath(url.searchParams.get("next"));
        setReturnTo(next);
        if (!secret || !userId) throw new Error("Missing OAuth credentials.");

        await account.createSession({ userId, secret });
        window.location.assign(next);
      } catch (err: unknown) {
        setError(err instanceof Error ? err.message : "Google sign-in could not be completed.");
      }
    };

    void createSession();
  }, []);

  return (
    <main className="flex min-h-[60vh] items-center justify-center px-6 py-20">
      <section className={panelClass} aria-live="polite">
        {error ? (
          <>
            <h1 className="font-serif text-3xl text-forest">Sign-in couldn&apos;t be completed</h1>
            <p className="mt-4 text-sm text-rose" role="alert">{error}</p>
            <Link href={`/auth?next=${encodeURIComponent(returnTo)}`} className="mt-7 inline-flex min-h-11 items-center rounded-full bg-forest px-6 text-sm font-medium text-pearl">
              Back to sign in
            </Link>
          </>
        ) : (
          <p className="text-sm text-forest/65" aria-busy="true">Finishing your sign-in...</p>
        )}
      </section>
    </main>
  );
}

export function GoogleOAuthFailurePage() {
  const [returnTo, setReturnTo] = useState("/");

  useEffect(() => {
    const next = new URL(window.location.href).searchParams.get("next");
    setReturnTo(getOAuthReturnPath(next));
  }, []);

  return (
    <main className="flex min-h-[60vh] items-center justify-center px-6 py-20">
      <section className={panelClass}>
        <h1 className="font-serif text-3xl text-forest">Google sign-in failed</h1>
        <p className="mt-4 text-sm leading-6 text-forest/65">
          We couldn&apos;t complete your sign-in. Please try again.
        </p>
        <Link href={`/auth?next=${encodeURIComponent(returnTo)}`} className="mt-7 inline-flex min-h-11 items-center rounded-full bg-forest px-6 text-sm font-medium text-pearl transition hover:bg-[#421d29]">
          Back to sign in
        </Link>
      </section>
    </main>
  );
}

export function GoogleOAuthDashboardPage() {
  const [user, setUser] = useState<AppUser | null>(null);
  const [checking, setChecking] = useState(true);
  const [signingOut, setSigningOut] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    const checkSession = async () => {
      try {
        const currentUser = await account.get();
        if (active) setUser(currentUser);
      } catch {
        window.location.replace("/auth");
      } finally {
        if (active) setChecking(false);
      }
    };

    void checkSession();
    return () => {
      active = false;
    };
  }, []);

  const onSignOut = async () => {
    setError("");
    setSigningOut(true);
    try {
      await account.deleteSession({ sessionId: "current" });
      window.location.assign("/auth");
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Sign out could not be completed.");
      setSigningOut(false);
    }
  };

  if (checking || !user) {
    return (
      <main className="flex min-h-[60vh] items-center justify-center px-6 py-20" aria-busy="true">
        <p className="text-sm text-forest/65">Loading your dashboard...</p>
      </main>
    );
  }

  return (
    <main className="flex min-h-[65vh] items-center justify-center px-6 py-20">
      <section className={panelClass}>
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-moss">Your account</p>
        <h1 className="mt-4 font-serif text-4xl text-forest">
          Hello, {user.name || user.email}
        </h1>
        <p className="mt-3 text-sm text-forest/65">{user.email}</p>
        {error && <p className="mt-5 text-sm text-rose" role="alert">{error}</p>}
        <button
          type="button"
          onClick={onSignOut}
          disabled={signingOut}
          className="mt-7 inline-flex min-h-11 items-center justify-center rounded-full border border-forest/20 px-6 text-sm font-medium text-forest transition hover:border-gold disabled:opacity-60"
        >
          {signingOut ? "Signing out..." : "Sign out"}
        </button>
      </section>
    </main>
  );
}
