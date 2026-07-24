import { useEffect, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, Check, UploadCloud, AlertTriangle, Printer } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { loadOdontogram, saveOdontogram, type SaveState } from '../../lib/odontogramService'
import { getPatient } from '@/services'
import OdontogramApp, { type OdontogramThemeConfig } from '@odontogram/App'

// Paleta del sistema (tailwind dental/slate) aplicada al módulo vía CSS vars
const DENTAL_THEME: OdontogramThemeConfig = {
  colors: {
    background: '#f8fafc',   // slate-50
    panel: '#ffffff',
    card: '#ffffff',
    text: '#0f172a',         // slate-900
    muted: '#64748b',        // slate-500
    line: '#e2e8f0',         // slate-200
    accent: '#0ea5e9',       // dental-500
    accent2: '#10b981',      // emerald-500
  },
}
import {
  onStateChange,
  __collectExportPayloadForTest,
  buildOdontogramSvg,
  getOdontogramSummary,
} from '@odontogram/odontogram'
import odonCSS from '@odontogram/index.css?inline'

// Inyecta el CSS del odontograma solo mientras esta página está montada
// para evitar que sus estilos globales (body, html) afecten el resto del sistema
function useOdontogramStyles() {
  useEffect(() => {
    const style = document.createElement('style')
    style.id = 'odon-styles'
    style.textContent = odonCSS
    document.head.appendChild(style)
    return () => { document.getElementById('odon-styles')?.remove() }
  }, [])
}

// Escapa texto para incrustarlo en el HTML del reporte
function esc(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
}

/**
 * Exporta un reporte PDF: odontograma (imagen JPG, mismo rasterizado que el
 * export del módulo) + resumen "Información dental" + datos del paciente.
 * Abre la vista de impresión del navegador para guardar como PDF.
 */
async function exportPdf(patientName: string, patientDni: string) {
  const built = buildOdontogramSvg()
  if (!built) { alert('El odontograma aún no está listo.'); return }

  // Rasterizar el SVG a JPG (misma técnica que el export de imagen del módulo)
  const scale = 2
  const img = new Image()
  await new Promise<void>((resolve, reject) => {
    img.onload = () => resolve()
    img.onerror = () => reject(new Error('SVG rasterization failed'))
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(built.xml)
  })
  const canvas = document.createElement('canvas')
  canvas.width = built.width * scale
  canvas.height = built.height * scale
  const ctx = canvas.getContext('2d')
  if (!ctx) { alert('No se pudo generar la imagen.'); return }
  ctx.fillStyle = '#ffffff'
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
  const jpgUrl = canvas.toDataURL('image/jpeg', 0.92)

  const summary = getOdontogramSummary()
  const dateStr = new Date().toLocaleDateString('es-PE', { day: 'numeric', month: 'long', year: 'numeric' })

  const sectionsHtml = summary.sections.map(sec => `
    <div class="sec">
      <h3>${esc(sec.heading)}</h3>
      <p>${sec.items.length ? esc(sec.items.join('; '))  : esc(sec.emptyText)}</p>
    </div>`).join('')

  const html = `<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8" />
<title>Odontograma de: ${esc(patientName)}</title>
<style>
  * { margin: 0; padding: 0; box-sizing: border-box; }
  body { font-family: 'Segoe UI', Arial, sans-serif; color: #0f172a; padding: 28px 36px; font-size: 13px; }
  header { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid #0f172a; padding-bottom: 12px; }
  h1 { font-size: 20px; }
  .meta { text-align: right; color: #475569; font-size: 12px; line-height: 1.5; }
  .chart { margin: 18px 0; text-align: center; }
  .chart img { max-width: 100%; height: auto; }
  h2 { font-size: 15px; margin: 14px 0 8px; border-bottom: 1px solid #cbd5e1; padding-bottom: 4px; }
  .overview { margin-bottom: 8px; line-height: 1.5; }
  .lists p { color: #475569; margin-bottom: 4px; line-height: 1.5; }
  .sec { margin-bottom: 7px; }
  .sec h3 { font-size: 12.5px; display: inline; }
  .sec p { display: inline; color: #334155; line-height: 1.5; }
  .sec h3::after { content: ": "; }
  footer { margin-top: 20px; padding-top: 8px; border-top: 1px solid #cbd5e1; color: #94a3b8; font-size: 11px; display: flex; justify-content: space-between; }
  @media print { body { padding: 0; } }
</style>
</head>
<body>
  <header>
    <div>
      <h1>Odontograma de: ${esc(patientName)}</h1>
      <p style="color:#475569; margin-top:4px;">DNI ${esc(patientDni || '—')}</p>
    </div>
    <div class="meta">
      <p><strong>DentalPro</strong></p>
      <p>Fecha del reporte: ${dateStr}</p>
    </div>
  </header>

  <div class="chart"><img src="${jpgUrl}" alt="Odontograma" /></div>

  <h2>Información dental</h2>
  <p class="overview">${esc(summary.overview)}</p>
  <div class="lists">
    ${summary.permanentList ? `<p>${esc(summary.permanentList)}</p>` : ''}
    ${summary.missingList ? `<p>${esc(summary.missingList)}</p>` : ''}
  </div>

  ${sectionsHtml}

  ${summary.implants ? `<div class="sec"><h3>${esc(summary.implants.heading)}</h3><p>${esc(summary.implants.text)}</p></div>` : ''}
  <div class="sec"><h3>${esc(summary.periodontalTitle)}</h3><p>${esc(summary.periodontalText)}</p></div>

  <footer>
    <span>Generado por DentalPro</span>
    <span>${esc(patientName)} · ${dateStr}</span>
  </footer>
  <script>window.onload = function(){ window.print(); };</script>
</body>
</html>`

  const win = window.open('', '_blank')
  if (!win) { alert('Permite las ventanas emergentes para exportar el PDF.'); return }
  win.document.write(html)
  win.document.close()
}

// Inyecta un payload guardado en el módulo vía su input de importación
function importPayload(payload: string) {
  const input = document.querySelector<HTMLInputElement>('input[type="file"][accept*="json"]')
  if (!input) return
  const file = new File([payload], 'status.json', { type: 'application/json' })
  const dt = new DataTransfer()
  dt.items.add(file)
  Object.defineProperty(input, 'files', { value: dt.files, configurable: true })
  input.dispatchEvent(new Event('change', { bubbles: true }))
}

function SaveIndicator({ state }: { state: SaveState }) {
  const config = {
    idle: { icon: null, text: 'Guardado automático', cls: 'text-slate-400' },
    saving: { icon: <UploadCloud className="h-3.5 w-3.5 animate-pulse" />, text: 'Guardando…', cls: 'text-dental-600' },
    saved: { icon: <Check className="h-3.5 w-3.5" />, text: 'Guardado', cls: 'text-emerald-600' },
    error: { icon: <AlertTriangle className="h-3.5 w-3.5" />, text: 'Guardado local (sin conexión)', cls: 'text-amber-600' },
  }[state]

  return (
    <span className={`flex items-center gap-1.5 text-xs font-semibold ${config.cls}`}>
      {config.icon}
      {config.text}
    </span>
  )
}

export default function OdontogramPage() {
  useOdontogramStyles()
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const { user } = useAuth()
  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const [patient, setPatient] = useState<{ nombre: string; apellido: string; dni: string } | null>(null)
  const [saveState, setSaveState] = useState<SaveState>('idle')

  // Cargar datos del paciente
  useEffect(() => {
    if (!id || !user) return
    getPatient(user.id, id).then((data) => {
      if (!data) { navigate('/patients'); return }
      setPatient({ nombre: data.nombre, apellido: data.apellido ?? '', dni: data.dni ?? '' })
    })
  }, [id, user, navigate])

  // Cargar odontograma guardado (Supabase con fallback a localStorage)
  useEffect(() => {
    if (!id) return
    let cancelled = false

    loadOdontogram(user?.id, id).then((payload) => {
      if (cancelled || !payload) return
      // Esperar que el odontograma monte su DOM antes de importar
      setTimeout(() => { if (!cancelled) importPayload(payload) }, 300)
    })

    return () => { cancelled = true }
  }, [id, user])

  // Guardar automáticamente en cada cambio (debounced 800ms)
  useEffect(() => {
    if (!id) return
    const unsub = onStateChange(() => {
      setSaveState('saving')
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current)
      saveTimerRef.current = setTimeout(async () => {
        const payload = JSON.stringify(__collectExportPayloadForTest())
        const ok = await saveOdontogram(user?.id, id, payload)
        setSaveState(ok ? 'saved' : 'error')
      }, 800)
    })
    return () => {
      unsub()
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current)
    }
  }, [id, user])

  return (
    <div className="flex flex-col h-screen bg-slate-50">
      {/* Barra superior del sistema */}
      <header className="relative z-[200] flex items-center justify-between shrink-0 bg-white/90 backdrop-blur-md border-b border-slate-200 px-4 md:px-6 py-3">
        <div className="flex items-center gap-3 md:gap-4 min-w-0">
          <button
            onClick={() => navigate('/odontogram')}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 hover:text-slate-900 transition-colors text-sm font-bold shrink-0"
          >
            <ArrowLeft className="h-4 w-4" />
            <span className="hidden sm:inline">Volver</span>
          </button>

          <div className="w-9 h-9 overflow-hidden rounded-xl border border-slate-100 shadow-sm shrink-0 bg-white p-0.5">
            <img src="/images/logo-muelita.svg" alt="" className="w-full h-full object-contain" />
          </div>

          {patient ? (
            <div className="min-w-0">
              <p className="font-bold text-slate-900 text-sm md:text-base leading-tight truncate">
                {patient.nombre} {patient.apellido}
              </p>
              <p className="text-xs text-slate-400 font-medium">
                Odontograma · DNI {patient.dni || '—'}
              </p>
            </div>
          ) : (
            <div className="space-y-1.5">
              <div className="h-3.5 w-36 bg-slate-100 rounded animate-pulse" />
              <div className="h-2.5 w-24 bg-slate-100 rounded animate-pulse" />
            </div>
          )}
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => exportPdf(
              patient ? `${patient.nombre} ${patient.apellido}` : 'Paciente',
              patient?.dni ?? ''
            )}
            className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold transition-colors"
            title="Exportar reporte en PDF"
          >
            <Printer className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Exportar PDF</span>
          </button>
          <SaveIndicator state={saveState} />
        </div>
      </header>

      {/* Odontograma — ocupa el resto */}
      <div className="flex-1 overflow-auto">
        <OdontogramApp
          enableNotes
          language="es"
          themeConfig={DENTAL_THEME}
          title={patient ? `Odontograma de: ${patient.nombre} ${patient.apellido}` : 'Odontograma'}
        />
      </div>
    </div>
  )
}
