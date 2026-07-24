# 📊 DentalPro - Documentación Supabase

## 🗄️ Estructura de Base de Datos

### 1. Tabla: `users` (Usuarios/Dueños)

```sql
CREATE TABLE users (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  email VARCHAR(255) UNIQUE NOT NULL,
  full_name VARCHAR(255) NOT NULL,
  clinic_name VARCHAR(255) NOT NULL,
  phone VARCHAR(20) NOT NULL,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW(),
  whatsapp_number VARCHAR(20),
  status VARCHAR(50) DEFAULT 'active'
);

-- Índice para búsqueda rápida
CREATE INDEX idx_users_email ON users(email);
```

### 2. Tabla: `patients` (Pacientes)

```sql
CREATE TABLE patients (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  full_name VARCHAR(255) NOT NULL,
  email VARCHAR(255),
  phone VARCHAR(20) NOT NULL,
  date_of_birth DATE,
  medical_history TEXT,
  allergies TEXT,
  emergency_contact VARCHAR(255),
  emergency_phone VARCHAR(20),
  address TEXT,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW(),
  status VARCHAR(50) DEFAULT 'active',
  avatar_url VARCHAR(255)
);

CREATE INDEX idx_patients_user_id ON patients(user_id);
CREATE INDEX idx_patients_phone ON patients(phone);
```

### 3. Tabla: `appointments` (Citas)

```sql
CREATE TABLE appointments (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  patient_id UUID NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
  appointment_date TIMESTAMP NOT NULL,
  status VARCHAR(50) DEFAULT 'scheduled', -- scheduled, completed, cancelled, no-show
  treatment_type VARCHAR(100),
  notes TEXT,
  reminder_sent BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW(),
  duration_minutes INTEGER DEFAULT 30
);

CREATE INDEX idx_appointments_user_id ON appointments(user_id);
CREATE INDEX idx_appointments_patient_id ON appointments(patient_id);
CREATE INDEX idx_appointments_date ON appointments(appointment_date);
CREATE INDEX idx_appointments_status ON appointments(status);
```

### 4. Tabla: `treatments` (Tratamientos)

```sql
CREATE TABLE treatments (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  patient_id UUID NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
  appointment_id UUID REFERENCES appointments(id) ON DELETE SET NULL,
  treatment_name VARCHAR(255) NOT NULL,
  description TEXT,
  cost DECIMAL(10, 2) NOT NULL,
  status VARCHAR(50) DEFAULT 'pending', -- pending, in-progress, completed
  date_completed DATE,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_treatments_user_id ON treatments(user_id);
CREATE INDEX idx_treatments_patient_id ON treatments(patient_id);
CREATE INDEX idx_treatments_status ON treatments(status);
```

### 5. Tabla: `payments` (Pagos)

```sql
CREATE TABLE payments (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  patient_id UUID NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
  treatment_id UUID REFERENCES treatments(id) ON DELETE SET NULL,
  amount DECIMAL(10, 2) NOT NULL,
  payment_date TIMESTAMP DEFAULT NOW(),
  payment_method VARCHAR(50), -- cash, card, transfer, other
  status VARCHAR(50) DEFAULT 'completed', -- pending, completed, failed
  notes TEXT,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_payments_user_id ON payments(user_id);
CREATE INDEX idx_payments_patient_id ON payments(patient_id);
CREATE INDEX idx_payments_date ON payments(payment_date);
```

### 6. Tabla: `debts` (Deudas)

```sql
CREATE TABLE debts (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  patient_id UUID NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
  total_amount DECIMAL(10, 2) NOT NULL,
  paid_amount DECIMAL(10, 2) DEFAULT 0,
  remaining_amount DECIMAL(10, 2) GENERATED ALWAYS AS (total_amount - paid_amount) STORED,
  status VARCHAR(50) DEFAULT 'pending', -- pending, overdue, paid
  due_date DATE,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW(),
  last_reminder_sent TIMESTAMP
);

CREATE INDEX idx_debts_user_id ON debts(user_id);
CREATE INDEX idx_debts_patient_id ON debts(patient_id);
CREATE INDEX idx_debts_status ON debts(status);
CREATE INDEX idx_debts_due_date ON debts(due_date);
```

### 7. Tabla: `reminders` (Recordatorios)

```sql
CREATE TABLE reminders (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  patient_id UUID NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
  reminder_type VARCHAR(50) NOT NULL, -- appointment, payment, follow-up
  message TEXT NOT NULL,
  scheduled_date TIMESTAMP NOT NULL,
  status VARCHAR(50) DEFAULT 'pending', -- pending, sent, failed
  delivery_method VARCHAR(50) DEFAULT 'whatsapp', -- whatsapp, email, sms
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW(),
  sent_at TIMESTAMP,
  error_message TEXT
);

CREATE INDEX idx_reminders_user_id ON reminders(user_id);
CREATE INDEX idx_reminders_patient_id ON reminders(patient_id);
CREATE INDEX idx_reminders_status ON reminders(status);
CREATE INDEX idx_reminders_scheduled_date ON reminders(scheduled_date);
```

### 8. Tabla: `reports` (Reportes)

```sql
CREATE TABLE reports (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  report_type VARCHAR(50) NOT NULL, -- financial, clinical, appointment
  title VARCHAR(255) NOT NULL,
  data JSONB,
  generated_at TIMESTAMP DEFAULT NOW(),
  shared_to_whatsapp BOOLEAN DEFAULT FALSE,
  shared_to_owner BOOLEAN DEFAULT FALSE,
  shared_to_clients BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_reports_user_id ON reports(user_id);
CREATE INDEX idx_reports_type ON reports(report_type);
CREATE INDEX idx_reports_date ON reports(generated_at);
```

---

## 🔄 Flujo de Datos

### Flujo 1: Creación de Paciente

```
Usuario Login
    ↓
Dashboard
    ↓
Crear Paciente (Modal/Form)
    ↓
INSERT INTO patients
    ↓
Mostrar confirmación
    ↓
Listar pacientes actualizado
```

### Flujo 2: Agendar Cita

```
Citas Section
    ↓
Calendario (seleccionar fecha)
    ↓
Seleccionar Paciente
    ↓
Seleccionar tipo de tratamiento
    ↓
INSERT INTO appointments
    ↓
Recordatorio automático en 24h
    ↓
INSERT INTO reminders
```

### Flujo 3: Registro de Tratamiento y Pago

```
Paciente completa cita
    ↓
Registrar Tratamiento
    ↓
INSERT INTO treatments
    ↓
Registrar Pago (si aplica)
    ↓
INSERT INTO payments
    ↓
UPDATE debts (restar pagado)
    ↓
UPDATE treatments (status: completed)
```

### Flujo 4: Recordatorios por WhatsApp

```
Usuario envía recordatorio
    ↓
Seleccionar tipo (cita/pago)
    ↓
Seleccionar destinatario(s)
    ↓
INSERT INTO reminders
    ↓
API WhatsApp (Twilio/MessageBird)
    ↓
UPDATE reminders (status: sent)
    ↓
Notificar al usuario
```

### Flujo 5: Generación de Reportes

```
Usuario accede a Reportes
    ↓
Seleccionar rango de fecha
    ↓
Seleccionar tipo de reporte
    ↓
QUERY data (agregaciones)
    ↓
Generar gráficos
    ↓
INSERT INTO reports
    ↓
Opción: Descargar PDF o Enviar por WhatsApp
```

---

## 🔐 Políticas de Seguridad (RLS)

```sql
-- Habilitar RLS
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE patients ENABLE ROW LEVEL SECURITY;
ALTER TABLE appointments ENABLE ROW LEVEL SECURITY;
ALTER TABLE treatments ENABLE ROW LEVEL SECURITY;
ALTER TABLE payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE debts ENABLE ROW LEVEL SECURITY;
ALTER TABLE reminders ENABLE ROW LEVEL SECURITY;
ALTER TABLE reports ENABLE ROW LEVEL SECURITY;

-- Políticas de Pacientes
CREATE POLICY "Users can only see their own patients"
  ON patients FOR SELECT
  USING (auth.uid()::uuid = user_id);

CREATE POLICY "Users can only insert their own patients"
  ON patients FOR INSERT
  WITH CHECK (auth.uid()::uuid = user_id);

CREATE POLICY "Users can only update their own patients"
  ON patients FOR UPDATE
  USING (auth.uid()::uuid = user_id);

-- Aplicar similar para otras tablas con auth.uid()::uuid = user_id

-- Políticas de Citas
CREATE POLICY "Users can only see their appointments"
  ON appointments FOR SELECT
  USING (auth.uid()::uuid = user_id);

-- Políticas de Pagos
CREATE POLICY "Users can only see their payments"
  ON payments FOR SELECT
  USING (auth.uid()::uuid = user_id);

-- Políticas de Deudas
CREATE POLICY "Users can only see their debts"
  ON debts FOR SELECT
  USING (auth.uid()::uuid = user_id);
```

---

## 📱 Integración WhatsApp

### Proveedores Recomendados:

1. **Twilio** (Recomendado)
   ```typescript
   const twilio = require('twilio');
   const client = twilio(accountSid, authToken);
   
   await client.messages.create({
     from: 'whatsapp:+14155552671',
     to: `whatsapp:${patientPhone}`,
     body: `Recordatorio: Tu cita es mañana a las ${appointmentTime}`
   });
   ```

2. **MessageBird**
   ```typescript
   import messagebird from 'messagebird-rest';
   
   client.sendMessage(
     patientPhone,
     `Tu recordatorio de pago: S/. ${amount}`,
     {}
   );
   ```

---

## 📊 Consultas Útiles (SQL)

### Dashboard - Ingresos del Mes
```sql
SELECT 
  DATE_TRUNC('day', p.payment_date) as date,
  SUM(p.amount) as daily_revenue
FROM payments p
WHERE p.user_id = $1
  AND p.payment_date >= NOW() - INTERVAL '30 days'
  AND p.status = 'completed'
GROUP BY DATE_TRUNC('day', p.payment_date)
ORDER BY date DESC;
```

### Pacientes con Deuda Vencida
```sql
SELECT 
  pat.full_name,
  pat.phone,
  d.remaining_amount,
  d.due_date
FROM debts d
JOIN patients pat ON d.patient_id = pat.id
WHERE d.user_id = $1
  AND d.status = 'overdue'
  AND d.due_date < NOW()
ORDER BY d.due_date ASC;
```

### Citas Próximas (7 días)
```sql
SELECT 
  pat.full_name,
  a.appointment_date,
  a.treatment_type,
  a.status
FROM appointments a
JOIN patients pat ON a.patient_id = pat.id
WHERE a.user_id = $1
  AND a.appointment_date BETWEEN NOW() AND NOW() + INTERVAL '7 days'
  AND a.status = 'scheduled'
ORDER BY a.appointment_date ASC;
```

### Reporte de Tratamientos
```sql
SELECT 
  t.treatment_name,
  COUNT(*) as cantidad,
  SUM(t.cost) as ingresos_totales,
  AVG(t.cost) as costo_promedio
FROM treatments t
WHERE t.user_id = $1
  AND t.date_completed >= NOW() - INTERVAL '30 days'
GROUP BY t.treatment_name
ORDER BY ingresos_totales DESC;
```

---

## 🚀 Pasos de Implementación

### Paso 1: Crear Proyecto en Supabase
1. Ir a https://supabase.com
2. Click en "New Project"
3. Llenar datos: nombre, contraseña, región
4. Esperar a que se cree

### Paso 2: Ejecutar SQL
1. Ir a SQL Editor
2. Copiar y ejecutar todo el código SQL anterior
3. Verificar que todas las tablas se crearon

### Paso 3: Configurar RLS
1. En Authentication → Row Level Security
2. Crear las políticas de seguridad (ver arriba)

### Paso 4: Obtener Credenciales
En Settings → API:
- `SUPABASE_URL`: Tu URL de proyecto
- `SUPABASE_ANON_KEY`: Tu clave pública

### Paso 5: Configurar en React
```typescript
// lib/supabase.ts
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const supabase = createClient(supabaseUrl, supabaseAnonKey);
```

### Paso 6: Variables de Entorno
```
VITE_SUPABASE_URL=https://xxxxx.supabase.co
VITE_SUPABASE_ANON_KEY=xxxx...
VITE_WHATSAPP_API_KEY=xxxx...
```

---

## 🔗 Hooks Personalizados Recomendados

```typescript
// hooks/usePatients.ts
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';

export function usePatients(userId: string) {
  return useQuery({
    queryKey: ['patients', userId],
    queryFn: async () => {
      const { data } = await supabase
        .from('patients')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false });
      return data;
    }
  });
}
```

---

## ✅ Checklist

- [ ] Supabase proyecto creado
- [ ] SQL ejecutado (todas las tablas)
- [ ] RLS habilitado
- [ ] Auth configurado
- [ ] Variables de entorno guardadas
- [ ] Twilio/MessageBird cuenta creada
- [ ] API keys agregadas
- [ ] Hooks personalizados creados
- [ ] Login funcional
- [ ] CRUD Pacientes funcional
- [ ] Citas y recordatorios funcionales
- [ ] Pagos y deudas registrados
- [ ] Reportes generando correctamente

---

## 📞 Soporte

Para más información sobre Supabase: https://supabase.com/docs