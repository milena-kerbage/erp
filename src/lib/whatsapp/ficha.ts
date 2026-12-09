// A ficha lateral da conversa é a oportunidade (lead) do CRM com o mesmo telefone. O WhatsApp guarda o número com o país
// (5585988887777) e o CRM, só com o DDD (85988887777); o nono dígito pode faltar de um lado: todas as formas valem.
import { activeLeadByPhones, ensureSalesLead } from '../erp/core.ts';
import { storeAttachment } from '../erp/files.ts';
import type { Actor } from '../erp/access.ts';
import { conversation, phoneNumber, WhatsAppError } from './core.ts';
import { midiaBytes } from './midia.ts';

export function variantesDoTelefone(phoneInput: string) {
  const digitos = phoneInput.replace(/\D/g, '');
  const local = digitos.startsWith('55') && digitos.length >= 12 ? digitos.slice(2) : digitos;
  const formas = new Set([digitos, local]);
  if (local.length === 10) formas.add(`${local.slice(0, 2)}9${local.slice(2)}`);
  if (local.length === 11 && local[2] === '9') formas.add(`${local.slice(0, 2)}${local.slice(3)}`);
  for (const forma of [...formas]) if (forma.length === 10 || forma.length === 11) formas.add(`55${forma}`);
  return [...formas].filter(Boolean);
}

/** A oportunidade ativa mais recente com este telefone (ou nenhuma). */
export async function leadDoTelefone(phoneInput: unknown): Promise<{ id: string; name: string } | null> {
  return activeLeadByPhones(variantesDoTelefone(phoneNumber(phoneInput)));
}

export async function criarLeadDaConversa(phoneInput: unknown, actor: Actor) {
  const phone = phoneNumber(phoneInput);
  const contact = await conversation(phone);
  if (!contact) throw new WhatsAppError(404, 'Conversa não encontrada.', 'CONTACT_NOT_FOUND');
  if (contact.optedOut) throw new WhatsAppError(409, 'Este contato solicitou o descadastro.', 'CONTACT_SUPPRESSED');
  const name = contact.name.replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, 150);
  const id = await ensureSalesLead({
    phones: variantesDoTelefone(phone),
    phone,
    name: name && name !== phone ? name : `WhatsApp +${phone}`,
    tags: contact.labels.length ? contact.labels.slice(0, 20) : ['WhatsApp'],
    source: 'WhatsApp',
  }, actor);
  return { id };
}

/** "Salvar na ficha": a foto, o áudio ou o documento da mensagem vira arquivo da oportunidade. */
export async function salvarNaFicha(messageId: unknown, leadId: unknown, actor: Actor) {
  if (typeof messageId !== 'string' || !messageId || messageId.length > 300) throw new WhatsAppError(400, 'Mensagem inválida.', 'INVALID_MESSAGE_ID');
  if (typeof leadId !== 'string' || !/^[A-Za-z0-9_-]{1,100}$/.test(leadId)) throw new WhatsAppError(400, 'Oportunidade inválida.', 'INVALID_LEAD');
  const midia = await midiaBytes(messageId);
  return storeAttachment(leadId, midia.filename, midia.mime, midia.bytes, midia.duration, actor);
}
