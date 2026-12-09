import type { CardMenu, ItemMenu, LinkMenu } from "./menu";

export const INSPIRACAO = { rotulo: "Inspiração de quartos", href: "/inspiracao-de-quartos" };
export const TECIDOS_E_CUIDADOS = { rotulo: "Tecidos e cuidados", href: "/ajuda/tecidos-e-cuidados" };

function painelDeLinks(id: string, link: LinkMenu, destaques: LinkMenu[], cards: CardMenu[] = [], soBotao = false): ItemMenu {
  return {
    id,
    ...link,
    soBotao,
    painel: { tipo: "colunas", destaques, secundarios: [], colunas: [], cards },
  };
}

function rotuloDoMenu(rotulo: string): string {
  if (/^para (ela|menina)$/i.test(rotulo.trim())) return "Menina";
  if (/^para (ele|menino)$/i.test(rotulo.trim())) return "Menino";
  return rotulo;
}

/** Agrupa as categorias cadastradas e mantém os atalhos essenciais à vista no desktop e no celular. */
export function menuDaVitrine(cadastrado: ItemMenu[]): ItemMenu[] {
  const berco = { rotulo: "Kit berço", href: "/kit-berco" };
  const maternidade = { rotulo: "Maternidade", href: "/kit-maternidade" };
  const menina = { rotulo: "Menina", href: "/kit-berco/kits/menina" };
  const menino = { rotulo: "Menino", href: "/kit-berco/kits/menino" };
  const unissex = { rotulo: "Unissex", href: "/kit-berco/kits/unissex" };
  const bercoMaternidade = { rotulo: "Kit berço maternidade", href: "/kit-maternidade/kit-berco-maternidade" };
  const paninhos = { rotulo: "Kit paninhos", href: "/kit-paninhos" };
  const complementares = { rotulo: "Complementares", href: "/itens-complementares" };
  const camaKids = { rotulo: "Kit cama kids", href: "/kit-cama-kids" };
  const camaAdulto = { rotulo: "Kit cama adulto", href: "/kit-cama-adulto" };
  const principais = new Set([berco.href, maternidade.href, INSPIRACAO.href, TECIDOS_E_CUIDADOS.href]);
  const outras = new Map(cadastrado.flatMap(({ rotulo, href, soBotao }) =>
    href.startsWith("/") && !href.startsWith("//") && !principais.has(href) && !soBotao ? [[href, { rotulo: rotuloDoMenu(rotulo), href }]] as const : []));
  for (const link of [camaKids, camaAdulto, paninhos, complementares]) if (!outras.has(link.href)) outras.set(link.href, link);

  const midias = cadastrado.flatMap(({ painel }) => painel.cards);
  function card(link: LinkMenu, tom: CardMenu["tom"], icone: CardMenu["icone"], hrefLegado?: string): CardMenu {
    const existente = midias.find(({ href, src }) => href === link.href && src)
      ?? midias.find(({ href, src }) => href === hrefLegado && src)
      ?? midias.find(({ href }) => href === link.href);
    return { tom, icone, ...existente, ...link };
  }

  return [
    painelDeLinks("kit-berco", berco, [{ rotulo: "Todos os kits de berço", href: berco.href }], [
      card(menina, "rose", "flor"), card(menino, "azul", "nuvem"),
      card(unissex, "linho", "bebe"), card(complementares, "salviaClara", "coracao"),
    ]),
    painelDeLinks("kit-maternidade", maternidade, [{ rotulo: "Todos os kits de maternidade", href: maternidade.href }], [
      card(bercoMaternidade, "areia", "presente", maternidade.href), card(paninhos, "salviaClara", "bebe"),
    ]),
    painelDeLinks("mais-produtos", { rotulo: "Mais produtos", href: "/busca" },
      [...outras.values()].filter(({ href }) => ![camaKids.href, camaAdulto.href, complementares.href].includes(href)), [
        card(camaKids, "rose", "nuvem"), card(camaAdulto, "linho", "lua"), card(complementares, "salviaClara", "coracao"),
      ], true),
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
