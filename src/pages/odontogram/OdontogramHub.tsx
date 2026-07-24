import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Search, ArrowRight, ClipboardList, UserPlus } from 'lucide-react'
import { Card, CardContent, Input, Button } from '@/components/ui'
import { useAuth } from '@/context/AuthContext'
import { listPatients, listChartedPatientIds } from '@/services'
import type { Patient } from '@/types'

export default function OdontogramHub() {
  const navigate = useNavigate()
  const { user } = useAuth()
  const [patients, setPatients] = useState<Patient[]>([])
  const [chartedIds, setChartedIds] = useState<Set<string>>(new Set())
  const [searchTerm, setSearchTerm] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const load = async () => {
      if (!user) return
      const [pts, ids] = await Promise.all([
        listPatients(user.id),
        listChartedPatientIds(user.id),
      ])
      setPatients(pts)
      setChartedIds(ids)
      setLoading(false)
    }
    load()
  }, [user])

  const filtered = useMemo(
    () =>
      patients.filter(
        (p) =>
          `${p.nombre} ${p.apellido}`.toLowerCase().includes(searchTerm.toLowerCase()) ||
          p.dni?.includes(searchTerm)
      ),
    [patients, searchTerm]
  )

  return (
    <div className="space-y-6">
      {/* Encabezado */}
      <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 overflow-hidden rounded-xl shadow-sm border border-slate-100 bg-white p-1">
            <img src="/images/logo-muelita.svg" alt="Odontograma" className="w-full h-full object-contain" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-slate-900 font-figtree tracking-tight">Odontograma</h1>
            <p className="text-sm text-slate-500 mt-0.5">
              Selecciona un paciente para ver o editar su ficha dental
            </p>
          </div>
        </div>
      </motion.div>

      {/* Búsqueda */}
      <div className="relative group">
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-400 group-focus-within:text-dental-500 transition-colors" />
        <Input
          placeholder="Buscar paciente por nombre, apellido o DNI..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="h-14 pl-12 bg-white border-slate-200 shadow-sm text-lg rounded-2xl"
        />
      </div>

      {/* Lista de pacientes */}
      {loading ? (
        <div className="flex justify-center py-20">
          <div className="w-10 h-10 border-4 border-dental-600 border-t-transparent rounded-full animate-spin" />
        </div>
      ) : filtered.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {filtered.map((patient, i) => {
            const hasChart = chartedIds.has(patient.id)
            return (
              <motion.div
                key={patient.id}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: Math.min(i * 0.04, 0.4) }}
              >
                <Card
                  onClick={() => navigate(`/patients/${patient.id}/odontogram`)}
                  className="group cursor-pointer rounded-2xl border-slate-200 shadow-sm hover:shadow-xl hover:shadow-dental-600/10 hover:border-dental-200 transition-all duration-300"
                >
                  <CardContent className="p-6">
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 rounded-full bg-dental-100 text-dental-600 flex items-center justify-center font-bold shrink-0">
                        {patient.nombre.charAt(0)}
                        {patient.apellido?.charAt(0)}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="font-bold text-slate-900 text-lg leading-tight truncate">
                          {patient.nombre} {patient.apellido}
                        </p>
                        <p className="text-sm text-slate-400 mt-0.5">DNI {patient.dni || '—'}</p>
                      </div>
                      <ArrowRight className="h-5 w-5 text-slate-300 group-hover:text-dental-600 group-hover:translate-x-1 transition-all shrink-0" />
                    </div>
                    <div className="mt-4 pt-4 border-t border-slate-100 flex items-center gap-2">
                      <ClipboardList className={`h-4 w-4 ${hasChart ? 'text-dental-600' : 'text-slate-300'}`} />
                      <span
                        className={`text-xs font-bold uppercase tracking-wider ${
                          hasChart ? 'text-dental-600' : 'text-slate-400'
                        }`}
                      >
                        {hasChart ? 'Odontograma registrado' : 'Sin odontograma'}
                      </span>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            )
          })}
        </div>
      ) : (
        <Card className="rounded-3xl border-slate-200 shadow-sm">
          <CardContent className="py-20 text-center">
            <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-4">
              <Search className="h-8 w-8 text-slate-300" />
            </div>
            <p className="text-slate-900 font-semibold text-lg">
              {patients.length === 0 ? 'Aún no tienes pacientes' : 'Sin resultados'}
            </p>
            <p className="text-slate-500 mt-2 mb-6">
              {patients.length === 0
                ? 'Registra tu primer paciente para empezar a llenar su odontograma.'
                : 'No pudimos encontrar pacientes con ese criterio de búsqueda.'}
            </p>
            {patients.length === 0 && (
              <Button
                onClick={() => navigate('/patients')}
                className="h-12 px-6 bg-dental-600 hover:bg-dental-700 text-white font-bold rounded-xl shadow-lg shadow-dental-600/20"
              >
                <UserPlus className="h-5 w-5 mr-2" />
                Ir a Pacientes
              </Button>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  )
}
