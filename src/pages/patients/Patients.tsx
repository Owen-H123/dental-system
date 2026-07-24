import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Card, CardContent, CardDescription, CardHeader, CardTitle, Button, Input, DateInput, Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger, Label, Textarea } from '@/components/ui'
import { Plus, Edit2, Trash2, Search, MessageCircle, AlertCircle, Stethoscope, Send } from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import { useWhatsApp } from '@/hooks/useWhatsApp'
import { loadTemplates, applyTemplate } from '@/hooks/useWhatsAppTemplates'
import { listPatients, createPatient, deactivatePatient } from '@/services'
import type { Patient } from '@/types'

export default function Patients() {
  const navigate = useNavigate()
  const { user } = useAuth()
  const { sendCustomMessage } = useWhatsApp()
  const [patients, setPatients] = useState<Patient[]>([])
  const [searchTerm, setSearchTerm] = useState('')
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [waPatient, setWaPatient] = useState<Patient | null>(null)
  const [waMessage, setWaMessage] = useState('')

  // Estados para validación
  const [errors, setErrors] = useState({ dni: '', telefono: '' })

  const [formData, setFormData] = useState({
    nombre: '',
    apellido: '',
    dni: '',
    telefono: '',
    email: '',
    fecha_nacimiento: ''
  })

  const fetchPatients = async () => {
    setPatients(await listPatients(user?.id))
  }

  useEffect(() => {
    fetchPatients()
  }, [user])

  const validateForm = () => {
    let isValid = true
    let newErrors = { dni: '', telefono: '' }

    // Validación DNI Perú (Exactamente 8 números)
    if (formData.dni && !/^\d{8}$/.test(formData.dni)) {
      newErrors.dni = 'El DNI debe tener exactamente 8 dígitos.'
      isValid = false
    }

    // Validación Teléfono Perú (Empieza con 9, tiene 9 dígitos, acepta +51 opcional)
    if (formData.telefono && !/^(\+51)?9\d{8}$/.test(formData.telefono.replace(/\s/g, ''))) {
      newErrors.telefono = 'El teléfono debe ser válido (Ej: 987654321 o +51987654321).'
      isValid = false
    }

    setErrors(newErrors)
    return isValid
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!validateForm()) return

    const { error } = await createPatient(user?.id, formData)
    if (error) {
      console.error('Error creating patient:', error)
      alert('Hubo un error al guardar el paciente.')
      return
    }
    setIsModalOpen(false)
    setFormData({ nombre: '', apellido: '', dni: '', telefono: '', email: '', fecha_nacimiento: '' })
    setErrors({ dni: '', telefono: '' })
    fetchPatients()
  }

  const handleDelete = async (patientId: string) => {
    if (!confirm('¿Estás seguro de que quieres eliminar este paciente?')) return
    const { error } = await deactivatePatient(user?.id, patientId)
    if (error) alert('Hubo un error al eliminar el paciente.')
    else fetchPatients()
  }

  const openWhatsAppModal = (patient: Patient) => {
    if (!patient.telefono) {
      alert('Este paciente no tiene número de teléfono registrado.')
      return
    }
    const templates = loadTemplates()
    const msg = applyTemplate(templates.customMessage, {
      nombre: patient.nombre,
      clinica: user?.clinic_name || 'la clínica',
    })
    setWaPatient(patient)
    setWaMessage(msg)
  }

  const handleSendWhatsApp = () => {
    if (!waPatient?.telefono) return
    sendCustomMessage(waPatient.telefono, waMessage)
    setWaPatient(null)
  }

  const filtered = patients.filter((p) =>
    `${p.nombre} ${p.apellido}`.toLowerCase().includes(searchTerm.toLowerCase()) ||
    p.dni?.includes(searchTerm)
  )

  return (
    <div className="space-y-6">
      {/* Modal WhatsApp editable */}
      <Dialog open={!!waPatient} onOpenChange={open => { if (!open) setWaPatient(null) }}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle className="text-xl font-bold font-figtree text-slate-900 flex items-center gap-2">
              <MessageCircle size={20} className="text-green-600" /> Mensaje WhatsApp
            </DialogTitle>
            <DialogDescription>
              Edita el mensaje antes de enviarlo a <span className="font-semibold text-slate-700">{waPatient?.nombre} {waPatient?.apellido}</span>
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 pt-2">
            <Textarea
              value={waMessage}
              onChange={e => setWaMessage(e.target.value)}
              className="min-h-[180px] rounded-xl border-slate-200 bg-slate-50/50 focus:bg-white transition-all text-sm leading-relaxed resize-none"
            />
            <div className="flex justify-end gap-3">
              <Button type="button" variant="outline" onClick={() => setWaPatient(null)} className="h-10 px-4 rounded-xl font-semibold">Cancelar</Button>
              <Button onClick={handleSendWhatsApp} className="h-10 px-5 bg-green-600 hover:bg-green-700 text-white font-semibold rounded-xl transition-colors flex items-center gap-1.5">
                <Send size={15} /> Abrir WhatsApp
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 font-figtree tracking-tight">Pacientes</h1>
          <p className="text-sm text-slate-500 mt-0.5">Gestiona el historial y datos de contacto de tus pacientes</p>
        </div>
        <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
          <DialogTrigger asChild>
            <Button className="h-10 px-4 bg-dental-600 hover:bg-dental-700 text-white font-semibold rounded-xl transition-colors flex items-center gap-1.5 text-sm">
              <Plus size={15} />
              Nuevo Paciente
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-[600px]">
            <DialogHeader>
              <DialogTitle className="text-xl font-bold font-figtree text-slate-900">Agregar Nuevo Paciente</DialogTitle>
              <DialogDescription>Ingresa los datos personales y de contacto del paciente.</DialogDescription>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-6 pt-4">
              <div className="grid grid-cols-2 gap-6">
                <div className="space-y-2">
                  <Label htmlFor="nombre" className="text-slate-700 font-bold ml-1">Nombre <span className="text-red-500">*</span></Label>
                  <Input id="nombre" required value={formData.nombre} onChange={(e) => setFormData({...formData, nombre: e.target.value})} placeholder="Ej: Juan" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="apellido" className="text-slate-700 font-bold ml-1">Apellido <span className="text-red-500">*</span></Label>
                  <Input id="apellido" required value={formData.apellido} onChange={(e) => setFormData({...formData, apellido: e.target.value})} placeholder="Ej: Pérez" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-6">
                <div className="space-y-2">
                  <Label htmlFor="dni" className="text-slate-700 font-bold ml-1">DNI</Label>
                  <Input id="dni" value={formData.dni} onChange={(e) => setFormData({...formData, dni: e.target.value})} placeholder="8 dígitos" />
                  {errors.dni && (
                    <p className="text-xs text-red-500 mt-1 flex items-center gap-1 font-medium"><AlertCircle size={12}/> {errors.dni}</p>
                  )}
                </div>
                <div className="space-y-2">
                  <Label htmlFor="telefono" className="text-slate-700 font-bold ml-1">Teléfono (WhatsApp)</Label>
                  <Input id="telefono" value={formData.telefono} onChange={(e) => setFormData({...formData, telefono: e.target.value})} placeholder="987654321" />
                  {errors.telefono && (
                    <p className="text-xs text-red-500 mt-1 flex items-center gap-1 font-medium"><AlertCircle size={12}/> {errors.telefono}</p>
                  )}
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="email" className="text-slate-700 font-bold ml-1">Email</Label>
                <Input id="email" type="email" value={formData.email} onChange={(e) => setFormData({...formData, email: e.target.value})} placeholder="ejemplo@correo.com" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="fecha_nacimiento" className="text-slate-700 font-bold ml-1">Fecha de Nacimiento</Label>
                <DateInput id="fecha_nacimiento" value={formData.fecha_nacimiento} onChange={(e) => setFormData({...formData, fecha_nacimiento: e.target.value})} />
              </div>
              <div className="flex justify-end gap-3 pt-4">
                <Button type="button" variant="outline" onClick={() => setIsModalOpen(false)} className="h-10 px-4 rounded-xl font-semibold">Cancelar</Button>
                <Button type="submit" className="h-10 px-5 bg-dental-600 hover:bg-dental-700 text-white font-semibold rounded-xl transition-colors">Guardar Paciente</Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </motion.div>

      {/* Búsqueda */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }} className="relative group">
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-400 group-focus-within:text-dental-500 transition-colors" />
        <Input
          placeholder="Buscar paciente por nombre, apellido o DNI..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="h-11 pl-12 bg-white border-slate-200 shadow-sm text-sm rounded-lg"
        />
      </motion.div>

      {/* Tabla */}
      <motion.div initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.1 }}>
      <Card className="shadow-sm border border-slate-200 overflow-hidden rounded-xl">
        <CardHeader className="bg-slate-50/50 border-b border-slate-100 p-6">
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="font-bold text-lg text-slate-900">Directorio de Pacientes</CardTitle>
              <CardDescription className="text-slate-500 text-sm mt-1">Total: <span className="font-semibold text-slate-900">{filtered.length}</span> pacientes registrados</CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="bg-slate-50/30 border-b border-slate-100">
                  <th className="text-left py-4 px-6 font-bold text-slate-500 uppercase tracking-wider text-xs">Paciente</th>
                  <th className="text-left py-4 px-6 font-bold text-slate-500 uppercase tracking-wider text-xs">Identificación</th>
                  <th className="text-left py-4 px-6 font-bold text-slate-500 uppercase tracking-wider text-xs">Contacto</th>
                  <th className="text-right py-4 px-6 font-bold text-slate-500 uppercase tracking-wider text-xs">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {filtered.length > 0 ? (
                  filtered.map((patient) => (
                    <tr key={patient.id} className="group hover:bg-slate-50/80 transition-all">
                      <td className="py-4 px-6">
                        <button
                          onClick={() => navigate(`/patients/${patient.id}`)}
                          className="flex items-center gap-4 text-left group/name"
                        >
                          <div className="w-10 h-10 rounded-full bg-dental-100 text-dental-600 flex items-center justify-center font-bold text-sm">
                            {patient.nombre.charAt(0)}{patient.apellido.charAt(0)}
                          </div>
                          <div>
                            <p className="font-semibold text-slate-900 text-[15px] leading-tight group-hover/name:text-dental-600 transition-colors">{patient.nombre} {patient.apellido}</p>
                            <p className="text-sm text-slate-400 mt-0.5">Ver ficha completa</p>
                          </div>
                        </button>
                      </td>
                      <td className="py-4 px-6">
                        <div className="flex flex-col">
                          <span className="text-slate-700 font-bold text-base">{patient.dni || '-'}</span>
                          <span className="text-xs text-slate-400 uppercase font-bold tracking-tighter">DNI / Pasaporte</span>
                        </div>
                      </td>
                      <td className="py-4 px-6">
                        <div className="flex flex-col">
                          <span className="text-slate-700 font-semibold">{patient.telefono || '-'}</span>
                          <span className="text-sm text-slate-400">{patient.email || '-'}</span>
                        </div>
                      </td>
                      <td className="py-4 px-6">
                        <div className="flex gap-2 justify-end opacity-0 group-hover:opacity-100 transition-opacity">
                          <Button
                            variant="ghost"
                            size="icon"
                            className="text-dental-600 hover:text-dental-700 hover:bg-dental-50 rounded-xl transition-all"
                            title="Abrir odontograma"
                            onClick={() => navigate(`/patients/${patient.id}/odontogram`)}
                          >
                            <Stethoscope className="h-5 w-5" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="text-green-600 hover:text-green-700 hover:bg-green-50 rounded-xl transition-all"
                            onClick={() => openWhatsAppModal(patient)}
                          >
                            <MessageCircle className="h-5 w-5" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="text-blue-600 hover:text-blue-700 hover:bg-blue-50 rounded-xl transition-all"
                            title="Ver ficha / editar"
                            onClick={() => navigate(`/patients/${patient.id}`)}
                          >
                            <Edit2 className="h-5 w-5" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="text-red-500 hover:text-red-700 hover:bg-red-50 rounded-xl transition-all"
                            onClick={() => handleDelete(patient.id)}
                          >
                            <Trash2 className="h-5 w-5" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={4} className="text-center py-20">
                      <div className="max-w-xs mx-auto">
                        <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-4">
                          <Search className="h-8 w-8 text-slate-300" />
                        </div>
                        <p className="text-slate-900 font-semibold text-lg">Sin resultados</p>
                        <p className="text-slate-500 mt-2">No pudimos encontrar pacientes con ese criterio de búsqueda.</p>
                      </div>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
      </motion.div>
    </div>
  )
}
