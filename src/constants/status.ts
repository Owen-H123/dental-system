// constants/status.ts
// Estilos y opciones de estado compartidos entre Citas, Tratamientos y la
// ficha del paciente. Antes cada página duplicaba estos mapas.

import type { AppointmentStatus } from '@/types'

export const APPOINTMENT_STATUS_OPTIONS: { value: AppointmentStatus; label: string }[] = [
  { value: 'pendiente', label: 'Pendiente' },
  { value: 'confirmada', label: 'Confirmada' },
  { value: 'atendida', label: 'Atendida' },
  { value: 'cancelada', label: 'Cancelada' },
  { value: 'no_asistio', label: 'No asistió' },
]

/** Badge (fondo + texto + borde) por estado de cita. */
export const appointmentStatusStyles: Record<string, string> = {
  confirmada: 'bg-green-50 text-green-700 border-green-200',
  pendiente: 'bg-yellow-50 text-yellow-700 border-yellow-200',
  atendida: 'bg-blue-50 text-blue-700 border-blue-200',
  cancelada: 'bg-red-50 text-red-600 border-red-200',
  no_asistio: 'bg-slate-100 text-slate-600 border-slate-200',
}

/** Punto de color por estado de cita. */
export const appointmentStatusDot: Record<string, string> = {
  confirmada: 'bg-green-500',
  pendiente: 'bg-yellow-500',
  atendida: 'bg-blue-500',
  cancelada: 'bg-red-500',
  no_asistio: 'bg-slate-400',
}

/** Estilos por estado de tratamiento (pago). */
export const treatmentStatusStyles: Record<string, { bg: string; text: string; border: string }> = {
  pagado: { bg: 'bg-green-50', text: 'text-green-700', border: 'border-green-200' },
  parcial: { bg: 'bg-blue-50', text: 'text-blue-700', border: 'border-blue-200' },
  pendiente: { bg: 'bg-yellow-50', text: 'text-yellow-700', border: 'border-yellow-200' },
  cancelado: { bg: 'bg-red-50', text: 'text-red-700', border: 'border-red-200' },
}

/** Badge unificado (citas + tratamientos) — usado en la ficha del paciente. */
export const statusBadgeStyles: Record<string, string> = {
  pagado: 'bg-green-50 text-green-700 border-green-200',
  parcial: 'bg-blue-50 text-blue-700 border-blue-200',
  pendiente: 'bg-yellow-50 text-yellow-700 border-yellow-200',
  cancelado: 'bg-red-50 text-red-600 border-red-200',
  ...appointmentStatusStyles,
}
