import { useMemo, useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { Card, CardContent, CardDescription, CardHeader, CardTitle, Button, Input, DateInput, Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, Label, Select, SelectContent, SelectItem, SelectTrigger, SelectValue, Popover, PopoverContent, PopoverTrigger } from '@/components/ui'
import { Plus, MessageCircle, Calendar as CalendarIcon, Clock, Pencil, Trash2, ChevronDown } from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import { useWhatsApp } from '@/hooks/useWhatsApp'
import { listAppointments, saveAppointment, updateAppointmentStatus, deleteAppointment, listPatientOptions, PatientOption } from '@/services'
import type { Appointment, AppointmentStatus } from '@/types'
import { APPOINTMENT_STATUS_OPTIONS as STATUS_OPTIONS, appointmentStatusStyles as statusStyles, appointmentStatusDot as statusDot } from '@/constants/status'

type ListFilter = 'upcoming' | 'past' | 'all'

const emptyForm = { patient_id: '', date: '', time: '', notes: '', status: 'pendiente' as string }

export default function Appointments() {
  const { user } = useAuth()
  const { sendAppointmentReminder } = useWhatsApp()
  const [appointments, setAppointments] = useState<Appointment[]>([])
  const [patientsList, setPatientsList] = useState<PatientOption[]>([])
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [filter, setFilter] = useState<ListFilter>('upcoming')
  const [formData, setFormData] = useState(emptyForm)

  const fetchData = async () => {
    if (!user) return
    const [apts, pts] = await Promise.all([
      listAppointments(user.id),
      listPatientOptions(user.id),
    ])
    setAppointments(apts)
    setPatientsList(pts)
  }

  useEffect(() => { fetchData() }, [user])

  const openCreate = () => {
    setEditingId(null)
    setFormData(emptyForm)
    setIsModalOpen(true)
  }

  const openEdit = (apt: Appointment) => {
    const d = new Date(apt.date)
    setEditingId(apt.id)
    setFormData({
      patient_id: apt.patient_id,
      date: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`,
      time: `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`,
      notes: apt.notes ?? '',
      status: apt.status,
    })
    setIsModalOpen(true)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    const { error } = await saveAppointment(user?.id, {
      patient_id: formData.patient_id,
      date: `${formData.date}T${formData.time}:00`,
      notes: formData.notes,
      status: formData.status,
    }, editingId)
    if (error) { console.error(error); alert('Error al guardar la cita.'); return }
    setIsModalOpen(false)
    setEditingId(null)
    setFormData(emptyForm)
    fetchData()
  }

  // Cambio de estado con un clic desde el badge
  const handleStatusChange = async (apt: Appointment, status: AppointmentStatus) => {
    if (apt.status === status) return
    const { error } = await updateAppointmentStatus(user?.id, apt.id, status)
    if (error) { console.error(error); alert('No se pudo cambiar el estado.'); return }
    setAppointments(prev => prev.map(a => (a.id === apt.id ? { ...a, status } : a)))
  }

  const handleDelete = async (apt: Appointment) => {
    if (!confirm(`¿Eliminar la cita de ${apt.patients?.nombre} ${apt.patients?.apellido}?`)) return
    const { error } = await deleteAppointment(user?.id, apt.id)
    if (error) { console.error(error); alert('No se pudo eliminar la cita.'); return }
    fetchData()
  }

  const handleWhatsAppReminder = (apt: Appointment) => {
    const phone = apt.patients?.telefono
    if (!phone) { alert('Este paciente no tiene número de teléfono registrado.'); return }
    const name = `${apt.patients?.nombre} ${apt.patients?.apellido}`
    const d = new Date(apt.date)
    sendAppointmentReminder(phone, name, d.toLocaleDateString('es-PE'),
      d.toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit' }),
      user?.clinic_name || 'nuestro consultorio')
  }

  const now = Date.now()
  const filtered = useMemo(() => {
    if (filter === 'all') return appointments
    if (filter === 'upcoming') {
      return appointments.filter(a => new Date(a.date).getTime() >= now - 3600_000)
    }
    return [...appointments.filter(a => new Date(a.date).getTime() < now - 3600_000)].reverse()
  }, [appointments, filter, now])

  const today = new Date().toISOString().split('T')[0]
  const todayCount = appointments.filter(a => a.date.startsWith(today) && a.status !== 'cancelada').length
  const thisWeekCount = appointments.filter(a => {
    const diff = (new Date(a.date).getTime() - now) / 86400000
    return diff >= 0 && diff <= 7 && a.status !== 'cancelada'
  }).length
  const pendingCount = appointments.filter(a =>
    a.status === 'pendiente' && new Date(a.date).getTime() >= now
  ).length

  return (
    <div className="space-y-6">
      <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 font-figtree tracking-tight">Citas</h1>
          <p className="text-sm text-slate-500 mt-0.5">Gestiona y monitorea las citas de tu consultorio</p>
        </div>
        <Button onClick={openCreate} className="h-10 px-4 bg-dental-600 hover:bg-dental-700 text-white font-semibold rounded-xl transition-colors flex items-center gap-1.5 text-sm">
          <Plus size={15} /> Nueva Cita
        </Button>
      </motion.div>

      {/* Modal crear / editar */}
      <Dialog open={isModalOpen} onOpenChange={(open) => { setIsModalOpen(open); if (!open) setEditingId(null) }}>
        <DialogContent className="sm:max-w-[550px]">
          <DialogHeader>
            <DialogTitle className="text-xl font-bold font-figtree text-slate-900">
              {editingId ? 'Editar Cita' : 'Programar Nueva Cita'}
            </DialogTitle>
            <DialogDescription>
              {editingId ? 'Modifica la fecha, hora o detalles de la cita.' : 'Asigna una fecha y hora para el próximo tratamiento.'}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4 pt-2">
            <div className="space-y-1.5">
              <Label className="text-slate-700 font-medium">Paciente <span className="text-red-500">*</span></Label>
              <Select value={formData.patient_id} onValueChange={(val) => setFormData({ ...formData, patient_id: val })}>
                <SelectTrigger className="h-11 border-slate-200 rounded-lg bg-slate-50/50 focus:bg-white transition-colors">
                  <SelectValue placeholder="Selecciona un paciente" />
                </SelectTrigger>
                <SelectContent>
                  {patientsList.map(p => (<SelectItem key={p.id} value={p.id}>{p.nombre} {p.apellido}</SelectItem>))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label className="text-slate-700 font-medium">Fecha <span className="text-red-500">*</span></Label>
                <DateInput required value={formData.date} onChange={(e) => setFormData({ ...formData, date: e.target.value })} />
              </div>
              <div className="space-y-1.5">
                <Label className="text-slate-700 font-medium">Hora <span className="text-red-500">*</span></Label>
                <Input required type="time" value={formData.time} onChange={(e) => setFormData({ ...formData, time: e.target.value })} />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label className="text-slate-700 font-medium">Estado</Label>
              <Select value={formData.status} onValueChange={(val) => setFormData({ ...formData, status: val })}>
                <SelectTrigger className="h-11 border-slate-200 rounded-lg bg-slate-50/50 focus:bg-white transition-colors">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {STATUS_OPTIONS.map(s => (<SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label className="text-slate-700 font-medium">Notas / Motivo</Label>
              <Input value={formData.notes} onChange={(e) => setFormData({ ...formData, notes: e.target.value })} placeholder="Ej: Limpieza de rutina" />
            </div>
            <div className="flex justify-end gap-3 pt-3">
              <Button type="button" variant="outline" onClick={() => setIsModalOpen(false)} className="h-10 px-4 rounded-xl font-semibold">Cancelar</Button>
              <Button type="submit" className="h-10 px-5 bg-dental-600 hover:bg-dental-700 text-white font-semibold rounded-xl transition-colors">
                {editingId ? 'Guardar cambios' : 'Guardar Cita'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Resumen */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="grid grid-cols-3 gap-4">
        <Card className="border border-slate-100 shadow-sm rounded-2xl">
          <CardContent className="p-4">
            <p className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Hoy</p>
            <p className="text-xl font-bold text-slate-900 mt-0.5 leading-tight">{todayCount}</p>
          </CardContent>
        </Card>
        <Card className="border border-slate-100 shadow-sm rounded-2xl">
          <CardContent className="p-4">
            <p className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Próximos 7 días</p>
            <p className="text-xl font-bold text-slate-900 mt-0.5 leading-tight">{thisWeekCount}</p>
          </CardContent>
        </Card>
        <Card className="border border-slate-100 shadow-sm rounded-2xl">
          <CardContent className="p-4">
            <p className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Por confirmar</p>
            <p className={`text-xl font-bold mt-0.5 leading-tight ${pendingCount > 0 ? 'text-yellow-600' : 'text-slate-900'}`}>{pendingCount}</p>
          </CardContent>
        </Card>
      </motion.div>

      {/* Listado */}
      <motion.div initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.1 }}>
      <Card className="shadow-sm border border-slate-200 overflow-hidden rounded-xl">
        <CardHeader className="bg-slate-50/50 border-b border-slate-100 p-5">
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="font-bold text-lg text-slate-900">Agenda</CardTitle>
              <CardDescription className="text-sm">Haz clic en el estado de una cita para cambiarlo</CardDescription>
            </div>
            <div className="flex items-center rounded-lg border border-slate-200 bg-white p-0.5">
              {([['upcoming', 'Próximas'], ['past', 'Pasadas'], ['all', 'Todas']] as [ListFilter, string][]).map(([value, label]) => (
                <button
                  key={value}
                  onClick={() => setFilter(value)}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors ${
                    filter === value ? 'bg-slate-900 text-white' : 'text-slate-500 hover:text-slate-900'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <div className="divide-y divide-slate-50">
            {filtered.length > 0 ? filtered.map((apt) => {
              const d = new Date(apt.date)
              return (
                <div key={apt.id} className="group flex items-center justify-between p-4 md:px-5 hover:bg-slate-50/80 transition-colors gap-4">
                  <div className="flex-1 flex items-center gap-3.5 min-w-0">
                    <div className="w-11 h-11 rounded-lg bg-white border border-slate-200 flex flex-col items-center justify-center shrink-0">
                      <span className="text-[9px] font-semibold text-dental-600 uppercase leading-none">{d.toLocaleDateString('es-ES', { month: 'short' })}</span>
                      <span className="text-base font-bold text-slate-900 leading-none mt-0.5">{d.getDate()}</span>
                    </div>
                    <div className="min-w-0">
                      <p className="font-semibold text-slate-900 text-[15px] leading-tight truncate">{apt.patients?.nombre} {apt.patients?.apellido}</p>
                      <p className="text-sm text-slate-400 mt-0.5 truncate">
                        {d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} · {apt.notes || 'Consulta general'}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {/* Badge de estado desplegable — un clic para cambiar */}
                    <Popover>
                      <PopoverTrigger asChild>
                        <button className={`flex items-center gap-1.5 text-[11px] font-semibold px-2.5 py-1.5 rounded-full border uppercase transition-colors hover:brightness-95 ${statusStyles[apt.status]}`}>
                          <span className={`w-1.5 h-1.5 rounded-full ${statusDot[apt.status]}`} />
                          {apt.status.replace('_', ' ')}
                          <ChevronDown size={11} />
                        </button>
                      </PopoverTrigger>
                      <PopoverContent className="w-40 p-1.5" align="end">
                        {STATUS_OPTIONS.map(s => (
                          <button
                            key={s.value}
                            onClick={() => handleStatusChange(apt, s.value)}
                            className={`w-full flex items-center gap-2 px-2.5 py-1.5 text-[13px] rounded transition-colors ${
                              apt.status === s.value ? 'bg-slate-100 font-semibold text-slate-900' : 'text-slate-600 hover:bg-slate-50'
                            }`}
                          >
                            <span className={`w-1.5 h-1.5 rounded-full ${statusDot[s.value]}`} />
                            {s.label}
                          </button>
                        ))}
                      </PopoverContent>
                    </Popover>

                    <div className="flex items-center opacity-0 group-hover:opacity-100 transition-opacity">
                      <Button variant="ghost" size="icon" title="Recordatorio WhatsApp" className="h-9 w-9 rounded-lg text-green-600 hover:bg-green-50 hover:text-green-700" onClick={() => handleWhatsAppReminder(apt)}>
                        <MessageCircle className="h-4.5 w-4.5" size={18} />
                      </Button>
                      <Button variant="ghost" size="icon" title="Editar cita" className="h-9 w-9 rounded-lg text-blue-600 hover:bg-blue-50 hover:text-blue-700" onClick={() => openEdit(apt)}>
                        <Pencil size={16} />
                      </Button>
                      <Button variant="ghost" size="icon" title="Eliminar cita" className="h-9 w-9 rounded-lg text-red-500 hover:bg-red-50 hover:text-red-600" onClick={() => handleDelete(apt)}>
                        <Trash2 size={16} />
                      </Button>
                    </div>
                  </div>
                </div>
              )
            }) : (
              <div className="p-16 text-center">
                <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-5 text-slate-300">
                  <CalendarIcon size={32} />
                </div>
                <p className="text-slate-900 font-semibold text-lg">
                  {filter === 'past' ? 'Sin citas pasadas' : 'Agenda libre'}
                </p>
                <p className="text-sm text-slate-500 mt-1">
                  {filter === 'past' ? 'Las citas atendidas aparecerán aquí.' : 'No hay citas programadas para mostrar.'}
                </p>
              </div>
            )}
          </div>
        </CardContent>
      </Card>
      </motion.div>
    </div>
  )
}
