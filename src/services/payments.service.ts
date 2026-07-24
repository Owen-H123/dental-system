// services/payments.service.ts
// Historial de pagos y cobros.

import { supabase } from '@/lib/supabase'
import type { Treatment } from '@/types'

export interface PaymentInput {
  amount: number
  date: string
  note: string
}

/**
 * Registra un pago: inserta en payment_history y actualiza el tratamiento.
 * remaining_amount es columna GENERATED — la calcula la BD, no se escribe.
 */
export async function registerPayment(
  userId: string | undefined,
  treatment: Treatment,
  input: PaymentInput,
): Promise<{ error?: string }> {
  if (!userId) return { error: 'Sesión no válida' }

  const { error: err1 } = await supabase.from('payment_history').insert([{
    treatment_id: treatment.id,
    amount: input.amount,
    date: input.date,
    note: input.note,
    user_id: userId,
  }])
  if (err1) return { error: err1.message }

  const newPaid = treatment.paid_amount + input.amount
  const newStatus = treatment.total_amount - newPaid <= 0 ? 'pagado' : 'parcial'
  const { error: err2 } = await supabase.from('treatments')
    .update({ paid_amount: newPaid, status: newStatus })
    .eq('id', treatment.id).eq('user_id', userId)
  return err2 ? { error: err2.message } : {}
}

/** Total cobrado en el mes actual. */
export async function getMonthCollected(userId: string | undefined): Promise<number> {
  if (!userId) return 0
  const monthStart = new Date()
  monthStart.setDate(1)
  const { data } = await supabase
    .from('payment_history')
    .select('amount')
    .eq('user_id', userId)
    .gte('date', monthStart.toISOString().split('T')[0])
  return (data ?? []).reduce((acc: number, p: { amount: number }) => acc + Number(p.amount), 0)
}

/** Pagos desde una fecha (para gráficos de ingresos). */
export async function listPaymentsSince(
  userId: string | undefined,
  sinceDate: string,
): Promise<{ amount: number; date: string }[]> {
  if (!userId) return []
  const { data } = await supabase
    .from('payment_history')
    .select('amount, date')
    .eq('user_id', userId)
    .gte('date', sinceDate)
  return (data as { amount: number; date: string }[]) ?? []
}
