export interface Payment {
  id: string
  user_id: string
  treatment_id: string
  amount: number
  date: string
  note: string | null
  payment_method: string
  created_at: string
  updated_at: string
}

export interface CreatePaymentInput {
  treatment_id: string
  amount: number
  date: string
  note?: string
  payment_method?: string
}
