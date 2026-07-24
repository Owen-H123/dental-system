export interface ClinicalHistory {
  id: string
  user_id: string
  patient_id: string
  appointment_id: string | null
  motivo_consulta: string | null
  diagnostico: string | null
  evolucion: string | null
  observaciones: string | null
  tratamiento: string | null
  created_at: string
  updated_at: string
}

export interface CreateClinicalHistoryInput {
  patient_id: string
  appointment_id?: string
  motivo_consulta?: string
  diagnostico?: string
  evolucion?: string
  observaciones?: string
  tratamiento?: string
}
