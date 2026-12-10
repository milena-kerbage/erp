"use client";

import { ChatCircleDotsIcon } from "@phosphor-icons/react";
import { Badge } from "@/components/ui/Badge";

/** Conta mensagens pendentes do WhatsApp na ficha e nas listagens do CRM. */
export function UnreadBadge({ count }: { count: number }) {
  if (count <= 0) return null;
  const label = `${count} ${count === 1 ? "mensagem não lida" : "mensagens não lidas"} no WhatsApp`;
  return (
    <span title={label} role="img" aria-label={label}>
      <Badge tone="green" icon={ChatCircleDotsIcon}>{count > 99 ? "99+" : count}</Badge>
    </span>
  );
}
