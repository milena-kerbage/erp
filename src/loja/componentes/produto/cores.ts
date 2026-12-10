import { css } from "styled-system/css";

// Preenchimento das bolinhas de cor (tokens tecido.*), usado na página de produto e no card da listagem.
const CORES: Record<string, string> = {
  Amarelo: css({ bg: "[#e4c35c]" }),
  "Azul-marinho": css({ bg: "[#334867]" }),
  Bege: css({ bg: "[#cfb99d]" }),
  Dourado: css({ bg: "[#b79554]" }),
  Lilás: css({ bg: "[#bcabcf]" }),
  Pêssego: css({ bg: "[#e7af92]" }),
  Rosê: css({ bg: "tecido.rose" }),
  Terracota: css({ bg: "[#b6694d]" }),
  "Azul bebê": css({ bg: "tecido.azulBebe" }),
  "Verde-claro": css({ bg: "[#bdcaac]" }),
  "Verde-água": css({ bg: "[#a9cbbd]" }),
  "Verde-escuro": css({ bg: "[#486049]" }),
  "Verde-menta": css({ bg: "[#bed9c1]" }),
  "Verde-sálvia": css({ bg: "tecido.salvia" }),
  Vermelho: css({ bg: "[#a14443]" }),
  Vinho: css({ bg: "[#78384c]" }),
  Cru: css({ bg: "tecido.cru" }),
  Cinza: css({ bg: "tecido.cinza" }),
  Branco: css({ bg: "tecido.branco" }),
};

const PADRAO = css({ bg: "placeholderForte" });

export function classeDaCor(rotulo: string): string {
  return CORES[rotulo] ?? PADRAO;
}

export function amostraDaCor(rotulo: string): string | undefined {
  return CORES[rotulo];
}
