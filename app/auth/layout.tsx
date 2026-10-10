import type { ReactNode } from "react";
import { Check } from "lucide-react";

const HIGHLIGHTS = [
  "eFlier extraction with Gemini AI",
  "Branded graphics and video reels",
  "Multi-platform caption suites",
  "Content calendar and lead analytics",
];

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-dvh bg-ink-0">
      <aside className="relative hidden w-1/2 flex-col justify-between overflow-hidden border-r border-ink-200 p-10 lg:flex">
        <div
          className="pointer-events-none absolute -right-24 -top-24 h-96 w-96 rounded-full bg-gold-500/10 blur-3xl"
          aria-hidden
        />
        <div
          className="pointer-events-none absolute -bottom-32 -left-24 h-96 w-96 rounded-full bg-gold-500/5 blur-3xl"
          aria-hidden
        />
        <div className="relative flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gold-500 text-sm font-bold text-ink-0">
            VJ
          </div>
          <span className="text-sm font-semibold tracking-tight text-ink-800">
            VannieJay Content Studio
          </span>
        </div>
        <div className="relative max-w-md">
          <h2 className="text-2xl font-semibold leading-snug tracking-tight text-ink-800">
            The AI-powered operating system for real estate marketing.
          </h2>
          <ul className="mt-6 space-y-3">
            {HIGHLIGHTS.map((item) => (
              <li key={item} className="flex items-center gap-2.5 text-sm text-ink-500">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-gold-500/30 bg-gold-500/10">
                  <Check className="h-3 w-3 text-gold-400" aria-hidden />
                </span>
                {item}
              </li>
            ))}
          </ul>
        </div>
        <p className="relative text-xs text-ink-500">
          &copy; {new Date().getFullYear()} VannieJay Content Studio. All rights reserved.
        </p>
      </aside>
      <main className="flex flex-1 items-center justify-center p-6">{children}</main>
    </div>
  );
}
