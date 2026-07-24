# Sistema Dental - DentalPro

Sistema profesional de gestión dental diseñado para consultorios pequeños y dentistas autónomos en Perú.

##  Características Principales

✅ **Dashboard intuitivo** - Vista rápida de citas, pacientes y pendientes
✅ **Gestión de Pacientes** - Historial clínico completo con alergias y medicamentos
✅ **Agenda visual** - Vista semanal de citas con drag & drop
✅ **Tratamientos** - Gestión de tratamientos con seguimiento de pagos
✅ **Sistema de Deudas** - Control de cuentas pendientes y abonos
✅ **Diseño minimalista** - Blanco, azul claro, totalmente profesional
✅ **Rápido** - Acceso a información en menos de 1 minuto

##  Instalación

### Prerequisitos
- Node.js 16+ 
- npm o yarn

### Paso 1: Instalar dependencias
```bash
npm install
```

### Paso 2: Configurar variables de entorno
Crear archivo `.env.local`:

```env
VITE_SUPABASE_URL=https://tu-proyecto.supabase.co
VITE_SUPABASE_ANON_KEY=tu-clave-publica
```

[Cómo obtener credenciales de Supabase](https://supabase.com/docs)

### Paso 3: Configurar Base de Datos

Ejecutar en SQL Editor de Supabase:

```sql
-- Tabla de Pacientes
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

-- Tabla de Citas
CREATE TABLE appointments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id UUID REFERENCES patients(id),
  date TIMESTAMP NOT NULL,
  status TEXT DEFAULT 'pendiente',
  notes TEXT,
  created_at TIMESTAMP DEFAULT now()
);

-- Tabla de Tratamientos
CREATE TABLE treatments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id UUID REFERENCES patients(id),
  title TEXT NOT NULL,
  description TEXT,
  total_amount DECIMAL(10, 2) NOT NULL,
  paid_amount DECIMAL(10, 2) DEFAULT 0,
  remaining_amount DECIMAL(10, 2),
  status TEXT DEFAULT 'pendiente',
  created_at TIMESTAMP DEFAULT now()
);

-- Tabla de Pagos
CREATE TABLE payment_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  treatment_id UUID REFERENCES treatments(id),
  amount DECIMAL(10, 2) NOT NULL,
  date DATE NOT NULL,
  note TEXT,
  created_at TIMESTAMP DEFAULT now()
);

-- Tabla de Historial Clínico
CREATE TABLE clinical_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id UUID REFERENCES patients(id),
  motivo_consulta TEXT,
  diagnostico TEXT,
  evolucion TEXT,
  observaciones TEXT,
  created_at TIMESTAMP DEFAULT now()
);
```

### Paso 4: Ejecutar en desarrollo
```bash
npm run dev
```

Abre http://localhost:3000

##  Estructura del Proyecto

```
dental-system/
├── src/
│   ├── components/
│   │   ├── Layout.jsx         # Layout principal
│   │   ├── Sidebar.jsx        # Menú lateral
│   │   └── Topbar.jsx         # Barra superior
│   ├── pages/
│   │   ├── Dashboard.jsx      # Panel principal
│   │   ├── Patients.jsx       # Gestión de pacientes
│   │   ├── Appointments.jsx   # Agenda de citas
│   │   ├── Treatments.jsx     # Tratamientos y pagos
│   │   ├── Debts.jsx          # Cuentas pendientes
│   │   └── Settings.jsx       # Configuración
│   ├── stores/
│   │   ├── patientsStore.js   # Store Zustand pacientes
│   │   └── appointmentsStore.js # Store Zustand citas
│   ├── lib/
│   │   └── supabase.js        # Cliente Supabase
│   ├── App.jsx                # Aplicación principal
│   ├── main.jsx               # Punto de entrada
│   └── index.css              # Estilos globales
├── package.json
├── vite.config.js
├── tailwind.config.js
├── postcss.config.js
└── index.html
```

##  Tecnologías

- **React 18** - UI library
- **Vite** - Build tool
- **Tailwind CSS** - Styling
- **Zustand** - State management
- **Supabase** - Backend & Database
- **React Router** - Navigation
- **React Hook Form** - Forms
- **date-fns** - Date handling

##  Módulos Principales

### Dashboard
- Citas del día
- Pacientes nuevos
- Pendientes de pago
- Tratamientos activos
- Alertas importantes

### Pacientes
- Crear pacientes
- Historial clínico
- Alergias y medicamentos
- Foto del paciente (futura)
- Editar información

### Agenda
- Vista semanal
- Estados de citas (pendiente, confirmada, atendida, cancelada)
- Crear citas rápido
- Drag & drop (futura)

### Tratamientos
- Crear tratamientos
- Registrar pagos/abonos
- Historial de pagos
- Estado automático
- Progreso visual

### Deudas
- Lista de pendientes
- Montos totales
- Recordatorios WhatsApp (futura)
- Filtros por estado

### Configuración
- Datos del consultorio
- Horarios de atención
- Información del odontólogo
- Integraciones (futura)

##  Seguridad

- Autenticación con Supabase Auth (implementar)
- Row Level Security en BD
- Variables de entorno sensibles
- HTTPS en producción

##  Roadmap

### v1.0 (Actual)
- ✅ Dashboard básico
- ✅ CRUD Pacientes
- ✅ Agenda semanal
- ✅ Tratamientos con pagos
- ✅ Deudas y seguimiento

### v1.1
- 🚧 Odontograma interactivo
- 🚧 Historial clínico timeline
- 🚧 Integración WhatsApp
- 🚧 PDFs de presupuestos

### v1.2
- 🚧 Fotos de pacientes
- 🚧 Portal del paciente
- 🚧 Recordatorios automáticos
- 🚧 Reportes avanzados

##  Contribuir

Para reportar bugs o sugerir features, abre un issue.

##  Licencia

Privada - Sistema para consultorios dentales

##  Soporte

Para soporte, contacta a: info@dentalpro.pe

## Créditos

El módulo de odontograma interactivo fue desarrollado de forma independiente e integrado en este sistema.

---

**Creado con ❤️ para dentistas en Perú**
