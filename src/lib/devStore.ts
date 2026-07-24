// lib/devStore.ts
// Almacenamiento local para el modo desarrollo (sin Supabase configurado).
// Única fuente de verdad para las claves y helpers de localStorage que antes
// estaban duplicados en Patients, Treatments y PatientProfile.

export const IS_DEV_MODE = !import.meta.env.VITE_SUPABASE_URL

export const DEV_KEYS = {
  patients: 'dental_system_patients',
  treatments: 'dental_system_treatments',
} as const

export function devGet<T>(key: string): T[] {
  try { return JSON.parse(localStorage.getItem(key) ?? '[]') } catch { return [] }
}

export function devSave<T>(key: string, list: T[]): void {
  localStorage.setItem(key, JSON.stringify(list))
}
