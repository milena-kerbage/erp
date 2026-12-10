/** Formas usadas pelo WhatsApp e pelo CRM, com e sem DDI e nono dígito. */
export function variantesDoTelefone(phoneInput: string) {
  const digitos = phoneInput.replace(/\D/g, '');
  const local = digitos.startsWith('55') && digitos.length >= 12 ? digitos.slice(2) : digitos;
  const formas = new Set([digitos, local]);
  if (local.length === 10) formas.add(`${local.slice(0, 2)}9${local.slice(2)}`);
  if (local.length === 11 && local[2] === '9') formas.add(`${local.slice(0, 2)}${local.slice(3)}`);
  for (const forma of [...formas]) if (forma.length === 10 || forma.length === 11) formas.add(`55${forma}`);
  return [...formas].filter(Boolean);
}

/** O CRM aceita DDD + número brasileiro ou um telefone internacional completo. */
export function telefoneWhatsAppDoLead(phone: string) {
  const digits = phone.replace(/\D/g, '');
  const international = digits.length === 10 || digits.length === 11 ? `55${digits}` : digits;
  return /^[1-9]\d{7,14}$/.test(international) ? international : null;
}
