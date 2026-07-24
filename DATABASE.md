# Base de Datos - Sistema Dental SaaS

> **Arquitectura SaaS Multiusuario**: Cada registro pertenece a un usuario (`user_id`).
> RLS (Row Level Security) garantiza aislamiento total entre usuarios.

## Cómo ejecutar la migración

1. Ve a **Supabase Dashboard → SQL Editor**
2. Abre el archivo `supabase/migration.sql`
3. Ejecuta todo el script
4. ¡Listo! Tu BD es SaaS multiusuario.

---

## Tablas

### 1. `patients` — Pacientes

| Campo | Tipo | Descripción |
|---|---|---|
| `id` | UUID PK | Identificador único |
| `user_id` | UUID FK → auth.users | Dueño del registro |
| `nombre` | TEXT | Nombre del paciente |
| `apellido` | TEXT | Apellido |
| `dni` | TEXT | DNI (único por usuario) |
| `telefono` | TEXT | Teléfono / WhatsApp |
| `email` | TEXT | Email |
| `fecha_nacimiento` | DATE | Fecha de nacimiento |
| `direccion` | TEXT | Dirección |
| `sexo` | TEXT | M/F |
| `alergias` | TEXT | Alergias conocidas |
| `medicamentos` | TEXT | Medicamentos |
| `observaciones` | TEXT | Notas clínicas |
| `foto_url` | TEXT | URL foto (Storage) |
| `status` | TEXT | `active` / `inactive` |
| `created_at` | TIMESTAMP | Fecha creación |
| `updated_at` | TIMESTAMP | Última actualización |

### 2. `appointments` — Citas

| Campo | Tipo | Descripción |
|---|---|---|
| `id` | UUID PK | Identificador |
| `user_id` | UUID FK | Dueño |
| `patient_id` | UUID FK → patients | Paciente |
| `date` | TIMESTAMP | Fecha y hora |
| `status` | TEXT | pendiente/confirmada/atendida/cancelada/no_asistio |
| `notes` | TEXT | Notas |
| `duration_minutes` | INT | Duración (default 30) |
| `reminder_sent` | BOOL | ¿Se envió recordatorio? |
| `created_at` | TIMESTAMP | Creación |
| `updated_at` | TIMESTAMP | Actualización |

### 3. `treatments` — Tratamientos

| Campo | Tipo | Descripción |
|---|---|---|
| `id` | UUID PK | Identificador |
| `user_id` | UUID FK | Dueño |
| `patient_id` | UUID FK → patients | Paciente |
| `title` | TEXT | Nombre del tratamiento |
| `description` | TEXT | Detalles |
| `total_amount` | DECIMAL | Costo total |
| `paid_amount` | DECIMAL | Monto pagado |
| `remaining_amount` | DECIMAL | **GENERADO** = total - paid |
| `status` | TEXT | pendiente/parcial/pagado/cancelado |
| `created_at` | TIMESTAMP | Creación |
| `updated_at` | TIMESTAMP | Actualización |

> ⚠️ `remaining_amount` es una columna GENERATED — NO se puede escribir directamente.

### 4. `payment_history` — Pagos

| Campo | Tipo | Descripción |
|---|---|---|
| `id` | UUID PK | Identificador |
| `user_id` | UUID FK | Dueño |
| `treatment_id` | UUID FK → treatments | Tratamiento |
| `amount` | DECIMAL | Monto del pago |
| `date` | DATE | Fecha del pago |
| `note` | TEXT | Referencia |
| `payment_method` | TEXT | efectivo/transferencia/tarjeta |
| `created_at` | TIMESTAMP | Creación |
| `updated_at` | TIMESTAMP | Actualización |

### 5. `clinical_history` — Historial Clínico

| Campo | Tipo | Descripción |
|---|---|---|
| `id` | UUID PK | Identificador |
| `user_id` | UUID FK | Dueño |
| `patient_id` | UUID FK → patients | Paciente |
| `appointment_id` | UUID FK → appointments | Cita asociada |
| `motivo_consulta` | TEXT | Motivo |
| `diagnostico` | TEXT | Diagnóstico |
| `evolucion` | TEXT | Evolución |
| `observaciones` | TEXT | Observaciones |
| `tratamiento` | TEXT | Tratamiento realizado |
| `created_at` | TIMESTAMP | Creación |
| `updated_at` | TIMESTAMP | Actualización |

### 6. `odontograms` — Odontograma

> Migración: `supabase/odontogram_migration.sql`. El módulo React de odontograma
> exporta un payload JSON completo (dientes, superficies, diagnósticos, notas)
> que se guarda como JSONB — una fila por paciente (upsert por `user_id, patient_id`).

| Campo | Tipo | Descripción |
|---|---|---|
| `id` | UUID PK | Identificador |
| `user_id` | UUID FK | Dueño |
| `patient_id` | UUID FK → patients | Paciente (único por usuario) |
| `payload` | JSONB | Estado completo exportado por el módulo |
| `created_at` | TIMESTAMP | Creación |
| `updated_at` | TIMESTAMP | Actualización |

### 7. `patient_files` — Archivos

| Campo | Tipo | Descripción |
|---|---|---|
| `id` | UUID PK | Identificador |
| `user_id` | UUID FK | Dueño |
| `patient_id` | UUID FK → patients | Paciente |
| `treatment_id` | UUID FK → treatments | Tratamiento (opcional) |
| `file_url` | TEXT | URL del archivo (Storage) |
| `file_type` | TEXT | radiografia/foto/pdf/receta |
| `file_name` | TEXT | Nombre del archivo |
| `created_at` | TIMESTAMP | Creación |

---

## Seguridad (RLS)

Todas las tablas tienen **Row Level Security** habilitado con políticas:

```sql
-- Cada usuario solo ve SUS propios datos
USING (auth.uid() = user_id)
```

---

## Usuarios: solo por invitación (SaaS cerrado)

El registro público está **deshabilitado**. Solo el administrador crea cuentas;
cada cuenta es un consultorio aislado por RLS — la información nunca se mezcla.

### ⚠️ Paso obligatorio en Supabase (el frontend no basta)

Aunque la app ya no muestra el formulario de registro, cualquiera podría llamar
la API de Supabase directamente. Hay que apagarlo en el servidor:

1. **Supabase Dashboard → Authentication → Sign In / Providers**
2. En **Email**, desactiva **"Allow new users to sign up"**
3. Guarda los cambios

Con esto, todo `signUp` contra la API devuelve error aunque tengan la anon key.

### Cómo crear un usuario (administrador)

1. **Supabase Dashboard → Authentication → Users → Add user → Create new user**
2. Ingresa email y contraseña, marca **Auto Confirm User**
3. Tras crearlo, edita el usuario y en **User Metadata** agrega:

```json
{
  "full_name": "Dr. Juan Pérez",
  "clinic_name": "Clínica Sonrisa"
}
```

La app lee `full_name` y `clinic_name` desde `user_metadata` para mostrar
el nombre y consultorio en la interfaz.

---

## WhatsApp

El sistema usa **redirección directa a WhatsApp** (sin Twilio):

```typescript
// Abre WhatsApp con mensaje personalizado
window.open(`https://wa.me/${phone}?text=${message}`, '_blank')
```

Plantillas disponibles:
- 🦷 Recordatorio de cita
- 💰 Recordatorio de pago
- ✅ Confirmación de cita
- 📝 Mensaje personalizado
