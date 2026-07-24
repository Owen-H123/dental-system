import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { Card, CardContent, CardDescription, CardHeader, CardTitle, Button, Input, DateInput, Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, Label } from '@/components/ui'
import { AlertCircle, MessageCircle, ArrowRight } from 'lucide-react'
import { SolesIcon } from '@/components/ui'
import { useAuth } from '@/context/AuthContext'
import { useWhatsApp } from '@/hooks/useWhatsApp'
import { formatCurrency } from '@/lib/utils'
import { listDebts, getMonthCollected, registerPayment } from '@/services'
import type { Treatment } from '@/types'

export default function Debts() {
  const { user } = useAuth()
  const { sendPaymentReminder } = useWhatsApp()
  const [debts, setDebts] = useState<Treatment[]>([])
  const [monthCollected, setMonthCollected] = useState(0)
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [selectedDebt, setSelectedDebt] = useState<Treatment | null>(null)
  const [paymentData, setPaymentData] = useState({
    amount: '', date: new Date().toISOString().split('T')[0], note: ''
  })

  const fetchDebts = async () => {
    const [debtList, collected] = await Promise.all([
      listDebts(user?.id),
      getMonthCollected(user?.id),
    ])
    setDebts(debtList)
    setMonthCollected(collected)
  }

  useEffect(() => { fetchDebts() }, [user])

  const handleCobrarClick = (debt: Treatment) => {
    setSelectedDebt(debt)
    setPaymentData({ amount: debt.remaining_amount.toString(), date: new Date().toISOString().split('T')[0], note: '' })
    setIsModalOpen(true)
  }

  const handlePaymentSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedDebt) return
    const payAmount = parseFloat(paymentData.amount)
    if (payAmount <= 0 || payAmount > selectedDebt.remaining_amount) { alert('Monto inválido'); return }

    const { error } = await registerPayment(user?.id, selectedDebt, {
      amount: payAmount, date: paymentData.date, note: paymentData.note,
    })
    if (error) { console.error(error); alert('Error al registrar el pago'); return }

    setIsModalOpen(false)
    fetchDebts()
  }

  const handleWhatsAppReminder = (debt: Treatment) => {
    const phone = debt.patients?.telefono
    if (!phone) { alert('Sin teléfono registrado.'); return }
    const name = `${debt.patients?.nombre} ${debt.patients?.apellido}`
    sendPaymentReminder(phone, name, debt.title, debt.remaining_amount)
  }

  const totalDebt = debts.reduce((acc, d) => acc + d.remaining_amount, 0)

  return (
    <div className="space-y-6 pb-10">
      <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 font-figtree tracking-tight">Cobranzas</h1>
          <p className="text-sm text-slate-500 mt-0.5">Monitorea y gestiona las cuentas por cobrar de tu clínica</p>
        </div>
      </motion.div>

      <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle className="text-xl font-bold font-figtree text-slate-900">Registrar Pago</DialogTitle>
            <DialogDescription>Ingresa el monto recibido para este tratamiento.</DialogDescription>
          </DialogHeader>
          <form onSubmit={handlePaymentSubmit} className="space-y-6 pt-4">
            {selectedDebt && (
              <div className="p-5 bg-slate-50 rounded-xl border border-slate-100 flex items-center justify-between">
                <div>
                  <p className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider mb-1">Paciente</p>
                  <p className="font-semibold text-slate-900 text-base leading-tight">{selectedDebt.patients?.nombre} {selectedDebt.patients?.apellido}</p>
                  <p className="text-sm text-slate-500 mt-0.5">{selectedDebt.title}</p>
                </div>
                <div className="text-right">
                  <p className="text-[10px] font-semibold text-red-500 uppercase tracking-wider mb-1">Deuda</p>
                  <p className="font-bold text-red-600 text-xl tracking-tight">{formatCurrency(selectedDebt.remaining_amount)}</p>
                </div>
              </div>
            )}
            
            <div className="space-y-2">
              <Label className="text-slate-700 font-bold ml-1">Monto a Pagar (S/) <span className="text-red-500">*</span></Label>
              <div className="relative group">
                <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-dental-500 transition-colors font-black">S/</span>
                <Input required type="number" min="0.01" max={selectedDebt?.remaining_amount || 0} step="0.01" value={paymentData.amount} onChange={(e) => setPaymentData({...paymentData, amount: e.target.value})} className="pl-12 h-12 text-lg font-semibold" />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-6">
              <div className="space-y-2">
                <Label className="text-slate-700 font-bold ml-1">Fecha <span className="text-red-500">*</span></Label>
                <DateInput required value={paymentData.date} onChange={(e) => setPaymentData({...paymentData, date: e.target.value})} />
              </div>
              <div className="space-y-2">
                <Label className="text-slate-700 font-bold ml-1">Referencia</Label>
                <Input value={paymentData.note} onChange={(e) => setPaymentData({...paymentData, note: e.target.value})} placeholder="Efectivo, Visa..." />
              </div>
            </div>
            <div className="flex justify-end gap-3 pt-4">
              <Button type="button" variant="outline" onClick={() => setIsModalOpen(false)} className="h-10 px-4 rounded-xl font-semibold">Cancelar</Button>
              <Button type="submit" className="h-10 px-5 bg-green-600 hover:bg-green-700 text-white font-semibold rounded-xl transition-colors">Confirmar Pago</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card className="border border-slate-100 shadow-sm bg-white rounded-2xl">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl border bg-red-50 text-red-600 border-red-100 shrink-0">
                <AlertCircle size={19} />
              </div>
              <div className="min-w-0">
                <p className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Total por Cobrar</p>
                <p className="text-xl font-bold text-red-600 tracking-tight leading-tight">{formatCurrency(totalDebt)}</p>
                <p className="text-[11px] font-medium text-slate-400">{debts.length} cuentas pendientes</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border border-slate-100 shadow-sm bg-white rounded-2xl">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl border bg-green-50 text-green-600 border-green-100 shrink-0">
                <SolesIcon size={19} />
              </div>
              <div className="min-w-0">
                <p className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Cobrado este Mes</p>
                <p className="text-xl font-bold text-green-600 tracking-tight leading-tight">{formatCurrency(monthCollected)}</p>
                <p className="text-[11px] font-medium text-slate-400">Cartera {debts.length > 5 ? 'requiere atención' : 'sana'}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card className="shadow-sm border border-slate-200 overflow-hidden rounded-xl">
        <CardHeader className="bg-slate-50/50 border-b border-slate-100 p-6">
          <CardTitle className="font-bold text-lg text-slate-900">Detalle de Cuentas</CardTitle>
          <CardDescription className="text-sm">Gestiona el historial de pagos y recordatorios por paciente.</CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          <div className="divide-y divide-slate-50">
            {debts.length > 0 ? debts.map((debt) => {
              const daysOverdue = Math.floor((Date.now() - new Date(debt.created_at).getTime()) / 86400000)
              const isVeryOverdue = daysOverdue > 30
              return (
                <div key={debt.id} className="group flex items-center justify-between p-5 hover:bg-slate-50 transition-colors gap-6">
                  <div className="flex-1 flex items-center gap-4 min-w-0">
                    <div className="w-11 h-11 rounded-full bg-dental-100 text-dental-600 flex items-center justify-center font-bold text-sm shrink-0">
                      {debt.patients?.nombre.charAt(0)}{debt.patients?.apellido.charAt(0)}
                    </div>
                    <div className="min-w-0">
                      <h3 className="font-semibold text-slate-900 text-[15px] leading-tight truncate">{debt.patients?.nombre} {debt.patients?.apellido}</h3>
                      <div className="flex items-center gap-2 mt-1">
                        <span className="text-sm text-slate-400 truncate">{debt.title}</span>
                        <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full uppercase shrink-0 ${isVeryOverdue ? 'bg-red-50 text-red-600 border border-red-100' : 'bg-orange-50 text-orange-600 border border-orange-100'}`}>
                          {daysOverdue} días
                        </span>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-5 shrink-0">
                    <div className="text-right">
                      <p className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider mb-0.5">Deuda</p>
                      <p className="font-bold text-red-600 text-lg tracking-tight">{formatCurrency(debt.remaining_amount)}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Button variant="ghost" size="icon" className="h-10 w-10 rounded-lg text-green-600 hover:bg-green-50 hover:text-green-700" onClick={() => handleWhatsAppReminder(debt)}>
                        <MessageCircle className="h-5 w-5" />
                      </Button>
                      <Button className="h-10 px-4 bg-slate-900 hover:bg-slate-800 text-white font-semibold text-sm rounded-lg transition-colors flex items-center gap-1.5" onClick={() => handleCobrarClick(debt)}>
                        Cobrar <ArrowRight size={14} />
                      </Button>
                    </div>
                  </div>
                </div>
              )
            }) : (
              <div className="p-20 text-center">
                <div className="w-20 h-20 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-6 text-slate-300">
                  <SolesIcon size={40} />
                </div>
                <p className="text-slate-900 font-black text-2xl">Todo al día</p>
                <p className="text-slate-500 mt-2">No hay deudas pendientes actualmente. ¡Buen trabajo!</p>
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
