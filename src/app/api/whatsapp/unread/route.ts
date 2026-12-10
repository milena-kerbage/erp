import { unreadPhoneCounts } from '@/lib/whatsapp/core';
import { api } from '@/lib/whatsapp/server';

export const runtime = 'nodejs';
export async function GET(request: Request) {
  return api(request, async () => {
    const unreadByPhone = await unreadPhoneCounts();
    return { unreadConversations: unreadByPhone.length, unreadByPhone };
  }, false, 30);
}
