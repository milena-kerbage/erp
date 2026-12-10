"use client";

// A conversa REAL do WhatsApp dentro da tela da oportunidade: o mesmo componente da tela de conversas (mensagens,
// mídia, reações, notas internas, modelos), sem a lista e sem a ficha, que já está ao lado.
import { useEffect, useMemo, useState } from "react";
import { XIcon } from "@phosphor-icons/react";
import { Button } from "@/components/ui/Button";
import type { Funnel } from "@/features/leads/funnels";
import type { Lead } from "@/features/leads/types";
import { useTeam, useWorkspace } from "@/features/settings/store";
import { whatsappRequest } from "../client";
import { Actions, Notice, Stack } from "../components/shared";
import { Conversa } from "./Conversa";
import { Raiz } from "./estilos";
import { telefoneFormatado } from "./formato";
import { useConversas } from "./useConversas";

const nada = () => {};

type Props = { telefone: string; lead: Lead; funil?: Funnel; visivel: boolean; aoMoverEtapa: (etapa: string) => void };
type TelefonesDaOportunidade = { phone: string | null; variant: string | null };

export function ConversaDaOportunidade(props: Props) {
  const { telefone, lead } = props;
  const [alternativo, setAlternativo] = useState<string | null>(null);
  const [selecionado, setSelecionado] = useState(telefone);
  const [confirmando, setConfirmando] = useState(false);
  const [aviso, setAviso] = useState("");
  const endpoint = `ficha?leadId=${encodeURIComponent(lead.id)}`;
  useEffect(() => {
    const controller = new AbortController();
    void whatsappRequest<TelefonesDaOportunidade>(endpoint, { signal: controller.signal })
      .then(result => { if (!controller.signal.aborted && result.phone === telefone) setAlternativo(result.variant); })
      .catch(() => {}); // O número da ficha continua disponível se a consulta da variante falhar.
    return () => controller.abort();
  }, [endpoint, telefone]);

  async function abrirAlternativo() {
    setConfirmando(true);
    setAviso("");
    try {
      const atual = await whatsappRequest<TelefonesDaOportunidade>(endpoint);
      if (atual.phone === telefone && atual.variant && atual.variant === alternativo) {
        setSelecionado(atual.variant);
      } else {
        setAlternativo(null);
        setAviso("O telefone alternativo não está mais disponível nesta ficha.");
      }
    } catch {
      setAviso("Não foi possível verificar o telefone alternativo. Tente novamente.");
    } finally {
      setConfirmando(false);
    }
  }

  return (
    <>
      {alternativo && (
        <Notice>
          <Stack>
            {selecionado === telefone ? (
              <>
                <p>Há um histórico no WhatsApp para {telefoneFormatado(alternativo)}, uma variante do telefone cadastrado. Confirme que é da mesma pessoa antes de abrir.</p>
                <Actions><Button variant="secondary" size="sm" loading={confirmando} onClick={() => void abrirAlternativo()}>Abrir {telefoneFormatado(alternativo)}</Button></Actions>
              </>
            ) : (
              <>
                <p>Conversa aberta com {telefoneFormatado(selecionado)}.</p>
                <Actions><Button variant="secondary" size="sm" onClick={() => setSelecionado(telefone)}>Voltar ao número da ficha</Button></Actions>
              </>
            )}
          </Stack>
        </Notice>
      )}
      {aviso && <Notice $error role="alert">{aviso}</Notice>}
      <ConversaNoTelefone key={selecionado} {...props} telefone={selecionado} />
    </>
  );
}

function ConversaNoTelefone({ telefone, lead, funil, visivel, aoMoverEtapa }: Props) {
  const estado = useConversas(telefone, { semUrl: true, chatVisivel: visivel });
  const equipe = useTeam();
  const { currentUser: eu } = useWorkspace();
  const { conversaSelecionada, fio, erro, setErro } = estado;
  const estilo = useMemo(() => ({ flex: "1 1 0" }), []);
  return (
    <Raiz data-embutida="" data-open="" style={estilo}>
      <Conversa key={telefone} embutida estado={estado} phone={telefone} conversa={conversaSelecionada} fio={fio} equipe={equipe} eu={eu}
        lead={lead} funil={funil} aoMoverEtapa={aoMoverEtapa} painel={false} aoAlternarPainel={nada} listaFechada aoAlternarLista={nada} />
      {erro && (
        <div role="alert" style={{ position: "absolute", left: "50%", bottom: 96, transform: "translateX(-50%)", zIndex: 6, maxWidth: "min(30rem, 92%)" }}>
          <Notice $error style={{ display: "flex", gap: 8, alignItems: "center", boxShadow: "0 8px 24px rgba(0,0,0,.15)" }}>
            <span style={{ flex: 1 }}>{erro}</span>
            <button type="button" aria-label="Fechar aviso" onClick={() => setErro("")} style={{ border: 0, background: "none", cursor: "pointer", color: "inherit", display: "grid" }}><XIcon size={14} /></button>
          </Notice>
        </div>
      )}
    </Raiz>
  );
}
