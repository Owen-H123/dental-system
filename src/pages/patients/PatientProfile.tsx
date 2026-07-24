import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import {
  ArrowLeft, Phone, Mail, Cake, MessageCircle, Pencil, Calendar, Pill, AlertCircle,
} from 'lucide-react'
import {
  Card, CardContent, CardHeader, CardTitle, Button, Input, DateInput, Label,
  Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, SolesIcon,
} from '@/components/ui'
import { useAuth } from '@/context/AuthContext'
import { useWhatsApp } from '@/hooks/useWhatsApp'
import { formatCurrency } from '@/lib/utils'
import { getPatient, updatePatient, listPatientTreatments, listPatientAppointments } from '@/services'
import type { Patient, Treatment, Appointment } from '@/types'
import { statusBadgeStyles as statusBadge } from '@/constants/status'

type AppointmentSummary = Pick<Appointment, 'id' | 'date' | 'status' | 'notes'>

function ageFrom(fechaNacimiento?: string): string | null {
  if (!fechaNacimiento) return null
  const birth = new Date(fechaNacimiento)
  if (isNaN(birth.getTime())) return null
  const diff = Date.now() - birth.getTime()
  return `${Math.floor(diff / (365.25 * 24 * 3600 * 1000))} años`
}

export default function PatientProfile() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const { user } = useAuth()
  const { sendCustomMessage } = useWhatsApp()

  const [patient, setPatient] = useState<Patient | null>(null)
  const [treatments, setTreatments] = useState<Treatment[]>([])
  const [appointments, setAppointments] = useState<AppointmentSummary[]>([])
  const [loading, setLoading] = useState(true)
  const [editOpen, setEditOpen] = useState(false)
  const [editData, setEditData] = useState({
    nombre: '', apellido: '', dni: '', telefono: '', email: '', fecha_nacimiento: '',
  })

  const fetchAll = async () => {
    if (!id || !user) return
    const [pat, treats, appts] = await Promise.all([
      getPatient(user.id, id),
      listPatientTreatments(user.id, id),
      listPatientAppointments(user.id, id),
    ])
    if (!pat) { navigate('/patients'); return }
    setPatient(pat)
    setTreatments(treats)
    setAppointments(appts)
    setLoading(false)
  }

  useEffect(() => { fetchAll() }, [id, user])

  const openEdit = () => {
    if (!patient) return
    setEditData({
      nombre: patient.nombre ?? '',
      apellido: patient.apellido ?? '',
      dni: patient.dni ?? '',
      telefono: patient.telefono ?? '',
      email: patient.email ?? '',
      fecha_nacimiento: patient.fecha_nacimiento ?? '',
    })
    setEditOpen(true)
  }

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!id) return
    const { error } = await updatePatient(user?.id, id, editData)
    if (error) { console.error(error); alert('No se pudo guardar los cambios.'); return }
    setEditOpen(false)
    fetchAll()
  }

  const handleWhatsApp = () => {
    if (!patient?.telefono) { alert('Este paciente no tiene teléfono registrado.'); return }
    sendCustomMessage(
      patient.telefono,
      `Hola ${patient.nombre}, te escribimos de la clínica dental. ¿En qué podemos ayudarte?`
    )
  }

  if (loading || !patient) {
    return (
      <div className="flex justify-center py-24">
        <div className="w-8 h-8 border-[3px] border-dental-600 border-t-transparent rounded-full animate-spin" />
      </div>
    )
  }

  const totalDebt = treatments.reduce((acc, t) => acc + Math.max(0, Number(t.remaining_amount)), 0)
  const totalPaid = treatments.reduce((acc, t) => acc + Number(t.paid_amount), 0)
  const nextAppt = appointments
    .filter(a => new Date(a.date) > new Date() && a.status !== 'cancelada')
    .sort((a, b) => a.date.localeCompare(b.date))[0]
  const age = ageFrom(patient.fecha_nacimiento)

  return (
    <div className="space-y-6 pb-8">
      {/* Volver */}
      <button
        onClick={() => navigate('/patients')}
        className="flex items-center gap-1.5 text-sm text-slate-500 hover:text-slate-800 transition-colors font-medium"
      >
        <ArrowLeft size={16} /> Pacientes
      </button>

      {/* Cabecera del paciente */}
      <Card className="border border-slate-200 shadow-sm rounded-xl">
        <CardContent className="p-6">
          <div className="flex flex-col sm:flex-row sm:items-center gap-5">
            <div className="w-16 h-16 rounded-full bg-dental-50 text-dental-700 border border-dental-100 flex items-center justify-center font-bold text-xl shrink-0">
              {patient.nombre.charAt(0)}{patient.apellido?.charAt(0)}
            </div>
            <div className="flex-1 min-w-0">
              <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
                {patient.nombre} {patient.apellido}
              </h1>
              <div className="flex flex-wrap items-center gap-x-5 gap-y-1 mt-1.5 text-sm text-slate-500">
                {patient.dni && <span>DNI {patient.dni}</span>}
                {age && <span className="flex items-center gap-1"><Cake size={14} /> {age}</span>}
                {patient.telefono && <span className="flex items-center gap-1"><Phone size={14} /> {patient.telefono}</span>}
                {patient.email && <span className="flex items-center gap-1"><Mail size={14} /> {patient.email}</span>}
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <Button variant="outline" onClick={handleWhatsApp} className="h-9 px-3 rounded-lg text-sm font-medium text-green-700 border-green-200 hover:bg-green-50">
                <MessageCircle size={15} className="mr-1.5" /> WhatsApp
              </Button>
              <Button variant="outline" onClick={openEdit} className="h-9 px-3 rounded-lg text-sm font-medium">
                <Pencil size={15} className="mr-1.5" /> Editar
              </Button>
              <Button
                onClick={() => navigate(`/patients/${patient.id}/odontogram`)}
                className="h-9 px-4 rounded-lg bg-dental-600 hover:bg-dental-700 text-white text-sm font-medium"
              >
                <img src="/images/logo-muelita.svg" alt="" className="w-4 h-4 mr-1.5 brightness-0 invert" />
                Odontograma
              </Button>
            </div>
          </div>

          {/* Resumen */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-px bg-slate-100 rounded-lg overflow-hidden mt-6 border border-slate-100">
            <div className="bg-white p-4">
              <p className="text-xs font-medium text-slate-400">Tratamientos</p>
              <p className="text-lg font-bold text-slate-900 mt-0.5">{treatments.length}</p>
            </div>
            <div className="bg-white p-4">
              <p className="text-xs font-medium text-slate-400">Total pagado</p>
              <p className="text-lg font-bold text-green-600 mt-0.5">{formatCurrency(totalPaid)}</p>
            </div>
            <div className="bg-white p-4">
              <p className="text-xs font-medium text-slate-400">Deuda pendiente</p>
              <p className={`text-lg font-bold mt-0.5 ${totalDebt > 0 ? 'text-red-600' : 'text-slate-900'}`}>
                {formatCurrency(totalDebt)}
              </p>
            </div>
            <div className="bg-white p-4">
              <p className="text-xs font-medium text-slate-400">Próxima cita</p>
              <p className="text-lg font-bold text-slate-900 mt-0.5">
                {nextAppt
                  ? new Date(nextAppt.date).toLocaleDateString('es-PE', { day: 'numeric', month: 'short' })
                  : '—'}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Tratamientos */}
        <Card className="border border-slate-200 shadow-sm rounded-xl">
          <CardHeader className="px-5 py-4 border-b border-slate-100 flex flex-row items-center justify-between space-y-0">
            <CardTitle className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Pill size={16} className="text-slate-400" /> Tratamientos
            </CardTitle>
            <Button variant="ghost" size="sm" onClick={() => navigate('/treatments')} className="h-8 text-xs font-medium text-dental-600 hover:text-dental-700 hover:bg-dental-50">
              Ver todos
            </Button>
          </CardHeader>
          <CardContent className="p-0">
            {treatments.length > 0 ? (
              <div className="divide-y divide-slate-50">
                {treatments.map(t => (
                  <div key={t.id} className="px-5 py-3.5 flex items-center justify-between gap-4">
                    <div className="min-w-0">
                      <p className="font-semibold text-slate-800 text-sm truncate">{t.title}</p>
                      <p className="text-xs text-slate-400 mt-0.5">
                        {new Date(t.created_at).toLocaleDateString('es-PE', { day: 'numeric', month: 'short', year: 'numeric' })}
                      </p>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <div className="text-right">
                        <p className="text-sm font-bold text-slate-900">{formatCurrency(t.total_amount)}</p>
                        {t.remaining_amount > 0 && (
                          <p className="text-xs text-red-500 font-medium">debe {formatCurrency(t.remaining_amount)}</p>
                        )}
                      </div>
                      <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border uppercase ${statusBadge[t.status] ?? 'bg-slate-50 text-slate-500 border-slate-200'}`}>
                        {t.status}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="px-5 py-10 text-center text-sm text-slate-400">
                Sin tratamientos registrados.
              </div>
            )}
          </CardContent>
        </Card>

        {/* Citas */}
        <Card className="border border-slate-200 shadow-sm rounded-xl">
          <CardHeader className="px-5 py-4 border-b border-slate-100 flex flex-row items-center justify-between space-y-0">
            <CardTitle className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Calendar size={16} className="text-slate-400" /> Citas
            </CardTitle>
            <Button variant="ghost" size="sm" onClick={() => navigate('/appointments')} className="h-8 text-xs font-medium text-dental-600 hover:text-dental-700 hover:bg-dental-50">
              Agendar
            </Button>
          </CardHeader>
          <CardContent className="p-0">
            {appointments.length > 0 ? (
              <div className="divide-y divide-slate-50">
                {appointments.map(a => (
                  <div key={a.id} className="px-5 py-3.5 flex items-center justify-between gap-4">
                    <div className="min-w-0">
                      <p className="font-semibold text-slate-800 text-sm">
                        {new Date(a.date).toLocaleDateString('es-PE', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })}
                        <span className="text-slate-400 font-normal ml-2">
                          {new Date(a.date).toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </p>
                      {a.notes && <p className="text-xs text-slate-400 mt-0.5 truncate">{a.notes}</p>}
                    </div>
                    <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border uppercase shrink-0 ${statusBadge[a.status] ?? 'bg-slate-50 text-slate-500 border-slate-200'}`}>
                      {a.status.replace('_', ' ')}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="px-5 py-10 text-center text-sm text-slate-400">
                Sin citas registradas.
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Aviso de deuda */}
      {totalDebt > 0 && (
        <div className="flex items-center gap-3 p-4 bg-amber-50 border border-amber-200 rounded-xl">
          <AlertCircle size={18} className="text-amber-600 shrink-0" />
          <p className="text-sm text-amber-800 flex-1">
            Este paciente tiene una deuda pendiente de <span className="font-bold">{formatCurrency(totalDebt)}</span>.
          </p>
          <Button size="sm" onClick={() => navigate('/debts')} className="h-8 px-3 bg-slate-900 hover:bg-slate-800 text-white text-xs font-medium rounded-lg shrink-0">
            <SolesIcon size={14} className="mr-1.5" /> Ir a Cobranzas
          </Button>
        </div>
      )}

      {/* Modal de edición */}
      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent className="sm:max-w-[560px]">
          <DialogHeader>
            <DialogTitle className="text-xl font-bold text-slate-900">Editar paciente</DialogTitle>
            <DialogDescription>Actualiza los datos personales y de contacto.</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleEditSubmit} className="space-y-4 pt-2">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label className="text-slate-700 font-medium">Nombre *</Label>
                <Input required value={editData.nombre} onChange={e => setEditData({ ...editData, nombre: e.target.value })} />
              </div>
              <div className="space-y-1.5">
                <Label className="text-slate-700 font-medium">Apellido *</Label>
                <Input required value={editData.apellido} onChange={e => setEditData({ ...editData, apellido: e.target.value })} />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label className="text-slate-700 font-medium">DNI</Label>
                <Input value={editData.dni} onChange={e => setEditData({ ...editData, dni: e.target.value })} />
              </div>
              <div className="space-y-1.5">
                <Label className="text-slate-700 font-medium">Teléfono</Label>
                <Input value={editData.telefono} onChange={e => setEditData({ ...editData, telefono: e.target.value })} />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label className="text-slate-700 font-medium">Email</Label>
              <Input type="email" value={editData.email} onChange={e => setEditData({ ...editData, email: e.target.value })} />
            </div>
            <div className="space-y-1.5">
              <Label className="text-slate-700 font-medium">Fecha de nacimiento</Label>
              <DateInput value={editData.fecha_nacimiento} onChange={e => setEditData({ ...editData, fecha_nacimiento: e.target.value })} />
            </div>
            <div className="flex justify-end gap-2 pt-3">
              <Button type="button" variant="outline" onClick={() => setEditOpen(false)} className="h-10 px-4 rounded-lg font-medium">Cancelar</Button>
              <Button type="submit" className="h-10 px-5 bg-dental-600 hover:bg-dental-700 text-white font-medium rounded-lg">Guardar cambios</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
