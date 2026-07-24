import { useState } from 'react'
import { motion } from 'framer-motion'
import { User, Building, Mail, Lock, Save, CheckCircle2 } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle, CardDescription, Button, Input, Label } from '../../components/ui'
import { useAuth } from '../../context/AuthContext'
import { supabase } from '../../lib/supabase'

const IS_DEV_MODE = !import.meta.env.VITE_SUPABASE_URL

export default function Profile() {
  const { user, updateProfile } = useAuth()

  const [profileData, setProfileData] = useState({
    full_name: user?.full_name ?? '',
    clinic_name: user?.clinic_name ?? '',
  })
  const [passwordData, setPasswordData] = useState({ current: '', next: '', confirm: '' })
  const [savingProfile, setSavingProfile] = useState(false)
  const [savingPassword, setSavingPassword] = useState(false)
  const [profileSaved, setProfileSaved] = useState(false)
  const [passwordError, setPasswordError] = useState('')
  const [passwordSaved, setPasswordSaved] = useState(false)

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault()
    setSavingProfile(true)
    try {
      await updateProfile({ full_name: profileData.full_name, clinic_name: profileData.clinic_name })
      setProfileSaved(true)
      setTimeout(() => setProfileSaved(false), 3000)
    } catch {
      alert('No se pudo guardar el perfil.')
    } finally {
      setSavingProfile(false)
    }
  }

  const handleSavePassword = async (e: React.FormEvent) => {
    e.preventDefault()
    setPasswordError('')
    if (passwordData.next !== passwordData.confirm) {
      setPasswordError('Las contraseñas no coinciden.')
      return
    }
    if (passwordData.next.length < 6) {
      setPasswordError('La contraseña debe tener al menos 6 caracteres.')
      return
    }
    if (IS_DEV_MODE) {
      setPasswordSaved(true)
      setPasswordData({ current: '', next: '', confirm: '' })
      setTimeout(() => setPasswordSaved(false), 3000)
      return
    }
    setSavingPassword(true)
    try {
      const { error } = await supabase.auth.updateUser({ password: passwordData.next })
      if (error) throw error
      setPasswordSaved(true)
      setPasswordData({ current: '', next: '', confirm: '' })
      setTimeout(() => setPasswordSaved(false), 3000)
    } catch (err) {
      setPasswordError(err instanceof Error ? err.message : 'No se pudo cambiar la contraseña.')
    } finally {
      setSavingPassword(false)
    }
  }

  return (
    <div className="space-y-6 pb-10 max-w-3xl">
      <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }}>
        <h1 className="text-2xl font-bold text-slate-900 font-figtree tracking-tight">Mi Perfil</h1>
        <p className="text-sm text-slate-500 mt-0.5">Gestiona tu información personal y credenciales de acceso</p>
      </motion.div>

      {/* Avatar + resumen */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }}>
        <Card className="shadow-sm border border-slate-200 rounded-2xl overflow-hidden">
          <CardContent className="p-6 flex items-center gap-5">
            <div className="w-16 h-16 rounded-2xl bg-dental-100 text-dental-600 flex items-center justify-center text-2xl font-black shrink-0">
              {(user?.full_name || user?.email || 'U').charAt(0).toUpperCase()}
            </div>
            <div className="min-w-0">
              <p className="font-bold text-slate-900 text-lg leading-tight truncate">{user?.full_name || 'Sin nombre'}</p>
              <p className="text-sm text-slate-400 mt-0.5 truncate">{user?.email}</p>
              <p className="text-xs font-semibold text-dental-600 mt-1 truncate">{user?.clinic_name || 'Sin clínica'}</p>
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* Datos personales */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
        <Card className="shadow-sm border border-slate-200 rounded-2xl overflow-hidden">
          <CardHeader className="bg-slate-50/50 border-b border-slate-100 p-6">
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-blue-100 text-blue-600 rounded-xl"><User size={20} /></div>
              <div>
                <CardTitle className="font-bold text-base text-slate-900">Información Personal</CardTitle>
                <CardDescription>Nombre y datos de tu consultorio</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="p-6">
            <form onSubmit={handleSaveProfile} className="space-y-5">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div className="space-y-2">
                  <Label className="text-slate-700 font-bold ml-1 flex items-center gap-1.5">
                    <User size={13} className="text-slate-400" /> Nombre completo
                  </Label>
                  <Input
                    value={profileData.full_name}
                    onChange={e => setProfileData(p => ({ ...p, full_name: e.target.value }))}
                    placeholder="Tu nombre"
                    className="h-11"
                  />
                </div>
                <div className="space-y-2">
                  <Label className="text-slate-700 font-bold ml-1 flex items-center gap-1.5">
                    <Building size={13} className="text-slate-400" /> Nombre del consultorio
                  </Label>
                  <Input
                    value={profileData.clinic_name}
                    onChange={e => setProfileData(p => ({ ...p, clinic_name: e.target.value }))}
                    placeholder="Ej: Clínica Dental Sonrisa"
                    className="h-11"
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label className="text-slate-700 font-bold ml-1 flex items-center gap-1.5">
                  <Mail size={13} className="text-slate-400" /> Correo electrónico
                </Label>
                <Input value={user?.email ?? ''} disabled className="h-11 opacity-60" />
                <p className="text-xs text-slate-400 ml-1">El correo no se puede cambiar desde aquí.</p>
              </div>
              <div className="flex justify-end">
                <Button
                  type="submit"
                  disabled={savingProfile}
                  className="h-11 px-6 bg-dental-600 hover:bg-dental-700 text-white font-bold rounded-xl shadow-lg shadow-dental-600/20 transition-all flex items-center gap-2"
                >
                  {profileSaved
                    ? <><CheckCircle2 size={16} /> Guardado</>
                    : <><Save size={16} /> {savingProfile ? 'Guardando...' : 'Guardar cambios'}</>
                  }
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </motion.div>

      {/* Cambiar contraseña */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}>
        <Card className="shadow-sm border border-slate-200 rounded-2xl overflow-hidden">
          <CardHeader className="bg-slate-50/50 border-b border-slate-100 p-6">
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-orange-100 text-orange-600 rounded-xl"><Lock size={20} /></div>
              <div>
                <CardTitle className="font-bold text-base text-slate-900">Contraseña</CardTitle>
                <CardDescription>Cambia tu contraseña de acceso al sistema</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="p-6">
            <form onSubmit={handleSavePassword} className="space-y-5">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div className="space-y-2 md:col-span-2">
                  <Label className="text-slate-700 font-bold ml-1">Nueva contraseña</Label>
                  <Input
                    type="password"
                    value={passwordData.next}
                    onChange={e => setPasswordData(p => ({ ...p, next: e.target.value }))}
                    placeholder="Mínimo 6 caracteres"
                    className="h-11"
                  />
                </div>
                <div className="space-y-2 md:col-span-2">
                  <Label className="text-slate-700 font-bold ml-1">Confirmar nueva contraseña</Label>
                  <Input
                    type="password"
                    value={passwordData.confirm}
                    onChange={e => setPasswordData(p => ({ ...p, confirm: e.target.value }))}
                    placeholder="Repite la contraseña"
                    className="h-11"
                  />
                </div>
              </div>
              {passwordError && (
                <p className="text-sm text-red-500 font-medium">{passwordError}</p>
              )}
              <div className="flex justify-end">
                <Button
                  type="submit"
                  disabled={savingPassword || !passwordData.next}
                  className="h-11 px-6 bg-orange-500 hover:bg-orange-600 text-white font-bold rounded-xl shadow-lg shadow-orange-500/20 transition-all flex items-center gap-2"
                >
                  {passwordSaved
                    ? <><CheckCircle2 size={16} /> Contraseña actualizada</>
                    : <><Lock size={16} /> {savingPassword ? 'Guardando...' : 'Cambiar contraseña'}</>
                  }
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </motion.div>
    </div>
  )
}
