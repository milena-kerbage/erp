import {
  BookOpenTextIcon,
  CalculatorIcon,
  CalendarBlankIcon,
  ChartLineUpIcon,
  ClipboardTextIcon,
  GearSixIcon,
  InfoIcon,
  KanbanIcon,
  MegaphoneIcon,
  PackageIcon,
  SealCheckIcon,
  SparkleIcon,
  HandbagIcon,
  ToggleLeftIcon,
  UsersThreeIcon,
  UsersIcon,
  WalletIcon,
} from "@phosphor-icons/react/ssr";
import type { Icon } from "@phosphor-icons/react";
import { IconeAtelie, IconeInstagram, IconeWhatsApp } from "@/components/brand/LogosCanais";

export type NavTab = {
  label: string;
  href: string;
};

export type NavModule = {
  label: string;
  href: string;
  icon: Icon;
  /** Seções do módulo, exibidas como pílulas no header. */
  tabs?: readonly NavTab[];
  /** `false`: o módulo não tem "Visão geral" (a raiz leva à primeira seção). */
  overview?: false;
  /**
   * Módulo ainda em produção: aparece no menu com o selo "Produção" e o
   * acesso fica bloqueado (tela explicando o que vem). Tirar quando lançar.
   */
  soon?: {
    description: string;
    features: readonly string[];
  };
};

/**
 * Fonte única do menu: o header lista os módulos (e o dock, no celular) e
 * mostra as seções (`tabs`) do módulo atual.
 *
 * Todos os módulos cadastrados estão disponíveis. As páginas e APIs aplicam as permissões de acesso do ERP.
 *
 * Ícones vêm de `@phosphor-icons/react/ssr` para que este arquivo possa ser
 * importado tanto em Server quanto em Client Components.
 */
export const navigation = {
  main: [
    {
      label: "Painel",
      href: "/",
      // O símbolo do ateliê, sem fundo, na cor do menu.
      icon: IconeAtelie,
    },
    // Leads e clientes na mesma tabela (a categoria vem do funil); /clientes redireciona para cá.
    { label: "Leads e clientes", href: "/leads", icon: UsersThreeIcon },
    // Atendimento: cada canal com a própria tela e a logo colorida; uma troca no topo das listas liga os dois.
    { label: "WhatsApp", href: "/conversas", icon: IconeWhatsApp },
    { label: "Instagram", href: "/instagram", icon: IconeInstagram },
    {
      label: "Agenda",
      href: "/agenda",
      icon: CalendarBlankIcon,
    },
    {
      label: "Orçamentos",
      href: "/orcamentos",
      icon: CalculatorIcon,
    },
    {
      label: "Pedidos",
      href: "/pedidos",
      icon: ClipboardTextIcon,
      tabs: [
        { label: "Em andamento", href: "/pedidos/em-andamento" },
        { label: "Finalizados", href: "/pedidos/finalizados" },
      ],
    },
    {
      label: "Catálogo",
      href: "/catalogo",
      icon: BookOpenTextIcon,
    },
    {
      // "Site" é como a equipe do ateliê chama a loja online (as rotas seguem em /ecommerce).
      label: "Site",
      href: "/ecommerce",
      icon: HandbagIcon,
      // "Visão geral" (/ecommerce) entra sozinha antes das seções.
      tabs: [
        { label: "Pedidos", href: "/ecommerce/pedidos" },
        { label: "Produtos", href: "/ecommerce/produtos" },
        { label: "Categorias", href: "/ecommerce/categorias" },
        { label: "Opções", href: "/ecommerce/opcoes" },
        { label: "Coleções", href: "/ecommerce/colecoes" },
        { label: "Menu do site", href: "/ecommerce/menu" },
        { label: "Cupons", href: "/ecommerce/cupons" },
        { label: "Clientes", href: "/ecommerce/clientes" },
        { label: "Carrinhos abandonados", href: "/ecommerce/carrinhos" },
        { label: "Avaliações", href: "/ecommerce/avaliacoes" },
      ],
    },
    // Ações de marketing da loja. Por enquanto uma: o Varal de roupinhas (minigame de cupom).
    {
      label: "Marketing",
      href: "/marketing",
      icon: MegaphoneIcon,
      overview: false,
      tabs: [{ label: "Varal de roupinhas", href: "/marketing/varal" }],
    },
    {
      label: "Produção",
      href: "/producao",
      icon: KanbanIcon,
    },
    {
      label: "Estoque",
      href: "/estoque",
      icon: PackageIcon,
      tabs: [
        { label: "Materiais", href: "/estoque/materiais" },
        { label: "Movimentações", href: "/estoque/movimentacoes" },
      ],
    },
    {
      label: "Financeiro",
      href: "/financeiro",
      icon: WalletIcon,
      tabs: [
        { label: "Contas a receber", href: "/financeiro/receber" },
        { label: "Contas a pagar", href: "/financeiro/pagar" },
        { label: "Fluxo de caixa", href: "/financeiro/fluxo-de-caixa" },
      ],
    },
    {
      label: "Relatórios",
      href: "/relatorios",
      icon: ChartLineUpIcon,
    },
  ],
  secondary: [
    {
      label: "Configurações",
      href: "/configuracoes",
      icon: GearSixIcon,
      overview: false,
      tabs: [
        { label: "Usuários", href: "/configuracoes/usuarios" },
        { label: "Funis e etapas", href: "/configuracoes/funis" },
        { label: "Preferências", href: "/configuracoes/preferencias" },
        { label: "Perfil", href: "/configuracoes/perfil" },
        { label: "Acessibilidade", href: "/configuracoes/acessibilidade" },
        { label: "Integrações", href: "/configuracoes/integracoes" },
        { label: "Fotos e vídeos", href: "/configuracoes/midia" },
        { label: "API e webhooks", href: "/configuracoes/api" },
      ],
    },
  ],
  /** Menu do perfil (rodapé da sidebar). */
  account: [
    { label: "Meu perfil", href: "/configuracoes/perfil", icon: SealCheckIcon },
    { label: "Equipe", href: "/configuracoes/usuarios", icon: UsersIcon },
    {
      label: "Novidades",
      href: "/conta/novidades",
      icon: SparkleIcon,
    },
    { label: "Preferências", href: "/configuracoes/preferencias", icon: ToggleLeftIcon },
  ],
  support: [
    {
      label: "Central de ajuda",
      href: "/ajuda",
      icon: InfoIcon,
    },
  ],
} as const satisfies Record<string, readonly NavModule[]>;
