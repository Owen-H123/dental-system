import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { Card, CardContent, CardHeader, CardTitle, CardDescription, Button, Input, Label, Textarea } from '../../components/ui'
import { Save, Building, Clock, Calendar, MessageCircle, CheckCircle2, RotateCcw } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { loadTemplates, saveTemplates, loadSelfNumber, saveSelfNumber, DEFAULT_TEMPLATES, WaTemplates } from '../../hooks/useWhatsAppTemplates'

const HOURS_KEY = 'dental_clinic_hours'
const PARAMS_KEY = 'dental_clinic_params'

interface ClinicHour { open: string; close: string; active: boolean }

const DEFAULT_HOURS: Record<string, ClinicHour> = {
  Lunes:     { open: '09:00', close: '18:00', active: true },
  Martes:    { open: '09:00', close: '18:00', active: true },
  Miércoles: { open: '09:00', close: '18:00', active: true },
  Jueves:    { open: '09:00', close: '18:00', active: true },
  Viernes:   { open: '09:00', close: '18:00', active: true },
  Sábado:    { open: '09:00', close: '14:00', active: true },
  Domingo:   { open: '09:00', close: '13:00', active: false },
}

function loadHours(): Record<string, ClinicHour> {
  try {
    const s = localStorage.getItem(HOURS_KEY)
    return s ? { ...DEFAULT_HOURS, ...JSON.parse(s) } : { ...DEFAULT_HOURS }
  } catch { return { ...DEFAULT_HOURS } }
}

function loadParams() {
  try {
    const s = localStorage.getItem(PARAMS_KEY)
    return s ? JSON.parse(s) : { duration: '30', break: '15' }
  } catch { return { duration: '30', break: '15' } }
}

const TEMPLATE_LABELS: Record<keyof WaTemplates, { label: string; hint: string }> = {
  appointmentReminder: {
    label: 'Recordatorio de Cita',
    hint: 'Variables: {nombre}, {clinica}, {fecha}, {hora}',
  },
  paymentReminder: {
    label: 'Recordatorio de Pago',
    hint: 'Variables: {nombre}, {clinica}, {monto}, {tratamiento}',
  },
  customMessage: {
    label: 'Mensaje General al Paciente',
    hint: 'Variables: {nombre}',
  },
}

export default function Settings() {
  const { user, updateProfile } = useAuth()

  // Clínica
  const [clinicData, setClinicData] = useState({
    clinic_name: user?.clinic_name ?? '',
    full_name: user?.full_name ?? '',
  })
  const [savingClinic, setSavingClinic] = useState(false)
  const [clinicSaved, setClinicSaved] = useState(false)

  // Horarios
  const [hours, setHours] = useState<Record<string, ClinicHour>>(loadHours)
  const [params, setParams] = useState(loadParams)
  const [hoursSaved, setHoursSaved] = useState(false)

  // Plantillas WA
  const [templates, setTemplates] = useState<WaTemplates>(loadTemplates)
  const [templatesSaved, setTemplatesSaved] = useState(false)
  const [selfNumber, setSelfNumber] = useState<string>(loadSelfNumber)

  useEffect(() => {
    if (user) {
      setClinicData({ clinic_name: user.clinic_name ?? '', full_name: user.full_name ?? '' })
    }
  }, [user])

  const handleSaveClinic = async (e: React.FormEvent) => {
    e.preventDefault()
    setSavingClinic(true)
    try {
      await updateProfile({ clinic_name: clinicData.clinic_name, full_name: clinicData.full_name })
      setClinicSaved(true)
      setTimeout(() => setClinicSaved(false), 3000)
    } catch { alert('No se pudo guardar.') }
    finally { setSavingClinic(false) }
  }

  const handleSaveHours = () => {
    localStorage.setItem(HOURS_KEY, JSON.stringify(hours))
    localStorage.setItem(PARAMS_KEY, JSON.stringify(params))
    setHoursSaved(true)
    setTimeout(() => setHoursSaved(false), 3000)
  }

  const handleSaveTemplates = () => {
    saveTemplates(templates)
    saveSelfNumber(selfNumber)
    setTemplatesSaved(true)
    setTimeout(() => setTemplatesSaved(false), 3000)
  }

  const resetTemplate = (key: keyof WaTemplates) => {
    setTemplates(t => ({ ...t, [key]: DEFAULT_TEMPLATES[key] }))
  }

  return (
    <div className="space-y-6 pb-10 max-w-5xl">
      <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 font-figtree tracking-tight">Configuración</h1>
          <p className="text-sm text-slate-500 mt-0.5">Personaliza el comportamiento de tu clínica dental</p>
        </div>
      </motion.div>

      {/* Perfil de la clínica */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }}>
        <Card className="shadow-sm border border-slate-200 rounded-2xl overflow-hidden">
          <CardHeader className="bg-slate-50/50 border-b border-slate-100 p-6">
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-blue-100 text-blue-600 rounded-xl"><Building size={20} /></div>
              <div>
                <CardTitle className="font-bold text-base text-slate-900">Perfil de la Clínica</CardTitle>
                <CardDescription>Nombre que aparece en mensajes y reportes</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="p-6">
            <form onSubmit={handleSaveClinic} className="space-y-5">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div className="space-y-2">
                  <Label className="text-slate-700 font-bold ml-1">Nombre del Consultorio</Label>
                  <Input
                    value={clinicData.clinic_name}
                    onChange={e => setClinicData(p => ({ ...p, clinic_name: e.target.value }))}
                    placeholder="Ej: Clínica Dental Sonrisa"
                    className="h-11"
                  />
                </div>
                <div className="space-y-2">
                  <Label className="text-slate-700 font-bold ml-1">Tu nombre (Odontólogo)</Label>
                  <Input
                    value={clinicData.full_name}
                    onChange={e => setClinicData(p => ({ ...p, full_name: e.target.value }))}
                    placeholder="Ej: Dr. Juan Pérez"
                    className="h-11"
                  />
                </div>
              </div>
              <div className="flex justify-end">
                <Button
                  type="submit"
                  disabled={savingClinic}
                  className="h-11 px-6 bg-dental-600 hover:bg-dental-700 text-white font-bold rounded-xl shadow-lg shadow-dental-600/20 transition-all flex items-center gap-2"
                >
                  {clinicSaved
                    ? <><CheckCircle2 size={16} /> Guardado</>
                    : <><Save size={16} /> {savingClinic ? 'Guardando...' : 'Guardar'}</>
                  }
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </motion.div>

      {/* Horarios + Parámetros */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Horarios */}
        <Card className="shadow-sm border border-slate-200 rounded-2xl overflow-hidden">
          <CardHeader className="bg-slate-50/50 border-b border-slate-100 p-6">
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-orange-100 text-orange-600 rounded-xl"><Clock size={20} /></div>
              <div>
                <CardTitle className="font-bold text-base text-slate-900">Horarios</CardTitle>
                <CardDescription>Días y horas de atención</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="p-5 space-y-2">
            {Object.entries(hours).map(([day, h]) => (
              <div key={day} className={`flex items-center gap-3 p-3 rounded-xl transition-colors ${h.active ? 'hover:bg-slate-50' : 'opacity-50'}`}>
                <button
                  type="button"
                  onClick={() => setHours(prev => ({ ...prev, [day]: { ...prev[day], active: !prev[day].active } }))}
                  className={`w-4 h-4 rounded border-2 shrink-0 transition-colors ${h.active ? 'bg-dental-600 border-dental-600' : 'border-slate-300'}`}
                />
                <span className="font-semibold text-slate-700 w-24 text-sm">{day}</span>
                <div className="flex items-center gap-2 ml-auto">
                  <Input
                    type="time"
                    value={h.open}
                    disabled={!h.active}
                    onChange={e => setHours(p => ({ ...p, [day]: { ...p[day], open: e.target.value } }))}
                    className="w-28 h-9 text-center font-bold text-sm"
                  />
                  <span className="text-slate-300 text-xs">—</span>
                  <Input
                    type="time"
                    value={h.close}
                    disabled={!h.active}
                    onChange={e => setHours(p => ({ ...p, [day]: { ...p[day], close: e.target.value } }))}
                    className="w-28 h-9 text-center font-bold text-sm"
                  />
                </div>
              </div>
            ))}
          </CardContent>
        </Card>

        {/* Parámetros de citas */}
        <Card className="shadow-sm border border-slate-200 rounded-2xl overflow-hidden">
          <CardHeader className="bg-slate-50/50 border-b border-slate-100 p-6">
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-purple-100 text-purple-600 rounded-xl"><Calendar size={20} /></div>
              <div>
                <CardTitle className="font-bold text-base text-slate-900">Parámetros de Agenda</CardTitle>
                <CardDescription>Tiempos de atención y descanso</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="p-6 space-y-6">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-bold text-slate-900">Duración por Defecto</p>
                  <p className="text-sm text-slate-500">Tiempo estimado por consulta</p>
                </div>
                <div className="flex items-center gap-2">
                  <Input
                    type="number"
                    value={params.duration}
                    onChange={e => setParams((p: typeof params) => ({ ...p, duration: e.target.value }))}
                    className="w-24 h-11 text-center font-black"
                  />
                  <span className="text-sm font-bold text-slate-400 uppercase">min</span>
                </div>
              </div>
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-bold text-slate-900">Intervalo de Descanso</p>
                  <p className="text-sm text-slate-500">Tiempo entre pacientes</p>
                </div>
                <div className="flex items-center gap-2">
                  <Input
                    type="number"
                    value={params.break}
                    onChange={e => setParams((p: typeof params) => ({ ...p, break: e.target.value }))}
                    className="w-24 h-11 text-center font-black"
                  />
                  <span className="text-sm font-bold text-slate-400 uppercase">min</span>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* Botón guardar horarios */}
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.15 }} className="flex justify-end -mt-2">
        <Button
          onClick={handleSaveHours}
          className="h-11 px-6 bg-slate-800 hover:bg-slate-900 text-white font-bold rounded-xl transition-all flex items-center gap-2"
        >
          {hoursSaved ? <><CheckCircle2 size={16} /> Guardado</> : <><Save size={16} /> Guardar horarios y parámetros</>}
        </Button>
      </motion.div>

      {/* Plantillas de WhatsApp */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
        <Card className="shadow-sm border border-slate-200 rounded-2xl overflow-hidden">
          <CardHeader className="bg-slate-50/50 border-b border-slate-100 p-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-2.5 bg-green-100 text-green-600 rounded-xl"><MessageCircle size={20} /></div>
                <div>
                  <CardTitle className="font-bold text-base text-slate-900">Plantillas de WhatsApp</CardTitle>
                  <CardDescription>Personaliza los mensajes que se envían a los pacientes</CardDescription>
                </div>
              </div>
            </div>
          </CardHeader>
          <CardContent className="p-6 space-y-6">
            <div className="p-4 bg-green-50 border border-green-100 rounded-xl text-sm text-green-800 font-medium">
              💡 Usa variables entre llaves para personalizar el mensaje. Al enviarse, se reemplazarán automáticamente con los datos reales del paciente.
            </div>

            {/* Número propio para auto-enviarse reportes */}
            <div className="space-y-2 p-4 bg-slate-50/70 border border-slate-100 rounded-xl">
              <Label className="text-slate-700 font-bold">Mi número de WhatsApp</Label>
              <p className="text-xs text-slate-400">
                Con este número configurado, desde <span className="font-semibold text-slate-600">Reportes</span> podrás enviarte el resumen a tu propio WhatsApp con un solo clic (sin elegir contacto).
              </p>
              <Input
                value={selfNumber}
                onChange={e => setSelfNumber(e.target.value)}
                placeholder="Ej: 987654321 o +51987654321"
                className="h-11 max-w-sm bg-white"
              />
            </div>

            {(Object.keys(TEMPLATE_LABELS) as (keyof WaTemplates)[]).map(key => (
              <div key={key} className="space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <Label className="text-slate-700 font-bold">{TEMPLATE_LABELS[key].label}</Label>
                    <p className="text-xs text-slate-400 mt-0.5 font-mono">{TEMPLATE_LABELS[key].hint}</p>
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={() => resetTemplate(key)}
                    className="h-8 px-3 text-xs text-slate-400 hover:text-slate-700 flex items-center gap-1.5"
                  >
                    <RotateCcw size={12} /> Restablecer
                  </Button>
                </div>
                <Textarea
                  value={templates[key]}
                  onChange={e => setTemplates(t => ({ ...t, [key]: e.target.value }))}
                  className="min-h-[120px] rounded-xl border-slate-200 bg-slate-50/50 focus:bg-white transition-all font-mono text-sm leading-relaxed resize-none"
                />
              </div>
            ))}

            <div className="flex justify-end pt-2">
              <Button
                onClick={handleSaveTemplates}
                className="h-11 px-6 bg-green-600 hover:bg-green-700 text-white font-bold rounded-xl shadow-lg shadow-green-600/20 transition-all flex items-center gap-2"
              >
                {templatesSaved
                  ? <><CheckCircle2 size={16} /> Plantillas guardadas</>
                  : <><Save size={16} /> Guardar plantillas</>
                }
              </Button>
            </div>
          </CardContent>
        </Card>
      </motion.div>
    </div>
  )
}
