import * as React from "react"
import { motion } from "framer-motion"
import { Card, CardContent } from "./card"

interface StatCardProps {
  icon: React.ReactNode
  label: string
  value: string
  /** Nota secundaria bajo el valor (ej. "Últ. 7 días"). */
  note?: string
  /** Clases del recuadro del ícono (ej. "bg-blue-50 text-blue-600 border-blue-100"). */
  boxClass?: string
  /** Clases extra para el valor (ej. "text-red-600"). */
  valueClass?: string
  onClick?: () => void
}

/**
 * Tarjeta de métrica compacta — mismo diseño en Dashboard, Reportes y Cobranzas.
 */
export function StatCard({ icon, label, value, note, boxClass, valueClass, onClick }: StatCardProps) {
  return (
    <motion.div whileHover={{ y: -2 }} transition={{ type: "spring", damping: 20 }}>
      <Card
        onClick={onClick}
        className={`border border-slate-100 shadow-sm hover:shadow-md hover:border-slate-200 transition-all bg-white rounded-2xl ${onClick ? "cursor-pointer" : ""}`}
      >
        <CardContent className="p-4">
          <div className="flex items-center gap-3">
            <div className={`p-2.5 rounded-xl border shrink-0 ${boxClass ?? "bg-blue-50 text-blue-600 border-blue-100/50"}`}>
              {icon}
            </div>
            <div className="min-w-0">
              <p className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">{label}</p>
              <p className={`text-xl font-bold tracking-tight truncate leading-tight ${valueClass ?? "text-slate-900"}`}>{value}</p>
              {note && <p className="text-[11px] font-medium text-slate-400">{note}</p>}
            </div>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  )
}
