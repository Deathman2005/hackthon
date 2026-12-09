"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "ghost" | "danger";
  size?: "sm" | "md";
}

const VARIANT_CLASSES: Record<NonNullable<ButtonProps["variant"]>, string> = {
  primary:
    "bg-[#245C50] text-white border border-[#245C50] hover:bg-[#1B473E] hover:border-[#1B473E] disabled:bg-[#93ADA7] disabled:border-[#93ADA7]",
  secondary:
    "bg-white text-[#18212B] border border-[#D4DAE3] hover:bg-[#F7F8FA] hover:border-[#BFC7D4] disabled:text-[#98A2B3] disabled:bg-[#F9FAFB]",
  ghost:
    "bg-transparent text-[#475467] border border-transparent hover:bg-[#EEF1F5] hover:text-[#18212B] disabled:text-[#98A2B3]",
  danger:
    "bg-[#FDF0F0] text-[#992B2B] border border-[#EABDBD] hover:bg-[#FBE2E2] disabled:opacity-60",
};

const SIZE_CLASSES: Record<NonNullable<ButtonProps["size"]>, string> = {
  sm: "h-8 px-2.5 text-xs gap-1.5",
  md: "h-9 px-3.5 text-sm gap-2",
};

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = "secondary", size = "md", type = "button", ...props }, ref) => {
    return (
      <button
        ref={ref}
        type={type}
        className={cn(
          "inline-flex items-center justify-center rounded-md font-medium transition-colors cursor-pointer disabled:cursor-not-allowed whitespace-nowrap select-none",
          VARIANT_CLASSES[variant],
          SIZE_CLASSES[size],
          className,
        )}
        {...props}
      />
    );
  },
);

Button.displayName = "Button";
