# Guía de Implementación - Sistema Dental

##  Inicio Rápido (10 minutos)

### 1. Crear cuenta Supabase
- Ir a https://supabase.com
- Sign up con email
- Crear nuevo proyecto
- Esperar creación (2-3 min)

### 2. Obtener credenciales
- En Supabase: Settings → API
- Copiar `Project URL`
- Copiar `anon public key`

### 3. Clonar y configurar
```bash
# Clonar o descargar el proyecto
git clone <tu-repo>
cd dental-system

# Instalar dependencias
npm install

# Crear archivo .env.local
cp .env.example .env.local

# Editar .env.local con tus credenciales
VITE_SUPABASE_URL=<Project URL>
VITE_SUPABASE_ANON_KEY=<anon public key>
```

### 4. Crear Base de Datos
- En Supabase: SQL Editor
- Copiar script de DATABASE.md
- Ejecutar todo

### 5. Ejecutar
```bash
npm run dev
```

Listo! Abre http://localhost:3000

---

##  Checklist de Implementación

### Fase 1: Setup (Día 1)
- [ ] Crear cuenta Supabase
- [ ] Obtener credenciales
- [ ] Instalar dependencias
- [ ] Configurar variables de entorno
- [ ] Crear tablas en BD
- [ ] Ejecutar en desarrollo
- [ ] Crear primer paciente de prueba

### Fase 2: Funcionalidad Base (Días 2-3)
- [ ] Dashboard mostrando datos reales
- [ ] CRUD completo de pacientes
- [ ] Agenda funcional
- [ ] Crear tratamientos
- [ ] Registrar pagos

### Fase 3: Pulido (Día 4-5)
- [ ] Validaciones en formularios
- [ ] Mensajes de error/éxito
- [ ] Dark mode (opcional)
- [ ] Exportar a PDF
- [ ] Testing

### Fase 4: Producción (Semana 2)
- [ ] Autenticación con Supabase Auth
- [ ] Desplegar en Vercel/Netlify
- [ ] Dominio personalizado
- [ ] SSL/HTTPS
- [ ] Backups automáticos

---

##  Paso a Paso: Supabase

### Crear Tabla de Pacientes

1. En Supabase → SQL Editor
2. Ejecutar:

```sql
CREATE TABLE patients (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  nombre TEXT NOT NULL,
  apellido TEXT NOT NULL,
  dni TEXT UNIQUE,
  telefono TEXT,
  email TEXT,
  fecha_nacimiento DATE,
  direccion TEXT,
  alergias TEXT,
  medicamentos TEXT,
  created_at TIMESTAMP DEFAULT now()
);

-- Permisos
ALTER TABLE patients ENABLE ROW LEVEL SECURITY;

-- Policy (permitir todo por ahora)
CREATE POLICY "Allow all" ON patients
  FOR ALL
  USING (true)
  WITH CHECK (true);
```

3. Verificar en "Patients" table list

### Crear Tabla de Citas

```sql
CREATE TABLE appointments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id UUID NOT NULL REFERENCES patients(id),
  date TIMESTAMP NOT NULL,
  status TEXT DEFAULT 'pendiente',
  notes TEXT,
  created_at TIMESTAMP DEFAULT now()
);

ALTER TABLE appointments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow all" ON appointments
  FOR ALL
  USING (true)
  WITH CHECK (true);

CREATE INDEX idx_appointments_patient ON appointments(patient_id);
CREATE INDEX idx_appointments_date ON appointments(date);
```

### Crear Tabla de Tratamientos

```sql
CREATE TABLE treatments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id UUID NOT NULL REFERENCES patients(id),
  title TEXT NOT NULL,
  description TEXT,
  total_amount DECIMAL(10, 2) NOT NULL,
  paid_amount DECIMAL(10, 2) DEFAULT 0,
  remaining_amount DECIMAL(10, 2),
  status TEXT DEFAULT 'pendiente',
  created_at TIMESTAMP DEFAULT now()
);

ALTER TABLE treatments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow all" ON treatments
  FOR ALL
  USING (true)
  WITH CHECK (true);

CREATE INDEX idx_treatments_patient ON treatments(patient_id);
```

### Crear Tabla de Pagos

```sql
CREATE TABLE payment_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  treatment_id UUID NOT NULL REFERENCES treatments(id),
  amount DECIMAL(10, 2) NOT NULL,
  date DATE NOT NULL,
  note TEXT,
  created_at TIMESTAMP DEFAULT now()
);

ALTER TABLE payment_history ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow all" ON payment_history
  FOR ALL
  USING (true)
  WITH CHECK (true);

CREATE INDEX idx_payments_treatment ON payment_history(treatment_id);
```

---

## 🌐 Desplegar a Producción

### Opción 1: Vercel (Recomendado)

1. Push a GitHub
2. Ir a https://vercel.com
3. Importar repositorio
4. Variables de entorno:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
5. Deploy automático

### Opción 2: Netlify

1. Push a GitHub
2. Ir a https://netlify.com
3. Seleccionar repo
4. Build command: `npm run build`
5. Publish: `dist`
6. Agregar variables de entorno
7. Deploy

### Opción 3: Docker + Servidor Propio

```dockerfile
FROM node:18-alpine

WORKDIR /app

COPY package*.json ./
RUN npm ci

COPY . .

RUN npm run build

EXPOSE 3000

CMD ["npm", "run", "preview"]
```

```bash
docker build -t dental-system .
docker run -p 3000:3000 -e VITE_SUPABASE_URL=... dental-system
```

---

## 🔐 Seguridad en Producción

### 1. Habilitar Autenticación

```javascript
// src/lib/auth.js
import { supabase } from './supabase'

export const signUp = async (email, password) => {
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      emailRedirectTo: `${location.origin}/auth/callback`,
    }
  })
  return { data, error }
}

export const signIn = async (email, password) => {
  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  })
  return { data, error }
}

export const signOut = async () => {
  return await supabase.auth.signOut()
}
```

### 2. Row Level Security

```sql
-- Actualizar policies para usuario autenticado
ALTER TABLE patients DISABLE ROW LEVEL SECURITY;

CREATE POLICY "Usuarios solo ven sus pacientes"
  ON patients
  FOR SELECT
  USING (auth.uid()::text = user_id);

CREATE POLICY "Usuarios pueden insertar sus datos"
  ON patients
  FOR INSERT
  WITH CHECK (auth.uid()::text = user_id);
```

### 3. Variables de Entorno

Nunca commitear `.env`:
```bash
echo ".env.local" >> .gitignore
git rm --cached .env.local
```

---

## 🧪 Testing

### Test Pacientes

```javascript
// Crear paciente
const { data, error } = await supabase
  .from('patients')
  .insert([{
    nombre: 'Juan',
    apellido: 'Pérez',
    dni: '12345678',
    telefono: '+51912345678'
  }])

// Verificar
console.log(data) // Si éxito
console.log(error) // Si error
```

### Test Citas

```javascript
const { data: appointments } = await supabase
  .from('appointments')
  .select('*')
  .eq('patient_id', 'abc123')
  .order('date', { ascending: false })
```

---

## 📞 Troubleshooting

### Error: "CORS policy"
- Verificar credenciales correctas en `.env.local`
- Ir a Supabase Settings → API → CORS
- Agregar dominio local/producción

### Error: "Insufficient permissions"
- Verificar policies en Supabase
- Confirmar RLS habilitado
- Revisar `allow_all` policy está activa

### Citas no aparecen
- Verificar fecha está en timestamp format
- Confirmar patient_id existe
- Revisar índices en tabla

### Base de datos lenta
- Agregar índices en queries frecuentes
- Usar `select: "*"` solo si necesario
- Paginar resultados

---

## 📚 Recursos

- [Documentación Supabase](https://supabase.com/docs)
- [React Query](https://tanstack.com/query/latest)
- [Zustand](https://github.com/pmndrs/zustand)
- [Tailwind CSS](https://tailwindcss.com/docs)
- [Vite](https://vitejs.dev/guide/)

---

## 🎯 Próximos Pasos

1. **Semana 1:** Setup y funcionalidad base
2. **Semana 2:** Pulir detalles, validaciones
3. **Semana 3:** Desplegar a producción
4. **Semana 4:** Agregar ODontograma + historial
5. **Mes 2:** WhatsApp, PDFs, portal paciente

Éxito! 🚀
