"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { FlaskConical } from "lucide-react";
import { useAuth } from "@/lib/store/AuthContext";
import { useToast } from "@/components/ui/toast";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Field";
import { Card, CardDescription, CardTitle } from "@/components/ui/Card";
import { GoogleMark } from "@/components/auth/GoogleMark";

export function SignInForm() {
  const { status, mode, signIn, signInWithGoogle } = useAuth();
  const { toast } = useToast();
  const router = useRouter();
  const params = useSearchParams();
  const next = params.get("next");

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState<"none" | "email" | "google">("none");

  const redirect = useCallback(() => {
    router.replace(next && next.startsWith("/") ? next : "/");
  }, [next, router]);

  useEffect(() => {
    if (status === "authenticated") router.replace("/");
  }, [status, router]);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setBusy("email");
    try {
      await signIn(email, password);
      toast("success", "Welcome back");
      redirect();
    } catch (err) {
      toast("error", "Sign in failed", err instanceof Error ? err.message : undefined);
    } finally {
      setBusy("none");
    }
  }

  async function onGoogle() {
    setBusy("google");
    try {
      await signInWithGoogle();
      toast("success", "Signed in with Google");
      redirect();
    } catch (err) {
      toast("error", "Sign in failed", err instanceof Error ? err.message : undefined);
    } finally {
      setBusy("none");
    }
  }

  return (
    <Card className="w-full max-w-sm p-8">
      <div className="mb-6 flex flex-col items-center gap-3 text-center">
        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-gold-500 text-sm font-bold text-ink-0">
          VJ
        </div>
        <div>
          <CardTitle className="text-xl">Welcome back</CardTitle>
          <CardDescription>Sign in to your VannieJay Content Studio workspace.</CardDescription>
        </div>
        {mode === "demo" && (
          <span className="inline-flex items-center gap-1.5 rounded-full border border-info-500/30 bg-info-500/10 px-2.5 py-1 text-xs font-medium text-info-500">
            <FlaskConical className="h-3.5 w-3.5" aria-hidden />
            Demo mode — no Firebase configured
          </span>
        )}
      </div>

      <form onSubmit={onSubmit} className="grid gap-4">
        <Input
          label="Email"
          type="email"
          autoComplete="email"
          placeholder="you@example.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />
        <Input
          label="Password"
          type="password"
          autoComplete="current-password"
          placeholder="••••••••"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
        />
        <Button type="submit" className="w-full" loading={busy === "email"} disabled={busy !== "none"}>
          Sign in
        </Button>
      </form>

      {mode === "demo" && (
        <p className="mt-3 text-center text-xs text-ink-500">
          Demo mode: any email and password will work.
        </p>
      )}

      <div className="my-5 flex items-center gap-3 text-xs text-ink-500">
        <span className="h-px flex-1 bg-ink-200" />
        or
        <span className="h-px flex-1 bg-ink-200" />
      </div>

      <Button
        type="button"
        variant="secondary"
        className="w-full"
        onClick={onGoogle}
        loading={busy === "google"}
        disabled={busy !== "none"}
      >
        {busy !== "google" && <GoogleMark />}
        Continue with Google
      </Button>

      <p className="mt-6 text-center text-sm text-ink-500">
        No account yet?{" "}
        <Link
          href="/auth/signup"
          className="focus-ring rounded-sm font-medium text-gold-400 hover:text-gold-300"
        >
          Create one
        </Link>
      </p>
    </Card>
  );
}
