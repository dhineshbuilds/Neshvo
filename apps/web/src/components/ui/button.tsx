import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center whitespace-nowrap rounded-xl text-xs font-semibold ring-offset-background transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 cursor-pointer",
  {
    variants: {
      variant: {
        default:
          "bg-gradient-to-b from-[#0052FF] to-[#0040D1] text-white font-semibold border border-[#00B8FF]/30 shadow-md shadow-[#0052FF]/20 hover:from-[#00B8FF] hover:to-[#0052FF]",
        secondary:
          "bg-[#F0F6FF] border border-[#D4E3FA] text-[#0B152B] hover:bg-white hover:border-[#0052FF]/40",
        outline:
          "border border-[#D4E3FA] bg-transparent text-[#0B152B] hover:bg-[#EBF3FF] hover:border-[#0052FF]/40",
        destructive:
          "bg-rose-500/10 text-rose-300 border border-rose-500/30 hover:bg-rose-500/20",
        ghost: "hover:bg-[#EBF3FF] text-[#243B6B] hover:text-[#0052FF]",
        link: "text-[#0052FF] underline-offset-4 hover:underline",
      },
      size: {
        default: "h-10 px-4 py-2",
        sm: "h-8 rounded-lg px-3 text-[11px]",
        lg: "h-11 rounded-xl px-6 text-sm",
        icon: "h-9 w-9",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, ...props }, ref) => {
    return (
      <button
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        {...props}
      />
    );
  }
);
Button.displayName = "Button";

export { Button, buttonVariants };
