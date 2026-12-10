// A ficha lateral da conversa é a oportunidade (lead) do CRM com o mesmo telefone. O WhatsApp guarda o número com o país
// (5585988887777) e o CRM, só com o DDD (85988887777); o nono dígito pode faltar de um lado: todas as formas valem.
import { activeLeadByPhones, ensureSalesLead, getLead } from '../erp/core.ts';
import { storeAttachment } from '../erp/files.ts';
import type { Actor } from '../erp/access.ts';
import { conversation, phoneNumber, varianteComHistorico, WhatsAppError } from './core.ts';
import { midiaBytes } from './midia.ts';
import { telefoneWhatsAppDoLead, variantesDoTelefone } from './phone.ts';
export { variantesDoTelefone } from './phone.ts';

/** A oportunidade ativa mais recente com este telefone (ou nenhuma). */
export async function leadDoTelefone(phoneInput: unknown): Promise<{ id: string; name: string } | null> {
  return activeLeadByPhones(variantesDoTelefone(phoneNumber(phoneInput)));
}

export async function telefonesDaOportunidade(id: string) {
  const { lead } = await getLead(id);
  const phone = telefoneWhatsAppDoLead(lead.phone);
  const variant = phone ? await varianteComHistorico(phone) : null;
  if (!variant) return { phone, variant: null };
  // Só os formatos com e sem DDI do próprio número alternativo contam como vínculo exato.
  const owner = await activeLeadByPhones([variant, variant.slice(2)]);
  return { phone, variant: owner && owner.id !== id ? null : variant };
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
