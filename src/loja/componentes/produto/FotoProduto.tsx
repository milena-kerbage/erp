import {ImagemNativa as Image} from "./ImagemNativa";
import { css, cx } from "styled-system/css";
import type { TomMidia } from "@/loja/componentes/inicio/Midia";
import { ehFotoDoCatalogo, type Foto } from "@/loja/lib/catalogo/fotos";
import { fotoDeEspera } from "@/loja/lib/fotosAtelie";
import { brilhoAoCarregar } from "./esqueleto";
import { ImagemSuave } from "./ImagemSuave";

// Foto do produto (fundo de estúdio, 1:1) ou, enquanto a peça não tem foto, uma foto do ateliê
// (fotosAtelie.ts, decorativa): nunca o bloco só com ícone.
// Quem usa define o formato pela className (aspectRatio ou w/h) e diz em `sizes` a largura real
// que a foto ocupa, para o next/image não baixar a versão de 1600 px numa miniatura.
// A foto cadastrada aparece inteira e centralizada na moldura. A foto decorativa preenche a moldura.
// `segunda`: a 2ª foto, que entra por cima no hover do card (classe "group"), só onde há mouse.
// `cor` e `rotulo` variam a foto do ateliê usada na falta da foto da peça. A foto entra com fade.
export function FotoProduto({
  foto,
  segunda,
  sizes,
  className,
  rotulo,
  tom = "claro",
  cor,
  preload = false,
}: {
  foto?: Foto;
  segunda?: Foto;
  sizes: string;
  className?: string;
  rotulo?: string; // varia a foto do ateliê quando a peça ainda não tem foto
  tom?: "claro" | "forte";
  cor?: TomMidia;
  preload?: boolean; // primeira foto da página de produto (LCP)
}) {
  const imagem = foto ?? { ...fotoDeEspera("bebe", `${rotulo ?? ""}|${cor ?? ""}|${tom}`), alt: "" };
  return (
    <div className={cx(moldura, brilhoAoCarregar, className)}>
      <ImagemSuave src={imagem.src} alt={imagem.alt} fill sizes={sizes} preload={preload} className={foto ? imagemInteira : imagemDecorativa} />
      {segunda && <Image src={segunda.src} alt="" fill sizes={sizes} unoptimized={ehFotoDoCatalogo(segunda.src)} className={fotoHover} />}
    </div>
  );
}

const imagemInteira = css({ objectFit: "contain", objectPosition: "center" });
const imagemDecorativa = css({ objectFit: "cover", objectPosition: "center" });
const fotoHover = cx(imagemInteira, css({
  objectPosition: "center",
  bg: "fundoProduto",
  opacity: "0",
  transition: "opacity",
  transitionDuration: "lenta",
  "@media (hover: hover)": { _groupHover: { opacity: "1" } },
}));

// A aproximação é só do card. A galeria guarda o enquadramento original da foto.
export const aproximarFotoDoCard = css({ "& img": { transform: "scale(1.15)" } });

const moldura = css({ position: "relative", flexShrink: "0", overflow: "hidden", bg: "fundoProduto" });
