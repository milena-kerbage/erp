import type { ItemMenu, LinkMenu } from "./menu";

export const INSPIRACAO = { rotulo: "Inspiração de quartos", href: "/inspiracao-de-quartos" };
export const TECIDOS_E_CUIDADOS = { rotulo: "Tecidos e cuidados", href: "/ajuda/tecidos-e-cuidados" };

function painelDeLinks(id: string, link: LinkMenu, destaques: LinkMenu[], soBotao = false): ItemMenu {
  return {
    id,
    ...link,
    soBotao,
    painel: { tipo: "colunas", destaques, secundarios: [], colunas: [], cards: [] },
  };
}

/** Agrupa as categorias cadastradas e mantém os atalhos essenciais à vista no desktop e no celular. */
export function menuDaVitrine(cadastrado: ItemMenu[]): ItemMenu[] {
  const berco = { rotulo: "Kit berço", href: "/kit-berco" };
  const maternidade = { rotulo: "Maternidade", href: "/kit-maternidade" };
  const principais = new Set([berco.href, maternidade.href, INSPIRACAO.href, TECIDOS_E_CUIDADOS.href]);
  const outras = new Map(cadastrado.flatMap(({ rotulo, href, soBotao }) =>
    href.startsWith("/") && !href.startsWith("//") && !principais.has(href) && !soBotao ? [[href, { rotulo, href }]] as const : []));
  for (const link of [
    { rotulo: "Kit cama kids", href: "/kit-cama-kids" },
    { rotulo: "Kit cama adulto", href: "/kit-cama-adulto" },
    { rotulo: "Kit paninhos", href: "/kit-paninhos" },
    { rotulo: "Complementares", href: "/itens-complementares" },
  ]) if (!outras.has(link.href)) outras.set(link.href, link);

  return [
    painelDeLinks("kit-berco", berco, [
      { rotulo: "Todos os kits de berço", href: berco.href },
      { rotulo: "Para ela", href: "/kit-berco/kits/menina" },
      { rotulo: "Para ele", href: "/kit-berco/kits/menino" },
      { rotulo: "Unissex", href: "/kit-berco/kits/unissex" },
    ]),
    painelDeLinks("kit-maternidade", maternidade, [
      { rotulo: "Todos os kits de maternidade", href: maternidade.href },
      { rotulo: "Kit berço maternidade", href: "/kit-maternidade/kit-berco-maternidade" },
      { rotulo: "Kit paninhos", href: "/kit-paninhos" },
    ]),
    painelDeLinks("mais-produtos", { rotulo: "Mais produtos", href: "/busca" }, [...outras.values()], true),
    painelDeLinks("inspiracao", INSPIRACAO, []),
    painelDeLinks("tecidos-e-cuidados", TECIDOS_E_CUIDADOS, []),
  ];
}

export function temSubmenu(item: ItemMenu): boolean {
  const painel = item.painel;
  return painel.cards.length > 0 || (painel.tipo === "colunas" && Boolean(
    painel.destaques.length || painel.secundarios.length || painel.colunas.length || painel.promo,
  ));
}
