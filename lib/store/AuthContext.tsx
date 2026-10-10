"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
  GoogleAuthProvider,
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut as firebaseSignOut,
  updateProfile,
  type User as FirebaseUser,
} from "firebase/auth";
import { getAuthClient } from "@/lib/firebase/client";
import { isFirebaseConfigured } from "@/lib/firebase/config";
import { uid } from "@/lib/utils";

export type AuthStatus = "loading" | "authenticated" | "unauthenticated";
export type AuthMode = "firebase" | "demo";

export interface AuthUser {
  uid: string;
  email: string;
  name: string | null;
}

interface AuthContextValue {
  user: AuthUser | null;
  status: AuthStatus;
  mode: AuthMode;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (email: string, password: string, name: string) => Promise<void>;
  signInWithGoogle: () => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

const DEMO_USER_KEY = "vanniejay_demo_user";

function toAuthUser(u: FirebaseUser): AuthUser {
  return { uid: u.uid, email: u.email ?? "", name: u.displayName };
}

function demoUserFromStorage(): AuthUser | null {
  try {
    const raw = window.localStorage.getItem(DEMO_USER_KEY);
    return raw ? (JSON.parse(raw) as AuthUser) : null;
  } catch {
    return null;
  }
}

function errorMessage(err: unknown): string {
  if (err && typeof err === "object" && "code" in err) {
    const code = (err as { code: string }).code;
    const map: Record<string, string> = {
      "auth/invalid-credential": "Invalid email or password.",
      "auth/user-not-found": "No account found with this email.",
      "auth/wrong-password": "Incorrect password.",
      "auth/email-already-in-use": "An account with this email already exists.",
      "auth/weak-password": "Password must be at least 6 characters.",
      "auth/invalid-email": "Enter a valid email address.",
      "auth/operation-not-allowed": "This sign-in method is not enabled.",
      "auth/popup-closed-by-user": "Sign-in window was closed.",
      "auth/unauthorized-domain": "This domain is not authorized for sign-in.",
    };
    return map[code] ?? "Authentication failed. Please try again.";
  }
  return "Authentication failed. Please try again.";
}

function simulateLatency(ms = 450) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const mode: AuthMode = isFirebaseConfigured() ? "firebase" : "demo";

  const [user, setUser] = useState<AuthUser | null>(() => {
    if (typeof window === "undefined" || mode === "firebase") return null;
    return demoUserFromStorage();
  });
  const [status, setStatus] = useState<AuthStatus>(() => {
    if (mode === "demo") return user ? "authenticated" : "unauthenticated";
    return "loading";
  });

  useEffect(() => {
    if (mode === "demo") return;
    let active = true;
    const auth = getAuthClient();
    const unsub = onAuthStateChanged(auth, (fbUser) => {
      if (!active) return;
      setUser(fbUser ? toAuthUser(fbUser) : null);
      setStatus(fbUser ? "authenticated" : "unauthenticated");
    });
    return () => {
      active = false;
      unsub();
    };
  }, [mode]);

  const persistDemoUser = useCallback((next: AuthUser) => {
    try {
      window.localStorage.setItem(DEMO_USER_KEY, JSON.stringify(next));
    } catch {
      /* storage unavailable — keep in-memory session */
    }
  }, []);

  const signIn = useCallback(
    async (email: string, password: string) => {
      const normalized = email.trim().toLowerCase();
      if (mode === "demo") {
        await simulateLatency();
        if (!normalized || !password) throw new Error("Enter your email and password.");
        const existing = demoUserFromStorage();
        if (existing && existing.email === normalized) {
          setUser(existing);
          setStatus("authenticated");
          return;
        }
        const demo: AuthUser = {
          uid: uid(),
          email: normalized,
          name: normalized.split("@")[0] || "Demo User",
        };
        setUser(demo);
        setStatus("authenticated");
        persistDemoUser(demo);
        return;
      }
      try {
        const cred = await signInWithEmailAndPassword(getAuthClient(), normalized, password);
        setUser(toAuthUser(cred.user));
      } catch (err) {
        throw new Error(errorMessage(err));
      }
    },
    [mode, persistDemoUser],
  );

  const signUp = useCallback(
    async (email: string, password: string, name: string) => {
      const normalized = email.trim().toLowerCase();
      if (mode === "demo") {
        await simulateLatency();
        const demo: AuthUser = {
          uid: uid(),
          email: normalized,
          name: name.trim() || normalized.split("@")[0] || "Demo User",
        };
        setUser(demo);
        setStatus("authenticated");
        persistDemoUser(demo);
        return;
      }
      try {
        const auth = getAuthClient();
        const cred = await createUserWithEmailAndPassword(auth, normalized, password);
        if (name.trim()) await updateProfile(cred.user, { displayName: name.trim() });
        setUser({ uid: cred.user.uid, email: cred.user.email ?? normalized, name: name.trim() || null });
      } catch (err) {
        throw new Error(errorMessage(err));
      }
    },
    [mode, persistDemoUser],
  );

  const signInWithGoogle = useCallback(async () => {
    if (mode === "demo") {
      await simulateLatency();
      const demo: AuthUser = { uid: uid(), email: "demo@vanniejay.studio", name: "Demo User" };
      setUser(demo);
      setStatus("authenticated");
      persistDemoUser(demo);
      return;
    }
    try {
      const cred = await signInWithPopup(getAuthClient(), new GoogleAuthProvider());
      setUser(toAuthUser(cred.user));
    } catch (err) {
      throw new Error(errorMessage(err));
    }
  }, [mode, persistDemoUser]);

  const signOut = useCallback(async () => {
    if (mode === "demo") {
      setUser(null);
      setStatus("unauthenticated");
      try {
        window.localStorage.removeItem(DEMO_USER_KEY);
      } catch {
        /* ignore */
      }
      return;
    }
    try {
      await firebaseSignOut(getAuthClient());
    } catch (err) {
      throw new Error(errorMessage(err));
    }
  }, [mode]);

  const value = useMemo(
    () => ({ user, status, mode, signIn, signUp, signInWithGoogle, signOut }),
    [user, status, mode, signIn, signUp, signInWithGoogle, signOut],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
