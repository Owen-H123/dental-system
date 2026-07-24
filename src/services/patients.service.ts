// services/patients.service.ts
// Acceso a datos de pacientes. Las páginas no hablan con Supabase directamente:
// llaman a este servicio, que resuelve también el modo dev (localStorage).

import { supabase } from '@/lib/supabase'
import { IS_DEV_MODE, DEV_KEYS, devGet, devSave } from '@/lib/devStore'
import type { Patient } from '@/types'

export interface PatientOption {
  id: string
  nombre: string
  apellido: string
  telefono?: string
}

export interface PatientFormInput {
  nombre: string
  apellido: string
  dni: string
  telefono: string
  email: string
  fecha_nacimiento: string
}

/** Pacientes activos, más recientes primero (listado principal). */
export async function listPatients(userId: string | undefined): Promise<Patient[]> {
  if (IS_DEV_MODE) {
    return devGet<Patient>(DEV_KEYS.patients).filter(p => p.status !== 'inactive')
  }
  if (!userId) return []
  const { data } = await supabase
    .from('patients')
    .select('*')
    .eq('user_id', userId)
    .eq('status', 'active')
    .order('created_at', { ascending: false })
  return (data as Patient[]) ?? []
}

/** Versión ligera para selects (citas, tratamientos). */
export async function listPatientOptions(userId: string | undefined): Promise<PatientOption[]> {
  if (IS_DEV_MODE) {
    return devGet<Patient>(DEV_KEYS.patients).filter(p => p.status !== 'inactive')
  }
  if (!userId) return []
  const { data } = await supabase
    .from('patients')
    .select('id, nombre, apellido, telefono')
    .eq('user_id', userId)
    .order('nombre', { ascending: true })
  return (data as PatientOption[]) ?? []
}

export async function getPatient(userId: string | undefined, id: string): Promise<Patient | null> {
  if (IS_DEV_MODE) {
    return devGet<Patient>(DEV_KEYS.patients).find(p => p.id === id) ?? null
  }
  if (!userId) return null
  const { data } = await supabase
    .from('patients')
    .select('*')
    .eq('id', id)
    .eq('user_id', userId)
    .single()
  return (data as Patient) ?? null
}

export async function createPatient(userId: string | undefined, input: PatientFormInput): Promise<{ error?: string }> {
  if (IS_DEV_MODE) {
    const newPatient = {
      id: crypto.randomUUID(),
      ...input,
      status: 'active',
      created_at: new Date().toISOString(),
    } as unknown as Patient
    devSave(DEV_KEYS.patients, [newPatient, ...devGet<Patient>(DEV_KEYS.patients)])
    return {}
  }
  if (!userId) return { error: 'Sesión no válida' }
  const { error } = await supabase.from('patients').insert([{ ...input, user_id: userId }])
  return error ? { error: error.message } : {}
}

export async function updatePatient(
  userId: string | undefined,
  id: string,
  data: Partial<PatientFormInput>,
): Promise<{ error?: string }> {
  if (IS_DEV_MODE) {
    const list = devGet<Patient>(DEV_KEYS.patients)
    devSave(DEV_KEYS.patients, list.map(p => (p.id === id ? { ...p, ...data } : p)))
    return {}
  }
  if (!userId) return { error: 'Sesión no válida' }
  const { error } = await supabase.from('patients')
    .update({ ...data, fecha_nacimiento: data.fecha_nacimiento || null })
    .eq('id', id).eq('user_id', userId)
  return error ? { error: error.message } : {}
}

/** Baja lógica: el paciente pasa a inactivo, no se borra. */
export async function deactivatePatient(userId: string | undefined, id: string): Promise<{ error?: string }> {
  if (IS_DEV_MODE) {
    devSave(DEV_KEYS.patients, devGet<Patient>(DEV_KEYS.patients).filter(p => p.id !== id))
    return {}
  }
  if (!userId) return { error: 'Sesión no válida' }
  const { error } = await supabase.from('patients')
    .update({ status: 'inactive' })
    .eq('id', id).eq('user_id', userId)
  return error ? { error: error.message } : {}
}
