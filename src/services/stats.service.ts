// services/stats.service.ts
// Consultas agregadas para Dashboard y Reportes.

import { supabase } from '@/lib/supabase'

export interface DashboardStats {
  patients: number
  todayAppointments: number
  activeTreatments: number
}

export async function getDashboardCounts(userId: string | undefined): Promise<DashboardStats> {
  if (!userId) return { patients: 0, todayAppointments: 0, activeTreatments: 0 }
  const today = new Date().toISOString().split('T')[0]
  const [patRes, apptRes, treatRes] = await Promise.all([
    supabase.from('patients').select('*', { count: 'exact', head: true })
      .eq('user_id', userId).eq('status', 'active'),
    supabase.from('appointments').select('*', { count: 'exact', head: true })
      .eq('user_id', userId).gte('date', `${today}T00:00:00`).lte('date', `${today}T23:59:59`),
    supabase.from('treatments').select('*', { count: 'exact', head: true })
      .eq('user_id', userId).in('status', ['pendiente', 'parcial']),
  ])
  return {
    patients: patRes.count ?? 0,
    todayAppointments: apptRes.count ?? 0,
    activeTreatments: treatRes.count ?? 0,
  }
}

export interface ReportData {
  payments: { amount: number; date: string }[]
  appointments: { date: string; status: string }[]
  treatments: { title: string; remaining_amount: number; created_at: string }[]
  newPatients: number
}

/** Datos crudos del rango para la página de reportes. */
export async function getReportData(
  userId: string | undefined,
  startDate: string,
  startISO: string,
): Promise<ReportData> {
  if (!userId) return { payments: [], appointments: [], treatments: [], newPatients: 0 }
  const [payRes, apptRes, treatRes, patRes] = await Promise.all([
    supabase.from('payment_history').select('amount, date')
      .eq('user_id', userId).gte('date', startDate),
    supabase.from('appointments').select('date, status')
      .eq('user_id', userId).gte('date', startISO),
    supabase.from('treatments').select('title, remaining_amount, created_at')
      .eq('user_id', userId),
    supabase.from('patients').select('*', { count: 'exact', head: true })
      .eq('user_id', userId).gte('created_at', startISO),
  ])
  return {
    payments: (payRes.data as ReportData['payments']) ?? [],
    appointments: (apptRes.data as ReportData['appointments']) ?? [],
    treatments: (treatRes.data as ReportData['treatments']) ?? [],
    newPatients: patRes.count ?? 0,
  }
}
