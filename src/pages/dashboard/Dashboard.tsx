import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, AreaChart, Area } from 'recharts'
import { motion } from 'framer-motion'
import { Card, CardContent, CardHeader, CardTitle, CardDescription, Button, StatCard } from '@/components/ui'
import { Users, Calendar as CalendarIcon, Stethoscope, TrendingUp, Clock, Plus, ArrowRight } from 'lucide-react'
import { SolesIcon } from '@/components/ui'
import { useAuth } from '@/context/AuthContext'
import { formatCurrency } from '@/lib/utils'
import { getDashboardCounts, listTodayAppointments, listPaymentsSince } from '@/services'
import type { Appointment } from '@/types'

export default function Dashboard() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [stats, setStats] = useState({ patients: 0, todayAppointments: 0, activeTreatments: 0, totalRevenue: 0 })
  const [todayAppts, setTodayAppts] = useState<Appointment[]>([])
  const [chartData, setChartData] = useState<{ name: string; ingresos: number }[]>([])

  useEffect(() => {
    if (!user) return
    const fetchStats = async () => {
      const sevenDaysAgo = new Date()
      sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 6)

      const [counts, todayData, payments] = await Promise.all([
        getDashboardCounts(user.id),
        listTodayAppointments(user.id),
        listPaymentsSince(user.id, sevenDaysAgo.toISOString().split('T')[0]),
      ])
      setTodayAppts(todayData)

      // Agrupar ingresos por día para el gráfico semanal
      const groupedByDate: Record<string, number> = {}
      for (let i = 6; i >= 0; i--) {
        const d = new Date()
        d.setDate(d.getDate() - i)
        groupedByDate[d.toISOString().split('T')[0]] = 0
      }

      let totalRev = 0
      payments.forEach(p => {
        totalRev += Number(p.amount)
        if (groupedByDate[p.date] !== undefined) {
          groupedByDate[p.date] += Number(p.amount)
        }
      })

      setChartData(Object.keys(groupedByDate).map(date => ({
        name: new Date(date).toLocaleDateString('es-ES', { weekday: 'short' }),
        ingresos: groupedByDate[date],
      })))
      setStats({ ...counts, totalRevenue: totalRev })
    }
    fetchStats()
  }, [user])

  return (
    <div className="space-y-6 pb-10">
      {/* Encabezado + acciones rápidas */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex flex-wrap items-center justify-between gap-3"
      >
        <div>
          <h1 className="text-2xl font-bold text-slate-900 font-figtree tracking-tight">
            Bienvenido, Dr. {user?.full_name?.split(' ')[0] || 'Usuario'}
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">Esto es lo que sucede hoy en tu clínica.</p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            onClick={() => navigate('/patients')}
            className="h-10 px-4 rounded-xl font-semibold text-sm border-slate-200 text-slate-600 hover:text-slate-900 flex items-center gap-1.5"
          >
            <Plus size={15} /> Paciente
          </Button>
          <Button
            onClick={() => navigate('/appointments')}
            className="h-10 px-4 bg-dental-600 hover:bg-dental-700 text-white font-semibold rounded-xl text-sm flex items-center gap-1.5 transition-colors"
          >
            <Plus size={15} /> Nueva Cita
          </Button>
        </div>
      </motion.div>

      {/* Métricas */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.05 }}
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4"
      >
        <StatCard icon={<Users size={19} />} label="Pacientes" value={stats.patients.toLocaleString()} note="Activos" boxClass="bg-blue-50 text-blue-600 border-blue-100/50" onClick={() => navigate('/patients')} />
        <StatCard icon={<CalendarIcon size={19} />} label="Citas Hoy" value={stats.todayAppointments.toString()} note="Agenda del día" boxClass="bg-indigo-50 text-indigo-600 border-indigo-100/50" onClick={() => navigate('/appointments')} />
        <StatCard icon={<Stethoscope size={19} />} label="Tratamientos" value={stats.activeTreatments.toString()} note="En curso" boxClass="bg-purple-50 text-purple-600 border-purple-100/50" onClick={() => navigate('/treatments')} />
        <StatCard icon={<SolesIcon size={19} />} label="Ingresos" value={formatCurrency(stats.totalRevenue)} note="Últ. 7 días" boxClass="bg-emerald-50 text-emerald-600 border-emerald-100/50" onClick={() => navigate('/reports')} />
      </motion.div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Gráfico de ingresos */}
        <motion.div initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.1 }} className="lg:col-span-2">
          <Card className="shadow-sm border border-slate-100 rounded-2xl overflow-hidden h-full">
            <CardHeader className="p-5 pb-0">
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="font-bold text-[15px] text-slate-900">Rendimiento Semanal</CardTitle>
                  <CardDescription className="text-[13px] mt-0.5">Ingresos de los últimos 7 días</CardDescription>
                </div>
                <div className="p-2 bg-dental-50 rounded-xl">
                  <TrendingUp size={18} className="text-dental-500" />
                </div>
              </div>
            </CardHeader>
            <CardContent className="p-5 pt-4">
              <div className="h-[250px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={chartData} margin={{ top: 4, right: 0, left: -20, bottom: 0 }}>
                    <defs>
                      <linearGradient id="colorIngresos" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#0ea5e9" stopOpacity={0.18}/>
                        <stop offset="95%" stopColor="#0ea5e9" stopOpacity={0}/>
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                    <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: '#94a3b8', fontSize: 11, fontWeight: 700 }} dy={8} />
                    <YAxis axisLine={false} tickLine={false} tick={{ fill: '#94a3b8', fontSize: 11, fontWeight: 700 }} tickFormatter={(val) => `S/ ${val}`} />
                    <Tooltip
                      contentStyle={{ backgroundColor: '#fff', border: '1px solid #f1f5f9', borderRadius: '12px', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)', padding: '10px 12px', fontSize: '13px' }}
                      itemStyle={{ color: '#0ea5e9', fontWeight: 800 }}
                      labelStyle={{ fontWeight: 700, color: '#64748b', marginBottom: '2px' }}
                      formatter={(value: number) => [formatCurrency(value), 'Ingresos']}
                    />
                    <Area type="monotone" dataKey="ingresos" stroke="#0ea5e9" strokeWidth={3} fillOpacity={1} fill="url(#colorIngresos)" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* Citas de hoy */}
        <motion.div initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.15 }}>
          <Card className="shadow-sm border border-slate-100 rounded-2xl overflow-hidden h-full flex flex-col">
            <CardHeader className="p-5 pb-4 border-b border-slate-100">
              <CardTitle className="font-bold text-[15px] text-slate-900 flex items-center justify-between">
                Citas de Hoy
                <span className="bg-dental-50 border border-dental-100 text-dental-700 text-xs font-bold px-2.5 py-0.5 rounded-full">
                  {todayAppts.length}
                </span>
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0 flex-1 overflow-y-auto">
              <div className="divide-y divide-slate-50">
                {todayAppts.length > 0 ? todayAppts.map((apt) => {
                  const isConfirmed = apt.status === 'confirmada'
                  return (
                    <div key={apt.id} className="px-5 py-3.5 flex items-center justify-between hover:bg-slate-50/80 transition-colors group cursor-pointer" onClick={() => navigate('/appointments')}>
                      <div className="flex items-center gap-3 min-w-0">
                        <div className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${isConfirmed ? 'bg-green-50 text-green-600' : 'bg-orange-50 text-orange-600'}`}>
                          <Clock size={16} />
                        </div>
                        <div className="min-w-0">
                          <p className="font-semibold text-slate-900 text-sm truncate group-hover:text-dental-600 transition-colors">{apt.patients?.nombre} {apt.patients?.apellido}</p>
                          <p className="text-xs text-slate-400 mt-0.5">
                            {new Date(apt.date).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </p>
                        </div>
                      </div>
                      <div className={`w-1.5 h-1.5 rounded-full shrink-0 ${isConfirmed ? 'bg-green-500' : 'bg-orange-500'}`}></div>
                    </div>
                  )
                }) : (
                  <div className="px-6 py-12 text-center">
                    <div className="w-14 h-14 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-4 text-slate-300">
                      <Clock size={26} />
                    </div>
                    <p className="text-slate-900 font-semibold">Sin citas hoy</p>
                    <p className="text-sm text-slate-500 mt-1">Disfruta tu tiempo libre.</p>
                  </div>
                )}
              </div>
            </CardContent>
            <div className="border-t border-slate-100 p-3">
              <button
                onClick={() => navigate('/appointments')}
                className="w-full flex items-center justify-center gap-1.5 py-2 text-[13px] font-semibold text-dental-600 hover:text-dental-700 hover:bg-dental-50 rounded-lg transition-colors"
              >
                Ver agenda completa <ArrowRight size={14} />
              </button>
            </div>
          </Card>
        </motion.div>
      </div>
    </div>
  )
}
