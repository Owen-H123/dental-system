const STORAGE_KEY = 'dental_wa_templates_v1'

export interface WaTemplates {
  appointmentReminder: string
  paymentReminder: string
  customMessage: string
}

export const DEFAULT_TEMPLATES: WaTemplates = {
  appointmentReminder:
    `Hola {nombre}, ¿cómo estás? 😊\n\nTe escribo de *{clinica}* para recordarte tu cita programada para el día *{fecha}* a las *{hora}*.\n\n¿Nos podrías confirmar tu asistencia? Así podemos tener todo listo para recibirte. ¡Muchas gracias! 🦷✨`,
  paymentReminder:
    `Hola {nombre}, espero que estés muy bien. 😊\n\nTe escribimos de *{clinica}* para recordarte que tienes un saldo pendiente de *S/ {monto}* por tu tratamiento de *{tratamiento}*.\n\nSi deseas coordinar el pago, avísanos con confianza. ¡Muchas gracias!`,
  customMessage:
    `Hola {nombre}, ¿cómo estás? 😊\n\n`,
}

export function loadTemplates(): WaTemplates {
  try {
    const saved = localStorage.getItem(STORAGE_KEY)
    if (saved) return { ...DEFAULT_TEMPLATES, ...JSON.parse(saved) }
  } catch {}
  return { ...DEFAULT_TEMPLATES }
}

export function saveTemplates(templates: WaTemplates): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(templates))
}

// ── Número propio del doctor (para auto-enviarse reportes) ──────────────
const SELF_NUMBER_KEY = 'dental_wa_self_number'

export function loadSelfNumber(): string {
  return localStorage.getItem(SELF_NUMBER_KEY) ?? ''
}

export function saveSelfNumber(phone: string): void {
  localStorage.setItem(SELF_NUMBER_KEY, phone.trim())
}

export function applyTemplate(template: string, vars: Record<string, string>): string {
  return Object.entries(vars).reduce(
    (msg, [key, val]) => msg.split(`{${key}}`).join(val),
    template
  )
}
