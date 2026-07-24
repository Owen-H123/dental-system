export interface Patient {
  id: string
  user_id: string
  nombre: string
  apellido: string
  dni: string | null
  telefono: string | null
  email: string | null
  fecha_nacimiento: string | null
  direccion: string | null
  sexo: string | null
  alergias: string | null
  medicamentos: string | null
  observaciones: string | null
  foto_url: string | null
  status: string
  created_at: string
  updated_at: string
}

export interface CreatePatientInput {
  nombre: string
  apellido: string
  dni?: string
  telefono?: string
  email?: string
  fecha_nacimiento?: string
  direccion?: string
  sexo?: string
  alergias?: string
  medicamentos?: string
  observaciones?: string
}
