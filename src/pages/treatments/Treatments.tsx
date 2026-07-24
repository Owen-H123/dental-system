import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Card, Button, Input, Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger, Label, Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui'
import { Plus, Activity, Stethoscope, Banknote } from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import { formatCurrency } from '@/lib/utils'
import { listTreatments, createTreatment, listPatientOptions, PatientOption } from '@/services'
import type { Treatment } from '@/types'
import { treatmentStatusStyles as statusStyles } from '@/constants/status'

export default function Treatments() {
  const navigate = useNavigate()
  const { user } = useAuth()
  const [treatments, setTreatments] = useState<Treatment[]>([])
  const [patientsList, setPatientsList] = useState<PatientOption[]>([])
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [formData, setFormData] = useState({ patient_id: '', title: '', description: '', total_amount: '' })

  const fetchData = async () => {
    const [treats, pts] = await Promise.all([
      listTreatments(user?.id),
      listPatientOptions(user?.id),
    ])
    setTreatments(treats)
    setPatientsList(pts)
  }

  useEffect(() => { fetchData() }, [user])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    const { error } = await createTreatment(user?.id, {
      patient_id: formData.patient_id,
      title: formData.title,
      description: formData.description,
      total_amount: parseFloat(formData.total_amount),
    })
    if (error) { console.error('Error:', error); alert('Error al guardar el tratamiento.'); return }
    setIsModalOpen(false)
    setFormData({ patient_id: '', title: '', description: '', total_amount: '' })
    fetchData()
  }

  return (
    <div className="space-y-6 pb-10">
      <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 font-figtree tracking-tight">Tratamientos</h1>
          <p className="text-sm text-slate-500 mt-0.5">Registra y monitorea el progreso clínico de tus pacientes</p>
        </div>
        <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
          <DialogTrigger asChild>
            <Button className="h-10 px-4 bg-dental-600 hover:bg-dental-700 text-white font-semibold rounded-xl transition-colors flex items-center gap-1.5 text-sm">
              <Plus size={15} /> Nuevo Tratamiento
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-[550px]">
            <DialogHeader>
              <DialogTitle className="text-xl font-bold font-figtree text-slate-900">Registrar Nuevo Tratamiento</DialogTitle>
              <DialogDescription>Define el procedimiento y el presupuesto para el paciente.</DialogDescription>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-6 pt-4">
              <div className="space-y-2">
                <Label className="text-slate-700 font-bold ml-1">Paciente <span className="text-red-500">*</span></Label>
                <Select value={formData.patient_id} onValueChange={(val) => setFormData({...formData, patient_id: val})}>
                  <SelectTrigger className="h-12 border-slate-200 rounded-xl bg-slate-50/50 focus:bg-white transition-all">
                    <SelectValue placeholder="Selecciona un paciente" />
                  </SelectTrigger>
                  <SelectContent>
                    {patientsList.map(p => (<SelectItem key={p.id} value={p.id}>{p.nombre} {p.apellido}</SelectItem>))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label className="text-slate-700 font-bold ml-1">Nombre del Tratamiento <span className="text-red-500">*</span></Label>
                <Input required value={formData.title} onChange={(e) => setFormData({...formData, title: e.target.value})} placeholder="Ej: Endodoncia Pieza 46" />
              </div>
              <div className="space-y-2">
                <Label className="text-slate-700 font-bold ml-1">Descripción (Opcional)</Label>
                <Input value={formData.description} onChange={(e) => setFormData({...formData, description: e.target.value})} placeholder="Detalles clínicos o notas" />
              </div>
              <div className="space-y-2">
                <Label className="text-slate-700 font-bold ml-1">Presupuesto Total (S/) <span className="text-red-500">*</span></Label>
                <div className="relative group">
                  <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-dental-500 transition-colors font-black">S/</span>
                  <Input required type="number" min="0" step="0.01" value={formData.total_amount} onChange={(e) => setFormData({...formData, total_amount: e.target.value})} className="pl-12 h-12 text-lg font-semibold" placeholder="0.00" />
                </div>
              </div>
              <div className="flex justify-end gap-3 pt-4">
                <Button type="button" variant="outline" onClick={() => setIsModalOpen(false)} className="h-10 px-4 rounded-xl font-semibold">Cancelar</Button>
                <Button type="submit" className="h-10 px-5 bg-dental-600 hover:bg-dental-700 text-white font-semibold rounded-xl transition-colors">Guardar Tratamiento</Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </motion.div>

      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {treatments.length > 0 ? treatments.map((t) => {
          const progress = t.total_amount > 0 ? (t.paid_amount / t.total_amount) * 100 : 0
          return (
            <motion.div key={t.id} whileHover={{ y: -3 }} transition={{ type: 'spring', damping: 18 }}>
              <Card className="shadow-sm hover:shadow-md transition-shadow border border-slate-200 overflow-hidden rounded-xl h-full flex flex-col bg-white">
                <div className="p-6 pb-4">
                  <div className="flex items-start gap-3 mb-5">
                    <div className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${statusStyles[t.status]?.bg || 'bg-slate-100'}`}>
                      <Activity className={`h-5 w-5 ${statusStyles[t.status]?.text || 'text-slate-500'}`} />
                    </div>
                    <div className="min-w-0">
                      <h3 className="font-semibold text-slate-900 text-base leading-tight truncate">{t.title}</h3>
                      <p className="text-sm text-slate-400 mt-0.5 truncate">{t.patients?.nombre} {t.patients?.apellido}</p>
                    </div>
                  </div>

                  <div className="flex items-baseline gap-2 mb-5">
                    <span className="text-2xl font-bold text-slate-900 tracking-tight">{formatCurrency(t.total_amount)}</span>
                    <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border uppercase ${statusStyles[t.status]?.bg} ${statusStyles[t.status]?.text} ${statusStyles[t.status]?.border}`}>
                      {t.status}
                    </span>
                  </div>

                  <div className="space-y-3 pt-4 border-t border-slate-100">
                    <div className="flex justify-between items-end">
                      <div className="flex flex-col">
                        <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">Cobrado</span>
                        <span className="text-base font-bold text-green-600">{formatCurrency(t.paid_amount)}</span>
                      </div>
                      <div className="flex flex-col text-right">
                        <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">Pendiente</span>
                        <span className="text-base font-bold text-red-500">{formatCurrency(t.remaining_amount)}</span>
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <div className="flex justify-between text-[11px] font-medium text-slate-400">
                        <span>Progreso de pago</span>
                        <span>{Math.round(progress)}%</span>
                      </div>
                      <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
                        <motion.div
                          initial={{ width: 0 }}
                          animate={{ width: `${progress}%` }}
                          transition={{ duration: 0.8, ease: "easeOut" }}
                          className={`h-full rounded-full ${progress === 100 ? 'bg-green-500' : 'bg-dental-500'}`}
                        />
                      </div>
                    </div>
                  </div>
                </div>
                <div className="px-6 py-3 bg-slate-50/50 border-t border-slate-100 mt-auto flex justify-between items-center">
                  <span className="text-xs font-bold text-slate-400">{new Date(t.created_at).toLocaleDateString('es-PE', { day: 'numeric', month: 'long', year: 'numeric' })}</span>
                  <div className="flex items-center gap-1">
                    {t.remaining_amount > 0 && t.status !== 'cancelado' && (
                      <Button
                        variant="ghost"
                        size="sm"
                        className="font-bold text-green-600 hover:text-green-700 hover:bg-green-50 h-auto flex items-center gap-1.5"
                        onClick={() => navigate('/debts')}
                      >
                        <Banknote className="h-4 w-4" />
                        Cobrar
                      </Button>
                    )}
                    <Button
                      variant="ghost"
                      size="sm"
                      className="font-bold text-dental-600 hover:text-dental-700 hover:bg-dental-50 h-auto flex items-center gap-1.5"
                      onClick={() => navigate(`/patients/${t.patient_id}/odontogram`)}
                    >
                      <Stethoscope className="h-4 w-4" />
                      Odontograma
                    </Button>
                  </div>
                </div>
              </Card>
            </motion.div>
          )
        }) : (
          <div className="col-span-full py-24 text-center">
            <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-5 text-slate-300">
              <Activity size={32} />
            </div>
            <p className="text-slate-900 font-semibold text-lg">No hay tratamientos registrados</p>
            <p className="text-sm text-slate-500 mt-1">Comienza registrando un nuevo procedimiento dental.</p>
          </div>
        )}
      </motion.div>
    </div>
  )
}
