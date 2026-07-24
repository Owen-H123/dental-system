// services/appointments.service.ts
// Acceso a datos de citas.

import { supabase } from '@/lib/supabase'
import type { Appointment } from '@/types'

export interface AppointmentPayload {
  patient_id: string
  date: string
  notes: string
  status: string
}

/** Todas las citas del usuario con datos del paciente, ascendente por fecha. */
export async function listAppointments(userId: string | undefined): Promise<Appointment[]> {
  if (!userId) return []
  const { data } = await supabase
    .from('appointments')
    .select('*, patients(nombre, apellido, telefono)')
    .eq('user_id', userId)
    .order('date', { ascending: true })
  return (data as Appointment[]) ?? []
}

/** Citas de hoy con nombre del paciente (dashboard). */
export async function listTodayAppointments(userId: string | undefined): Promise<Appointment[]> {
  if (!userId) return []
  const today = new Date().toISOString().split('T')[0]
  const { data } = await supabase
    .from('appointments')
    .select('*, patients(nombre, apellido)')
    .eq('user_id', userId)
    .gte('date', `${today}T00:00:00`)
    .lte('date', `${today}T23:59:59`)
    .order('date', { ascending: true })
  return (data as Appointment[]) ?? []
}

/** Últimas citas de un paciente (ficha). */
export async function listPatientAppointments(
  userId: string | undefined,
  patientId: string,
  limit = 15,
): Promise<Pick<Appointment, 'id' | 'date' | 'status' | 'notes'>[]> {
  if (!userId) return []
  const { data } = await supabase
    .from('appointments')
    .select('id, date, status, notes')
    .eq('user_id', userId)
    .eq('patient_id', patientId)
    .order('date', { ascending: false })
    .limit(limit)
  return (data as Appointment[]) ?? []
}

/** Crea o actualiza (si editingId) una cita. */
export async function saveAppointment(
  userId: string | undefined,
  payload: AppointmentPayload,
  editingId?: string | null,
): Promise<{ error?: string }> {
  if (!userId) return { error: 'Sesión no válida' }
  const { error } = editingId
    ? await supabase.from('appointments').update(payload).eq('id', editingId).eq('user_id', userId)
    : await supabase.from('appointments').insert([{ ...payload, user_id: userId }])
  return error ? { error: error.message } : {}
}

export async function updateAppointmentStatus(
  userId: string | undefined,
  id: string,
  status: string,
): Promise<{ error?: string }> {
  if (!userId) return { error: 'Sesión no válida' }
  const { error } = await supabase.from('appointments')
    .update({ status }).eq('id', id).eq('user_id', userId)
  return error ? { error: error.message } : {}
}

export async function deleteAppointment(userId: string | undefined, id: string): Promise<{ error?: string }> {
  if (!userId) return { error: 'Sesión no válida' }
  const { error } = await supabase.from('appointments')
    .delete().eq('id', id).eq('user_id', userId)
  return error ? { error: error.message } : {}
}
