// hooks/useWhatsApp.ts
// Redirección directa a WhatsApp — SIN Twilio, SIN API

/**
 * Limpia un número de teléfono dejando solo dígitos.
 * Si no tiene código de país, agrega 51 (Perú) por defecto.
 */
function cleanPhone(phone: string): string {
  const digits = phone.replace(/\D/g, '')
  // Si ya tiene código de país (más de 9 dígitos), usarlo tal cual
  if (digits.length > 9) return digits
  // Si es número local peruano, agregar código de país
  return `51${digits}`
}

/**
 * Abre WhatsApp Web/App con un mensaje personalizado.
 * Funciona en desktop (WhatsApp Web) y móvil (app nativa).
 */
export function openWhatsApp(phone: string, message: string) {
  const cleanNumber = cleanPhone(phone)
  const encodedMessage = encodeURIComponent(message)
  const url = `https://wa.me/${cleanNumber}?text=${encodedMessage}`
  window.open(url, '_blank')
}

/**
 * Plantillas de mensajes predefinidos para el consultorio dental.
 */
export const messageTemplates = {
  // Recordatorio de cita
  appointmentReminder: (
    patientName: string,
    date: string,
    time: string,
    clinicName: string = 'nuestro consultorio'
  ) =>
    `Hola ${patientName}, ¿cómo estás? 😊\n\nTe escribo de ${clinicName} para recordarte tu cita programada para el día ${date} a las ${time}.\n\n¿Nos podrías confirmar tu asistencia? Así podemos tener todo listo para recibirte. ¡Muchas gracias! 🦷✨`,

  // Confirmación de cita
  appointmentConfirmation: (
    patientName: string,
    date: string,
    time: string,
    clinicName: string = 'nuestro consultorio'
  ) =>
    `¡Hola ${patientName}! ✅ Tu cita en ${clinicName} ha quedado confirmada.\n\nTe esperamos el ${date} a las ${time}.\n\nRecomendamos llegar 5-10 minutos antes para que podamos atenderte puntualmente. ¡Nos vemos pronto!`,

  // Recordatorio de pago
  paymentReminder: (
    patientName: string,
    treatmentName: string,
    remainingAmount: number
  ) =>
    `Hola ${patientName}, espero que estés muy bien. 😊\n\nTe escribimos de la clínica para saludarte y recordarte que tienes un saldo pendiente de $${remainingAmount.toLocaleString()} por tu tratamiento de ${treatmentName}.\n\nSi tienes alguna duda o deseas coordinar el pago, avísanos con confianza. ¡Muchas gracias!`,

  // Agradecimiento post-cita
  thankYou: (patientName: string) =>
    `¡Hola ${patientName}! 😊\n\nGracias por confiar en nosotros para tu atención de hoy. Esperamos que te sientas muy bien.\n\nCualquier duda que tengas con tu recuperación o tratamiento, estamos aquí para ayudarte. ¡Que tengas un excelente día! 🦷✨`,

  // Mensaje personalizado vacío
  custom: (patientName: string) =>
    `Hola ${patientName}, ¿cómo estás? 😊\n\n`,
}

/**
 * Hook con funciones de WhatsApp listas para usar en componentes.
 */
export function useWhatsApp() {
  const sendAppointmentReminder = (
    phone: string,
    patientName: string,
    date: string,
    time: string,
    clinicName?: string
  ) => {
    const message = messageTemplates.appointmentReminder(patientName, date, time, clinicName)
    openWhatsApp(phone, message)
  }

  const sendPaymentReminder = (
    phone: string,
    patientName: string,
    treatmentName: string,
    remainingAmount: number
  ) => {
    const message = messageTemplates.paymentReminder(patientName, treatmentName, remainingAmount)
    openWhatsApp(phone, message)
  }

  const sendThankYou = (phone: string, patientName: string) => {
    const message = messageTemplates.thankYou(patientName)
    openWhatsApp(phone, message)
  }

  const sendCustomMessage = (phone: string, message: string) => {
    openWhatsApp(phone, message)
  }

  return {
    sendAppointmentReminder,
    sendPaymentReminder,
    sendThankYou,
    sendCustomMessage,
    openWhatsApp,
    messageTemplates,
  }
}
