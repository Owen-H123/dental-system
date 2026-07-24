import * as React from "react"
import { useState } from "react"
import {
  format, startOfMonth, endOfMonth, startOfWeek, endOfWeek,
  addDays, addMonths, subMonths, isSameMonth, isSameDay, isToday, parseISO
} from "date-fns"
import { es } from "date-fns/locale"
import { CalendarDays, ChevronLeft, ChevronRight } from "lucide-react"
import * as PopoverPrimitive from "@radix-ui/react-popover"
import { cn } from "@/lib/utils"

const DAYS = ["Do", "Lu", "Ma", "Mi", "Ju", "Vi", "Sá"]

interface DateInputProps {
  value?: string
  onChange?: (e: { target: { value: string } }) => void
  required?: boolean
  disabled?: boolean
  className?: string
  id?: string
  placeholder?: string
}

function buildCalendarDays(month: Date): Date[] {
  const start = startOfWeek(startOfMonth(month), { weekStartsOn: 0 })
  const end = endOfWeek(endOfMonth(month), { weekStartsOn: 0 })
  const days: Date[] = []
  let cur = start
  while (cur <= end) { days.push(cur); cur = addDays(cur, 1) }
  return days
}

const DateInput = React.forwardRef<HTMLButtonElement, DateInputProps>(
  ({ value, onChange, required, disabled, className, id }, ref) => {
    const [open, setOpen] = useState(false)
    const [viewMonth, setViewMonth] = useState<Date>(() =>
      value ? startOfMonth(parseISO(value)) : startOfMonth(new Date())
    )

    const selected = value ? parseISO(value) : null
    const days = buildCalendarDays(viewMonth)

    const select = (day: Date) => {
      onChange?.({ target: { value: format(day, "yyyy-MM-dd") } })
      setOpen(false)
    }

    const displayValue = selected ? format(selected, "dd/MM/yyyy") : ""

    return (
      <PopoverPrimitive.Root open={open} onOpenChange={disabled ? undefined : setOpen}>
        <PopoverPrimitive.Trigger asChild>
          <button
            ref={ref}
            id={id}
            type="button"
            disabled={disabled}
            aria-required={required}
            className={cn(
              "h-11 w-full flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50/50 px-4 text-sm font-medium shadow-sm transition-all outline-none",
              "hover:bg-white hover:border-slate-300",
              open && "bg-white border-dental-500 ring-4 ring-dental-500/10",
              !displayValue && "text-slate-400",
              displayValue && "text-slate-700",
              "disabled:cursor-not-allowed disabled:opacity-50",
              className
            )}
          >
            <span>{displayValue || "dd/mm/aaaa"}</span>
            <CalendarDays
              size={17}
              className={cn(
                "shrink-0 transition-colors",
                open ? "text-dental-500" : "text-slate-400"
              )}
            />
          </button>
        </PopoverPrimitive.Trigger>

        <PopoverPrimitive.Portal>
          <PopoverPrimitive.Content
            align="start"
            sideOffset={6}
            className="z-50 w-[290px] rounded-2xl border border-slate-200 bg-white shadow-xl shadow-slate-200/60 outline-none data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95 data-[side=bottom]:slide-in-from-top-2"
          >
            {/* Header navegación */}
            <div className="flex items-center justify-between px-4 pt-4 pb-3 border-b border-slate-100">
              <button
                type="button"
                onClick={() => setViewMonth(m => subMonths(m, 1))}
                className="w-8 h-8 flex items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition-colors"
              >
                <ChevronLeft size={16} />
              </button>
              <span className="text-sm font-bold text-slate-800 capitalize">
                {format(viewMonth, "MMMM yyyy", { locale: es })}
              </span>
              <button
                type="button"
                onClick={() => setViewMonth(m => addMonths(m, 1))}
                className="w-8 h-8 flex items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition-colors"
              >
                <ChevronRight size={16} />
              </button>
            </div>

            {/* Grilla de días */}
            <div className="p-3">
              {/* Encabezado días semana */}
              <div className="grid grid-cols-7 mb-1">
                {DAYS.map(d => (
                  <div key={d} className="h-8 flex items-center justify-center text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                    {d}
                  </div>
                ))}
              </div>

              {/* Días */}
              <div className="grid grid-cols-7 gap-y-0.5">
                {days.map((day, i) => {
                  const isSelected = selected ? isSameDay(day, selected) : false
                  const isCurrentDay = isToday(day)
                  const isOtherMonth = !isSameMonth(day, viewMonth)

                  return (
                    <button
                      key={i}
                      type="button"
                      onClick={() => select(day)}
                      className={cn(
                        "h-9 w-full flex items-center justify-center rounded-lg text-sm font-medium transition-all",
                        isOtherMonth && "text-slate-300",
                        !isOtherMonth && !isSelected && !isCurrentDay && "text-slate-700 hover:bg-dental-50 hover:text-dental-600",
                        isCurrentDay && !isSelected && "text-dental-600 font-bold ring-1 ring-inset ring-dental-200",
                        isSelected && "bg-dental-600 text-white font-bold shadow-sm shadow-dental-600/30 hover:bg-dental-700",
                      )}
                    >
                      {format(day, "d")}
                    </button>
                  )
                })}
              </div>
            </div>

            {/* Footer — Hoy */}
            <div className="px-3 pb-3 flex justify-between items-center border-t border-slate-100 pt-2.5">
              {selected && (
                <button
                  type="button"
                  onClick={() => onChange?.({ target: { value: "" } })}
                  className="text-xs font-semibold text-slate-400 hover:text-red-500 transition-colors px-2 py-1 rounded-lg hover:bg-red-50"
                >
                  Borrar
                </button>
              )}
              <button
                type="button"
                onClick={() => { select(new Date()); setViewMonth(startOfMonth(new Date())) }}
                className="ml-auto text-xs font-semibold text-dental-600 hover:text-dental-700 transition-colors px-2 py-1 rounded-lg hover:bg-dental-50"
              >
                Hoy
              </button>
            </div>
          </PopoverPrimitive.Content>
        </PopoverPrimitive.Portal>
      </PopoverPrimitive.Root>
    )
  }
)
DateInput.displayName = "DateInput"

export { DateInput }
