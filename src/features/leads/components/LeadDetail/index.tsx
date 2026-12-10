"use client";

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { notFound, useRouter } from "next/navigation";
import { ArrowRightIcon, ClipboardTextIcon } from "@phosphor-icons/react";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { MenuItem } from "@/components/ui/Menu";
import { PageTitle } from "@/components/layout/Header/HeaderActions";
import { startNavigationProgress } from "@/components/layout/NavigationProgress";
import type { ComposerHandle } from "@/components/ui/Chat/Composer";
import { useDockActionsRegistration, type DockActions } from "@/lib/dock";
import { useIsMobile } from "@/lib/useMediaQuery";
import { useFunnels, useWorkspace } from "@/features/settings/store";
import { RecordEditor } from "@/features/operations/components/RecordEditor";
import { composerAttachments, useLeads } from "../../store";
import { ConversaDaOportunidade } from "@/features/whatsapp/conversas/ConversaDaOportunidade";
import { telefoneWhatsAppDoLead } from "@/lib/whatsapp/phone";
import { LeadChat } from "./LeadChat";
import { LeadProfile } from "./LeadProfile";
import { Aside, Card, ChatTabs, PaneSwitch, PaneSwitchItem, PaneThumb, Root } from "./styles";

type Pane = "info" | "chat";

/**
 * Tela da oportunidade: ficha completa à esquerda e chat (área principal) à
 * direita. No celular é um painel por vez, com o seletor "Informações |
 * Conversa" flutuando no topo e as ações de cada um no dock de baixo.
 */
export function LeadDetail({ leadId }: { leadId: string }) {
  const router = useRouter();
  const mobile = useIsMobile();
  const [archiving, setArchiving] = useState(false);
  const [confirmArchive, setConfirmArchive] = useState(false);
  const [quoteOpen, setQuoteOpen] = useState(false);
  const [quoteSaved, setQuoteSaved] = useState(false);
  const [requested,setRequested]=useState<string|null>(null);
  const [pane, setPane] = useState<Pane>("info");
  // A conversa da oportunidade é a do WhatsApp; as notas do CRM (ex.: pedido feito na loja) ficam na aba ao lado.
  const [chatTab, setChatTab] = useState<"whatsapp" | "notas">("whatsapp");
  const {
    leads,
    hydrate,
    loading,
    error,
    refresh,
    archiveLead,
    details,
    messages,
    unread,
    moveLead,
    changeFunnel,
    updateLead,
    updateDetails,
    sendMessage,
    addAttachments,
    removeAttachment,
  } = useLeads();
  const composerRef = useRef<ComposerHandle>(null);
  const switchRef = useRef<HTMLDivElement>(null);
  const { findFunnel } = useFunnels();
  const { currentUser: teamMember } = useWorkspace();

  useEffect(()=>{let active=true;void hydrate(leadId).finally(()=>{if(active)setRequested(leadId);});return()=>{active=false;};},[leadId,hydrate]);

  // Etiquetas já usadas nos outros leads viram sugestão
  const knownTags = useMemo(() => [...new Set(leads.flatMap((item) => item.tags))], [leads]);

  const lead = leads.find((item) => item.id === leadId);
  const quoteInitialValues = useMemo(() => ({ leadId, title: lead ? `Orçamento · ${lead.name}` : "" }), [leadId, lead?.name]);
  const leadDetails = details[leadId];
  const funnel = findFunnel(lead?.funnelId);
  const stageIndex = lead ? funnel.stages.findIndex((stage) => stage.id === lead.stage) : -1;
  const nextStage = funnel.stages[stageIndex + 1];

  const close = useCallback(() => {
    startNavigationProgress();
    router.push(`/leads?funil=${funnel.id}`);
  }, [router, funnel.id]);

  /* Celular, aba de informações: avançar etapa no dock */
  const infoActions = useMemo<DockActions | null>(() => {
    if (!mobile || pane !== "info" || !lead) return null;
    return {
      items: [
        {
          id: nextStage ? `advance-${nextStage.id}` : "advance-end",
          icon: ArrowRightIcon,
          label: nextStage ? `Avançar para ${nextStage.label}` : "Já está na última etapa",
          text: nextStage ? "Avançar" : "Última etapa",
          primary: true,
          disabled: !nextStage,
          onClick: () => nextStage && moveLead(lead.id, nextStage.id, teamMember.name),
        },
      ],
      onClose: close,
      closeLabel: "Voltar aos leads",
    };
  }, [mobile, pane, lead, nextStage, moveLead, teamMember.name, close]);
  useDockActionsRegistration(infoActions);

  const pendingMessages = lead ? (unread[lead.id] ?? 0) : 0;

  // Fundo do seletor: posição e largura da opção escolhida (as opções têm o tamanho do texto)
  useLayoutEffect(() => {
    const element = switchRef.current;
    if (!element) return;
    const place = () => {
      const active = element.querySelector<HTMLElement>('[aria-selected="true"]');
      if (!active || active.offsetWidth === 0) return;
      element.style.setProperty("--thumb-x", `${active.offsetLeft}px`);
      element.style.setProperty("--thumb-width", `${active.offsetWidth}px`);
      element.style.setProperty("--thumb-opacity", "1");
      // Só anima depois da primeira posição (não desliza ao abrir a tela)
      requestAnimationFrame(() => element.setAttribute("data-ready", ""));
    };
    place();
    const observer = new ResizeObserver(place);
    observer.observe(element);
    return () => observer.disconnect();
  }, [pane, pendingMessages]);

  if ((loading && (!lead || !leadDetails)) || requested!==leadId) return <div role="status" style={{ padding: "2rem" }}>Carregando oportunidade…</div>;
  if (error && (!lead || !leadDetails)) return <div role="alert" style={{ padding: "2rem" }}>{error} <Button onClick={() => void hydrate(leadId)}>Tentar novamente</Button></div>;
  if (!lead || !leadDetails) notFound();

  const whatsapp = telefoneWhatsAppDoLead(lead.phone);
  const notas = (messages[lead.id] ?? []).length;

  return (
    <Root data-flush data-pane={pane}>
      <PageTitle>{lead.name}</PageTitle>

      <PaneSwitch ref={switchRef} role="tablist" aria-label="Ver">
        <PaneThumb aria-hidden />
        <PaneSwitchItem
          type="button"
          role="tab"
          aria-selected={pane === "info"}
          $active={pane === "info"}
          onClick={() => setPane("info")}
        >
          Informações
        </PaneSwitchItem>
        <PaneSwitchItem
          type="button"
          role="tab"
          aria-selected={pane === "chat"}
          $active={pane === "chat"}
          onClick={() => setPane("chat")}
        >
          Conversa
          {pendingMessages > 0 && <span aria-label={`${pendingMessages} ${pendingMessages === 1 ? "mensagem não lida" : "mensagens não lidas"} no WhatsApp`}>{pendingMessages > 99 ? "99+" : pendingMessages}</span>}
        </PaneSwitchItem>
      </PaneSwitch>

      <Dialog open={confirmArchive} onClose={() => setConfirmArchive(false)} title="Arquivar oportunidade?" description="A oportunidade sai do quadro ativo. O histórico continua armazenado e poderá ser recuperado pela API." footer={<><Button variant="ghost" onClick={() => setConfirmArchive(false)}>Cancelar</Button><Button variant="danger" loading={archiving} onClick={async () => { setArchiving(true); try { if (await archiveLead(lead.id)) close(); } finally { setArchiving(false); } }}>Arquivar</Button></>} />
      <RecordEditor resource="orcamentos" record={null} open={quoteOpen}
        onClose={() => setQuoteOpen(false)} onSaved={async () => setQuoteSaved(true)}
        relations={{ leads: [{ id: lead.id, label: lead.name }], pedidos: [], orcamentos: [], materiais: [] }}
        initialValues={quoteInitialValues} />
      <Dialog open={quoteSaved} onClose={() => setQuoteSaved(false)} title="Orçamento salvo"
        description="O rascunho está vinculado à oportunidade. Você pode consultar o valor e continuar a edição em Orçamentos."
        footer={<><Button variant="ghost" onClick={() => setQuoteSaved(false)}>Fechar</Button><Button href="/orcamentos">Abrir orçamentos</Button></>} />
      <Aside aria-label="Dados da oportunidade" data-pane-id="info">
        <LeadProfile
          lead={lead}
          details={leadDetails}
          funnel={funnel}
          knownTags={knownTags}
          onMove={(stage) => stage !== lead.stage && moveLead(lead.id, stage, teamMember.name)}
          onChangeFunnel={(funnelId) => changeFunnel(lead.id, funnelId, teamMember.name)}
          onUpdateLead={(patch) => updateLead(lead.id, patch)}
          onUpdateDetails={(patch) => updateDetails(lead.id, patch, teamMember.name)}
          onAddFiles={(files) => addAttachments(lead.id, files, teamMember.name)}
          onRemoveFile={(id) => removeAttachment(lead.id, id)}
          onArchive={() => setConfirmArchive(true)}
          menuItems={<MenuItem icon={ClipboardTextIcon} onSelect={() => setQuoteOpen(true)}>Criar orçamento</MenuItem>}
        />
      </Aside>

      <Card aria-label={`Conversa com ${lead.name}`} data-pane-id="chat">
        {whatsapp && (
          <ChatTabs role="tablist" aria-label="Conversa da oportunidade">
            <button type="button" role="tab" aria-selected={chatTab === "whatsapp"} onClick={() => setChatTab("whatsapp")}>WhatsApp</button>
            <button type="button" role="tab" aria-selected={chatTab === "notas"} onClick={() => setChatTab("notas")}>Notas da oportunidade{notas > 0 && <span>{notas}</span>}</button>
          </ChatTabs>
        )}
        {whatsapp && chatTab === "whatsapp" ? (
          <ConversaDaOportunidade key={`${lead.id}:${whatsapp}`} telefone={whatsapp} lead={lead} funil={funnel} visivel={!mobile || pane === "chat"} aoMoverEtapa={(stage) => stage !== lead.stage && moveLead(lead.id, stage, teamMember.name)} />
        ) : (
        <LeadChat
          lead={lead}
          messages={messages[lead.id] ?? []}
          composerRef={composerRef}
          hideHeaderOnMobile
          dock={pane === "chat"}
          onDockClose={close}
          dockCloseLabel="Voltar aos leads"
          onSend={(payload) =>
            sendMessage(lead.id, {
              kind: "note",
              text: payload.text,
              attachments: composerAttachments(payload),
              author: teamMember,
            })
          }
        />
        )}
      </Card>
    </Root>
  );
}
