import { supabase } from './supabase'

/**
 * Persistencia del odontograma.
 *
 * El módulo de odontograma exporta un payload JSON completo (dientes, superficies,
 * diagnósticos, notas). Se guarda como JSONB en la tabla `odontograms`
 * (una fila por paciente, upsert por `patient_id`).
 *
 * - Con Supabase configurado: guarda en la nube y usa localStorage como caché offline.
 * - En modo dev (sin VITE_SUPABASE_URL): solo localStorage.
 */

export const IS_DEV_MODE = !import.meta.env.VITE_SUPABASE_URL

const STORAGE_KEY = (patientId: string) => `odon_${patientId}`

export type SaveState = 'idle' | 'saving' | 'saved' | 'error'

function readLocal(patientId: string): string | null {
  return localStorage.getItem(STORAGE_KEY(patientId))
}

function writeLocal(patientId: string, payload: string) {
  localStorage.setItem(STORAGE_KEY(patientId), payload)
}

/** Carga el payload guardado (string JSON) o null si no existe. */
export async function loadOdontogram(
  userId: string | undefined,
  patientId: string
): Promise<string | null> {
  if (IS_DEV_MODE || !userId) return readLocal(patientId)

  const { data, error } = await supabase
    .from('odontograms')
    .select('payload')
    .eq('user_id', userId)
    .eq('patient_id', patientId)
    .single()

  if (error || !data?.payload) {
    // Sin registro en la nube — usar caché local si existe
    return readLocal(patientId)
  }

  const payload = typeof data.payload === 'string' ? data.payload : JSON.stringify(data.payload)
  writeLocal(patientId, payload)
  return payload
}

/** IDs de pacientes que ya tienen odontograma guardado (para el hub). */
export async function listChartedPatientIds(userId: string | undefined): Promise<Set<string>> {
  if (IS_DEV_MODE) {
    const ids = new Set<string>()
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i)
      if (key?.startsWith('odon_')) ids.add(key.slice(5))
    }
    return ids
  }
  if (!userId) return new Set()
  const { data } = await supabase
    .from('odontograms')
    .select('patient_id')
    .eq('user_id', userId)
  return new Set(((data as { patient_id: string }[]) ?? []).map(o => o.patient_id))
}

/** Guarda el payload (string JSON). Devuelve true si se persistió correctamente. */
export async function saveOdontogram(
  userId: string | undefined,
  patientId: string,
  payload: string
): Promise<boolean> {
  // Siempre guardar local primero — nunca se pierde el trabajo
  writeLocal(patientId, payload)

  if (IS_DEV_MODE || !userId) return true

  const { error } = await supabase
    .from('odontograms')
    .upsert(
      {
        user_id: userId,
        patient_id: patientId,
        payload: JSON.parse(payload),
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'user_id,patient_id' }
    )

  if (error) {
    console.error('Error guardando odontograma en Supabase:', error)
    return false
  }
  return true
}
