"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { startPolling } from '@/lib/polling';
import { variantesDoTelefone } from '@/lib/whatsapp/phone';

const UnreadContext = createContext(0);
const emptyPhoneCounts: ReadonlyMap<string, number> = new Map();
const UnreadByPhoneContext = createContext(emptyPhoneCounts);
const InstagramUnreadContext = createContext(0);
/** Um único polling compartilhado evita cotas duplicadas entre sidebar e navegação móvel. */
export function WhatsAppUnreadProvider({ children }: { children: ReactNode }) {
  const [unread, setUnread] = useState(0);
  const [byPhone, setByPhone] = useState(emptyPhoneCounts);
  const [instagram, setInstagram] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    let busy = false;
    async function refresh() {
      if (busy || controller.signal.aborted) return;
      busy = true;
      try {
        const response = await fetch('/api/whatsapp/unread', { credentials: 'same-origin', cache: 'no-store', signal: controller.signal });
        if (!response.ok) throw new Error('Contagem indisponível');
        const data = await response.json() as { unreadConversations?: number; unreadByPhone?: { phone: string; count: number }[] };
        if (!controller.signal.aborted) {
          const total = data.unreadConversations ?? 0;
          setUnread(Number.isSafeInteger(total) && total >= 0 ? total : 0);
          const counts = new Map<string, number>();
          for (const { phone, count } of data.unreadByPhone ?? []) {
            for (const variant of variantesDoTelefone(phone)) counts.set(variant, (counts.get(variant) ?? 0) + count);
          }
          setByPhone(previous => previous.size === counts.size && [...counts].every(([phone, count]) => previous.get(phone) === count) ? previous : counts);
        }
        // Direct do Instagram no mesmo ciclo (o menu e a troca de canal mostram os dois).
        const ig = await fetch('/api/instagram/chat?so=naoLidas', { credentials: 'same-origin', cache: 'no-store', signal: controller.signal }).then((r) => (r.ok ? r.json() : null)).catch(() => null) as { naoLidas?: unknown } | null;
        if (!controller.signal.aborted) setInstagram(typeof ig?.naoLidas === 'number' && ig.naoLidas >= 0 ? ig.naoLidas : 0);
      } catch (error) {
        if (!controller.signal.aborted) { setUnread(0); setByPhone(emptyPhoneCounts); }
        throw error;
      }
      finally { busy = false; }
    }
    const stop = startPolling(refresh, 30_000, 'whatsapp:changed');
    const aoMudarInstagram = () => void refresh().catch(() => {});
    window.addEventListener('instagram:changed', aoMudarInstagram);
    return () => { stop(); controller.abort(); window.removeEventListener('instagram:changed', aoMudarInstagram); };
  }, []);
  return <UnreadContext.Provider value={unread}><UnreadByPhoneContext.Provider value={byPhone}><InstagramUnreadContext.Provider value={instagram}>{children}</InstagramUnreadContext.Provider></UnreadByPhoneContext.Provider></UnreadContext.Provider>;
}
export function useWhatsAppUnread() { return useContext(UnreadContext); }
export function useWhatsAppUnreadByPhone() { return useContext(UnreadByPhoneContext); }
export function useInstagramUnread() { return useContext(InstagramUnreadContext); }
