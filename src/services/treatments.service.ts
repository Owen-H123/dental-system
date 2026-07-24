// services/treatments.service.ts
// Acceso a datos de tratamientos y deudas (tratamientos con saldo pendiente).

import { supabase } from '@/lib/supabase'
import { IS_DEV_MODE, DEV_KEYS, devGet, devSave } from '@/lib/devStore'
import type { Treatment, CreateTreatmentInput } from '@/types'

/** Todos los tratamientos con datos del paciente, más recientes primero. */
export async function listTreatments(userId: string | undefined): Promise<Treatment[]> {
  if (IS_DEV_MODE) {
    const pts = devGet<{ id: string; nombre: string; apellido: string; status?: string }>(DEV_KEYS.patients)
      .filter(p => p.status !== 'inactive')
    return devGet<Treatment>(DEV_KEYS.treatments).map(t => {
      const p = pts.find(x => x.id === t.patient_id)
      return { ...t, patients: p ? { nombre: p.nombre, apellido: p.apellido } : undefined }
    })
  }
  if (!userId) return []
  const { data } = await supabase
    .from('treatments')
    .select('*, patients(nombre, apellido)')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
  return (data as Treatment[]) ?? []
}

/** Tratamientos con saldo pendiente (cobranzas). */
export async function listDebts(userId: string | undefined): Promise<Treatment[]> {
  if (!userId) return []
  const { data } = await supabase
    .from('treatments')
    .select('*, patients(nombre, apellido, telefono)')
    .eq('user_id', userId)
    .gt('remaining_amount', 0)
    .order('created_at', { ascending: false })
  return (data as Treatment[]) ?? []
}

/** Tratamientos de un paciente (ficha). */
export async function listPatientTreatments(
  userId: string | undefined,
  patientId: string,
): Promise<Treatment[]> {
  if (IS_DEV_MODE) {
    return devGet<Treatment>(DEV_KEYS.treatments).filter(t => t.patient_id === patientId)
  }
  if (!userId) return []
  const { data } = await supabase
    .from('treatments')
    .select('id, title, status, total_amount, paid_amount, remaining_amount, created_at')
    .eq('user_id', userId)
    .eq('patient_id', patientId)
    .order('created_at', { ascending: false })
  return (data as Treatment[]) ?? []
}

export async function createTreatment(
  userId: string | undefined,
  input: CreateTreatmentInput,
): Promise<{ error?: string }> {
  if (IS_DEV_MODE) {
    const newTreatment = {
      id: crypto.randomUUID(),
      ...input,
      description: input.description ?? '',
      paid_amount: 0,
      remaining_amount: input.total_amount,
      status: 'pendiente',
      created_at: new Date().toISOString(),
    } as unknown as Treatment
    devSave(DEV_KEYS.treatments, [newTreatment, ...devGet<Treatment>(DEV_KEYS.treatments)])
    return {}
  }
  if (!userId) return { error: 'Sesión no válida' }
  const { error } = await supabase.from('treatments').insert([{
    ...input, paid_amount: 0, status: 'pendiente', user_id: userId,
  }])
  return error ? { error: error.message } : {}
}
