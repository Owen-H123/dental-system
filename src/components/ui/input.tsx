import * as React from "react"

import { cn } from "@/lib/utils"

const Input = React.forwardRef<HTMLInputElement, React.ComponentProps<"input">>(
  ({ className, type, ...props }, ref) => {
    return (
      <input
        type={type}
        data-slot="input"
        ref={ref}
        className={cn(
          "h-11 w-full min-w-0 rounded-xl border border-slate-200 bg-slate-50/50 px-4 py-2 text-base shadow-sm transition-all outline-none placeholder:text-slate-400 disabled:cursor-not-allowed disabled:opacity-50 md:text-sm",
          "focus:bg-white focus:border-dental-500 focus:ring-4 focus:ring-dental-500/10",
          "aria-invalid:border-red-500 aria-invalid:ring-red-500/10",
          className
        )}
        {...props}
      />
    )
  }
)
Input.displayName = "Input"

export { Input }
