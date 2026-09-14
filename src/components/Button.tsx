import Link from "next/link";
import type { ButtonHTMLAttributes } from "react";

type Variant = "primary" | "secondary" | "ghost" | "danger";

const variantClass: Record<Variant, string> = {
  primary:
    "bg-(--color-primary) text-white hover:bg-(--color-primary-dark) active:bg-(--color-primary-dark)",
  secondary:
    "bg-white text-(--color-primary-dark) border-2 border-(--color-primary) hover:bg-(--color-primary-soft)",
  ghost: "bg-transparent text-(--color-text-soft) hover:bg-black/5",
  danger: "bg-(--color-alert-red) text-white hover:brightness-95",
};

const baseClass =
  "inline-flex items-center justify-center gap-2 rounded-2xl font-bold px-6 py-4 text-lg min-h-14 transition-colors disabled:opacity-40 disabled:pointer-events-none";

export function Button({
  variant = "primary",
  className = "",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant }) {
  return (
    <button
      className={`${baseClass} ${variantClass[variant]} ${className}`}
      {...props}
    />
  );
}

export function LinkButton({
  href,
  variant = "primary",
  className = "",
  children,
}: {
  href: string;
  variant?: Variant;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <Link href={href} className={`${baseClass} ${variantClass[variant]} ${className}`}>
      {children}
    </Link>
  );
}
