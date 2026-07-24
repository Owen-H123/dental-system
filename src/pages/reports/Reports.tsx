import { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  LineChart, Line, BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
} from 'recharts';
import { MessageCircle, Users, Calendar, Filter, AlertCircle, Send, Smartphone } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { formatCurrency } from '@/lib/utils';
import { loadSelfNumber } from '@/hooks/useWhatsAppTemplates';
import { openWhatsApp } from '@/hooks/useWhatsApp';
import { getReportData } from '@/services';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
  Button, StatCard, SolesIcon,
  Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle,
  Textarea,
} from '@/components/ui';

type DateRange = 'week' | 'month' | 'quarter' | 'year';

const RANGE_LABELS: Record<DateRange, string> = {
  week: 'Última semana',
  month: 'Último mes',
  quarter: 'Último trimestre',
  year: 'Último año',
};

const PIE_COLORS = ['#0ea5e9', '#10b981', '#f59e0b', '#8b5cf6', '#f43f5e'];

function rangeStart(range: DateRange): Date {
  const d = new Date();
  if (range === 'week') d.setDate(d.getDate() - 6);
  else if (range === 'month') d.setMonth(d.getMonth() - 1);
  else if (range === 'quarter') d.setMonth(d.getMonth() - 3);
  else d.setFullYear(d.getFullYear() - 1);
  d.setHours(0, 0, 0, 0);
  return d;
}

interface PaymentRow { amount: number; date: string }
interface AppointmentRow { date: string; status: string }
interface TreatmentRow { title: string; remaining_amount: number; created_at: string }

const Reports = () => {
  const { user } = useAuth();
  const [dateRange, setDateRange] = useState<DateRange>('month');
  const [payments, setPayments] = useState<PaymentRow[]>([]);
  const [appointments, setAppointments] = useState<AppointmentRow[]>([]);
  const [treatments, setTreatments] = useState<TreatmentRow[]>([]);
  const [newPatients, setNewPatients] = useState(0);
  const [loading, setLoading] = useState(true);
  const [shareOpen, setShareOpen] = useState(false);
  const [shareMessage, setShareMessage] = useState('');

  useEffect(() => {
    if (!user) return;
    const start = rangeStart(dateRange);
    const startDate = start.toISOString().split('T')[0];
    const startISO = start.toISOString();

    const load = async () => {
      setLoading(true);
      const data = await getReportData(user.id, startDate, startISO);
      setPayments(data.payments);
      setAppointments(data.appointments);
      setTreatments(data.treatments);
      setNewPatients(data.newPatients);
      setLoading(false);
    };
    load();
  }, [user, dateRange]);

  // ── Métricas ──────────────────────────────────────────────
  const totalRevenue = useMemo(
    () => payments.reduce((acc, p) => acc + Number(p.amount), 0),
    [payments]
  );
  const attendedCount = useMemo(
    () => appointments.filter(a => a.status === 'atendida').length,
    [appointments]
  );
  const pendingToCollect = useMemo(
    () => treatments.reduce((acc, t) => acc + Math.max(0, Number(t.remaining_amount)), 0),
    [treatments]
  );

  // ── Ingresos en el tiempo (por día en semana/mes, por mes en trimestre/año) ──
  const revenueSeries = useMemo(() => {
    const byDay = dateRange === 'week' || dateRange === 'month';
    const grouped: Record<string, number> = {};
    const start = rangeStart(dateRange);
    const now = new Date();

    if (byDay) {
      for (let d = new Date(start); d <= now; d.setDate(d.getDate() + 1)) {
        grouped[d.toISOString().split('T')[0]] = 0;
      }
      payments.forEach(p => {
        const key = p.date;
        if (grouped[key] !== undefined) grouped[key] += Number(p.amount);
      });
      return Object.keys(grouped).map(key => ({
        name: new Date(key + 'T12:00:00').toLocaleDateString('es-PE', { day: 'numeric', month: 'short' }),
        ingresos: grouped[key],
      }));
    }

    for (let d = new Date(start.getFullYear(), start.getMonth(), 1); d <= now; d.setMonth(d.getMonth() + 1)) {
      grouped[`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`] = 0;
    }
    payments.forEach(p => {
      const key = p.date.slice(0, 7);
      if (grouped[key] !== undefined) grouped[key] += Number(p.amount);
    });
    return Object.keys(grouped).map(key => ({
      name: new Date(key + '-15T12:00:00').toLocaleDateString('es-PE', { month: 'short', year: '2-digit' }),
      ingresos: grouped[key],
    }));
  }, [payments, dateRange]);

  // ── Distribución de tratamientos registrados en el rango ──
  const treatmentDistribution = useMemo(() => {
    const start = rangeStart(dateRange);
    const counts: Record<string, number> = {};
    treatments
      .filter(t => new Date(t.created_at) >= start)
      .forEach(t => {
        const key = t.title.trim();
        counts[key] = (counts[key] ?? 0) + 1;
      });
    const sorted = Object.entries(counts).sort((a, b) => b[1] - a[1]);
    const top = sorted.slice(0, 4).map(([name, value], i) => ({ name, value, color: PIE_COLORS[i] }));
    const restSum = sorted.slice(4).reduce((acc, [, v]) => acc + v, 0);
    if (restSum > 0) top.push({ name: 'Otros', value: restSum, color: PIE_COLORS[4] });
    return top;
  }, [treatments, dateRange]);

  // ── Citas por día de semana ───────────────────────────────
  const appointmentSeries = useMemo(() => {
    const days = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sab', 'Dom'];
    const base = days.map(day => ({ day, completadas: 0, pendientes: 0, canceladas: 0 }));
    appointments.forEach(a => {
      const idx = (new Date(a.date).getDay() + 6) % 7; // lunes = 0
      if (a.status === 'atendida') base[idx].completadas++;
      else if (a.status === 'cancelada' || a.status === 'no_asistio') base[idx].canceladas++;
      else base[idx].pendientes++;
    });
    return base;
  }, [appointments]);

  const stats = [
    { title: 'Ingresos', value: formatCurrency(totalRevenue), icon: SolesIcon, note: RANGE_LABELS[dateRange], box: 'bg-blue-50 text-blue-600 border-blue-100' },
    { title: 'Pacientes Nuevos', value: newPatients.toString(), icon: Users, note: RANGE_LABELS[dateRange], box: 'bg-emerald-50 text-emerald-600 border-emerald-100' },
    { title: 'Citas Atendidas', value: attendedCount.toString(), icon: Calendar, note: RANGE_LABELS[dateRange], box: 'bg-purple-50 text-purple-600 border-purple-100' },
    { title: 'Por Cobrar', value: formatCurrency(pendingToCollect), icon: AlertCircle, note: 'Cartera actual', box: 'bg-amber-50 text-amber-600 border-amber-100' },
  ];

  const openShareModal = () => {
    const clinicName = user?.clinic_name || 'nuestra Clínica Dental';
    const dateStr = new Date().toLocaleDateString('es-PE', { day: 'numeric', month: 'long' });
    const msg =
      `📊 *Reporte de Gestión - ${clinicName}*\n\n` +
      `Hola, te comparto el resumen del periodo *${RANGE_LABELS[dateRange].toLowerCase()}* (${dateStr}):\n\n` +
      `💰 *Ingresos:* ${formatCurrency(totalRevenue)}\n` +
      `👥 *Pacientes nuevos:* ${newPatients}\n` +
      `📅 *Citas atendidas:* ${attendedCount}\n` +
      `⏳ *Pendiente por cobrar:* ${formatCurrency(pendingToCollect)}\n\n` +
      `_Reporte generado con DentalPro_ 🦷✨`;
    setShareMessage(msg);
    setShareOpen(true);
  };

  const selfNumber = loadSelfNumber();

  // Enviar directo a mi propio WhatsApp (número configurado en Ajustes)
  const handleSendToSelf = () => {
    openWhatsApp(selfNumber, shareMessage);
    setShareOpen(false);
  };

  // Elegir contacto manualmente en WhatsApp
  const handleSendShare = () => {
    window.open(`https://wa.me/?text=${encodeURIComponent(shareMessage)}`, '_blank');
    setShareOpen(false);
  };

  return (
    <div className="space-y-6 pb-10">
      {/* Modal preview compartir */}
      <Dialog open={shareOpen} onOpenChange={setShareOpen}>
        <DialogContent className="sm:max-w-[520px]">
          <DialogHeader>
            <DialogTitle className="text-xl font-bold font-figtree text-slate-900 flex items-center gap-2">
              <MessageCircle size={20} className="text-green-600" /> Compartir Reporte
            </DialogTitle>
            <DialogDescription>
              Revisa y edita el mensaje antes de enviarlo por WhatsApp. Se abrirá para que elijas el destinatario.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 pt-2">
            <Textarea
              value={shareMessage}
              onChange={e => setShareMessage(e.target.value)}
              className="min-h-[200px] rounded-xl border-slate-200 bg-slate-50/50 focus:bg-white transition-all font-mono text-sm leading-relaxed resize-none"
            />
            <p className="text-xs text-slate-400">💡 El texto en <span className="font-bold">*asteriscos*</span> aparecerá en negrita en WhatsApp.</p>
            {!selfNumber && (
              <p className="text-xs text-slate-500 bg-slate-50 border border-slate-100 rounded-xl p-3">
                📱 Configura <span className="font-semibold">tu número de WhatsApp</span> en{' '}
                <Link to="/settings" className="font-bold text-dental-600 hover:underline">Configuración</Link>{' '}
                para enviarte los reportes a ti mismo con un clic.
              </p>
            )}
            <div className="flex flex-wrap justify-end gap-3">
              <Button type="button" variant="outline" onClick={() => setShareOpen(false)} className="h-10 px-4 rounded-xl font-semibold">Cancelar</Button>
              <Button variant="outline" onClick={handleSendShare} className="h-10 px-4 rounded-xl font-semibold flex items-center gap-1.5 border-green-200 text-green-700 hover:bg-green-50">
                <Send size={15} /> Elegir contacto
              </Button>
              {selfNumber && (
                <Button onClick={handleSendToSelf} className="h-10 px-5 bg-green-600 hover:bg-green-700 text-white font-semibold rounded-xl transition-colors flex items-center gap-1.5">
                  <Smartphone size={15} /> Enviar a mi WhatsApp
                </Button>
              )}
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 font-figtree tracking-tight">Análisis & Reportes</h1>
          <p className="text-sm text-slate-500 mt-0.5">Visualiza el crecimiento y rendimiento de tu clínica dental</p>
        </div>
        <div className="flex gap-3">
          <Button onClick={openShareModal} className="h-10 px-4 bg-green-600 hover:bg-green-700 text-white font-semibold rounded-xl flex items-center gap-1.5 text-sm transition-colors">
            <MessageCircle size={15} /> Compartir Resumen
          </Button>
        </div>
      </motion.div>

      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
        {stats.map((stat, index) => {
          const Icon = stat.icon;
          return (
            <StatCard
              key={index}
              icon={<Icon size={19} />}
              label={stat.title}
              value={loading ? '—' : stat.value}
              note={stat.note}
              boxClass={stat.box}
            />
          );
        })}
      </motion.div>

      <div className="space-y-8">
        <div className="flex justify-end">
          <div className="w-64">
            <Select value={dateRange} onValueChange={(v) => setDateRange(v as DateRange)}>
              <SelectTrigger className="h-12 bg-white rounded-xl shadow-sm border border-slate-200 font-bold text-slate-700">
                <div className="flex items-center gap-2">
                  <Filter size={18} className="text-slate-400" />
                  <SelectValue placeholder="Rango de fecha" />
                </div>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="week">Última semana</SelectItem>
                <SelectItem value="month">Último mes</SelectItem>
                <SelectItem value="quarter">Último trimestre</SelectItem>
                <SelectItem value="year">Último año</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        <motion.div initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }} className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
          <div className="flex items-center justify-between mb-10">
            <div>
              <h2 className="text-lg font-bold text-slate-900 tracking-tight">Ingresos</h2>
              <p className="text-slate-400 font-bold uppercase text-xs tracking-widest mt-1">Cobros registrados · {RANGE_LABELS[dateRange]}</p>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-full bg-blue-500"></div>
              <span className="text-xs font-black text-slate-500 uppercase tracking-widest">Ingresos (S/)</span>
            </div>
          </div>
          <div className="h-[400px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={revenueSeries} margin={{ top: 0, right: 0, left: -10, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: '#94a3b8', fontWeight: 700, fontSize: 12 }} dy={10} />
                <YAxis axisLine={false} tickLine={false} tick={{ fill: '#94a3b8', fontWeight: 700, fontSize: 12 }} tickFormatter={(val) => `S/ ${val}`} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#fff', border: '1px solid #f1f5f9', borderRadius: '16px', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)', padding: '12px' }}
                  itemStyle={{ fontWeight: 900 }}
                  formatter={(value: number) => [formatCurrency(value), 'Ingresos']}
                />
                <Line name="Ingresos" type="monotone" dataKey="ingresos" stroke="#3b82f6" strokeWidth={4} dot={{ r: 4, fill: '#fff', stroke: '#3b82f6', strokeWidth: 3 }} activeDot={{ r: 7, strokeWidth: 0 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </motion.div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <motion.div initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.1 }} className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
            <h2 className="text-lg font-bold text-slate-900 mb-2 tracking-tight">Distribución de Servicios</h2>
            <p className="text-slate-400 font-bold uppercase text-xs tracking-widest mb-10">Tratamientos registrados · {RANGE_LABELS[dateRange]}</p>
            <div className="h-[300px] w-full">
              {treatmentDistribution.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={treatmentDistribution} cx="50%" cy="50%" labelLine={false} innerRadius={80} outerRadius={120} paddingAngle={8} dataKey="value">
                      {treatmentDistribution.map((entry, index) => (<Cell key={`cell-${index}`} fill={entry.color} />))}
                    </Pie>
                    <Tooltip contentStyle={{ backgroundColor: '#fff', border: 'none', borderRadius: '16px', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }} />
                    <Legend iconType="circle" layout="vertical" verticalAlign="middle" align="right" wrapperStyle={{ fontWeight: 800, textTransform: 'uppercase', fontSize: '10px', letterSpacing: '0.05em' }} />
                  </PieChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-full flex items-center justify-center text-center">
                  <p className="text-slate-400 font-bold">Sin tratamientos registrados en este periodo.</p>
                </div>
              )}
            </div>
          </motion.div>

          <motion.div initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.2 }} className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
            <h2 className="text-lg font-bold text-slate-900 mb-2 tracking-tight">Citas por Día</h2>
            <p className="text-slate-400 font-bold uppercase text-xs tracking-widest mb-10">Asistencia · {RANGE_LABELS[dateRange]}</p>
            <div className="h-[300px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={appointmentSeries} margin={{ top: 0, right: 0, left: -20, bottom: 0 }} barSize={16} barGap={8}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                  <XAxis dataKey="day" axisLine={false} tickLine={false} tick={{ fill: '#94a3b8', fontWeight: 700, fontSize: 12 }} dy={10} />
                  <YAxis axisLine={false} tickLine={false} tick={{ fill: '#94a3b8', fontWeight: 700, fontSize: 12 }} allowDecimals={false} />
                  <Tooltip cursor={{ fill: '#f8fafc' }} contentStyle={{ backgroundColor: '#fff', border: 'none', borderRadius: '16px', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }} />
                  <Legend iconType="circle" wrapperStyle={{ paddingTop: '20px', fontWeight: 800, textTransform: 'uppercase', fontSize: '10px' }} />
                  <Bar name="Atendidas" dataKey="completadas" fill="#10b981" radius={[10, 10, 10, 10]} />
                  <Bar name="Pendientes" dataKey="pendientes" fill="#f59e0b" radius={[10, 10, 10, 10]} />
                  <Bar name="Canceladas" dataKey="canceladas" fill="#f43f5e" radius={[10, 10, 10, 10]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </motion.div>
        </div>
      </div>
    </div>
  );
};

export default Reports;
