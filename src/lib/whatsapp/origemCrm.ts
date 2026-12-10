import { ensureSalesLead, erpDB, initializeERP, lockErpCore, registerInboundLeadContact } from '../erp/core.ts';
import type { Actor } from '../erp/access.ts';
import { registrarOrigemNoLead } from '../loja/gestao/leads.ts';
import { variantesDoTelefone } from './phone.ts';
import { db } from './core.ts';
import type { Database } from '../database.ts';
import type { OrigemDetectada } from './origem.ts';

const ATOR: Actor = { id: 'whatsapp', name: 'WhatsApp', email: '', permission: 'admin' };

/** Canal de entrada do lead (as opções de "Como chegou até nós"). */
function fonteDoLead(item: OrigemDetectada): string {
  if (item.tipo === 'anuncio') return item.origem.utmSource === 'instagram' ? 'Instagram' : 'Facebook';
  const canal = (item.origem.lastChannel ?? item.origem.channel ?? '').toLowerCase();
  if (canal.includes('google')) return 'Google';
  if (canal.includes('instagram')) return 'Instagram';
  if (canal.includes('facebook') || canal.includes('meta ads')) return 'Facebook';
  return 'Site';
}

async function receberNoCRM(phone: string, profileName: string, origin?: OrigemDetectada, at?: number) {
  const name = profileName.replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, 150) || `WhatsApp +${phone}`;
  const tags = origin ? [origin.tipo === 'anuncio' ? 'Anúncio' : 'Site'] : ['WhatsApp'];
  await initializeERP();
  await erpDB().transaction(async () => {
    await lockErpCore();
    const leadId = await ensureSalesLead({
      phones: variantesDoTelefone(phone), phone, name, tags,
      source: origin ? fonteDoLead(origin) : 'WhatsApp',
    }, ATOR);
    if (origin) await registrarOrigemNoLead(leadId, origin.origem);
    if (at !== undefined) await registerInboundLeadContact(leadId, at);
  });
}

export async function aplicarOrigensNoCRM(origens: OrigemDetectada[]) {
  for (const item of origens) await receberNoCRM(item.phone, item.nome, item);
}

async function sincronizarEntrada(storage: Database, phone: string, messageId: string, schema: string) {
  // Revogar consentimento ou excluir uma conversa usa o mesmo bloqueio de telefone.
  if (storage.backend === 'postgres') {
    await storage.prepare('SELECT pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(?, 0))').get(`whatsapp-contact:${phone}`);
  }
  const item = await storage.prepare(`SELECT p.origin_json, p.created, m.created AS received_at, c.name, c.opted_out
    FROM ${schema}lead_ingress p JOIN ${schema}messages m ON m.id = p.message_id JOIN ${schema}contacts c ON c.phone = m.phone
    WHERE p.message_id = ?`).get(messageId);
  if (!item) return false;
  if (!item.opted_out) {
    const nome = String(item.name);
    const source = item.origin_json ? JSON.parse(String(item.origin_json)) as Pick<OrigemDetectada, 'tipo' | 'origem'> : undefined;
    if (source && !source.origem.lastAt) source.origem.lastAt = new Date(Number(item.created)).toISOString();
    await receberNoCRM(phone, nome, source && { phone, nome, ...source }, Number(item.received_at));
  }
  await storage.prepare(`DELETE FROM ${schema}lead_ingress WHERE message_id = ?`).run(messageId);
  return true;
}

/** A fila já está gravada junto às mensagens quando o webhook responde. */
export async function sincronizarOportunidadesWhatsApp(limit = 50) {
  const database = db();
  const pending = await database.prepare(`SELECT p.message_id, m.phone
    FROM lead_ingress p JOIN messages m ON m.id = p.message_id
    ORDER BY p.created, m.created, p.message_id LIMIT ?`).all(limit);
  if (!pending.length) return { processed: 0, failed: 0 };
  await initializeERP();
  let processed = 0, failed = 0;
  for (const item of pending) {
    const phone = String(item.phone), messageId = String(item.message_id);
    try {
      // Em produção, registrar a oportunidade e retirar a pendência confirmam na mesma transação.
      const storage = database.backend === 'postgres' ? erpDB() : database;
      const schema = storage.backend === 'postgres' ? 'erp_whatsapp.' : '';
      if (await storage.transaction(() => sincronizarEntrada(storage, phone, messageId, schema))) processed++;
    } catch {
      failed++;
    }
  }
  if (failed) console.error('WhatsApp: há mensagens pendentes de sincronização com o funil.');
  return { processed, failed };
}
