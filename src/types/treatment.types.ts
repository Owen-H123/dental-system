export interface Treatment {
  id: string
  user_id: string
  patient_id: string
  patients?: { nombre: string; apellido: string; telefono?: string }
  title: string
  description: string | null
  total_amount: number
  paid_amount: number
  remaining_amount: number  // GENERATED column — read-only
  status: 'pendiente' | 'parcial' | 'pagado' | 'cancelado'
  created_at: string
  updated_at: string
}

export interface CreateTreatmentInput {
  patient_id: string
  title: string
  description?: string
  total_amount: number
}
