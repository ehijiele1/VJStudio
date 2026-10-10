"use client";

import { type HTMLAttributes } from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium transition-colors",
  {
    variants: {
      variant: {
        default: "border-ink-200 bg-ink-100 text-ink-600",
        accent: "border-gold-500/30 bg-gold-500/10 text-gold-400",
        success: "border-success-500/30 bg-success-500/10 text-success-500",
        danger: "border-danger-500/30 bg-danger-500/10 text-danger-500",
        info: "border-info-500/30 bg-info-500/10 text-info-500",
        muted: "border-ink-200 bg-ink-50 text-ink-500",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  },
);

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement>, VariantProps<typeof badgeVariants> {
  dot?: boolean;
}

export function Badge({ className, variant, dot, children, ...props }: BadgeProps) {
  return (
    <span className={cn(badgeVariants({ variant }), className)} {...props}>
      {dot && <span className="h-1.5 w-1.5 rounded-full bg-current" aria-hidden />}
      {children}
    </span>
  );
}
