import Image from "next/image";
import { css } from "styled-system/css";
import { WhatsappLogo } from "@/loja/componentes/icones";
import { margens } from "@/loja/componentes/institucional/estilos";
import { fotosDoProjeto, listarProjetos, nomeCurto, rotuloEstilo, type Cor, type Projeto } from "@/loja/lib/casas/catalogo";
import { INSPIRACOES_ATELIE } from "@/loja/lib/casas/inspiracoesAtelie";
import { AVISO_PERSONALIZACAO, AVISO_PRAZO } from "@/loja/lib/catalogo/personalizacao";
import { metadataPagina } from "@/loja/lib/seo/institucional";
import { linkWhatsAppAtelie } from "@/loja/lib/whatsapp";

export const metadata = metadataPagina({
  titulo: "Inspiração de quartos",
  descricao: "Ideias de enxoval, bordados e paletas para montar o quartinho do bebê com o Ateliê Milena Kerbage.",
  caminho: "/inspiracao-de-quartos",
  indexar: true,
});

const grupos: Array<{ id: Projeto["tema"]; titulo: string }> = [
  { id: "menina", titulo: "Para ela" },
  { id: "menino", titulo: "Para ele" },
  { id: "neutro", titulo: "Neutros" },
];

type Inspiracao = { id: string; nome: string; estilo: string; foto: { src: string; alt: string }; tema: Projeto["tema"]; paleta?: readonly Cor[] };

export default function InspiracaoDeQuartos() {
  const referencias: Inspiracao[] = listarProjetos().filter((projeto) => projeto.fotos > 0).map((projeto) => ({
    id: projeto.slug,
    nome: nomeCurto(projeto),
    estilo: rotuloEstilo(projeto.estilo),
    foto: fotosDoProjeto(projeto)[0],
    tema: projeto.tema,
    paleta: projeto.paleta,
  }));
  const projetos: readonly Inspiracao[] = INSPIRACOES_ATELIE.length > 0 ? INSPIRACOES_ATELIE : referencias;
  const secoes = grupos.filter(({ id }) => projetos.some((projeto) => projeto.tema === id));
  return (
    <article className={margens}>
      <header className={css({ maxW: "leitura", mt: { base: "4", desktop: "8" }, mb: "8" })}>
        <h1 className={titulo}>Inspiração de quartos</h1>
        <p className={apoio}>Explore combinações de tecidos, bordados e cores para o quartinho do bebê.</p>
        <p className={apoio}>{AVISO_PERSONALIZACAO}</p>
        <p className={apoio}>{AVISO_PRAZO}</p>
        <nav aria-label="Seções de inspiração" className={css({ display: "flex", gap: "3", flexWrap: "wrap", mt: "5" })}>
          {secoes.map(({ id, titulo }) => <a key={id} href={`#${id}`} className={atalho}>{titulo}</a>)}
        </nav>
      </header>
      {secoes.map(({ id, titulo: nome }) => (
        <section key={id} id={id} aria-labelledby={`${id}-titulo`} className={css({ mb: "10", scrollMarginTop: "24" })}>
          <h2 id={`${id}-titulo`} className={css({ mb: "4", fontSize: "2xl", color: "escuro" })}>{nome}</h2>
          <ul className={grade}>
            {projetos.filter((projeto) => projeto.tema === id).map((projeto) => (
                <li key={projeto.id} className={cartao}>
                  <div className={css({ position: "relative", aspectRatio: "[5 / 4]", bg: "fundoSutil" })}>
                    <Image {...projeto.foto} fill sizes="(min-width: 992px) 32vw, (min-width: 640px) 50vw, 100vw" className={css({ objectFit: "contain" })} />
                  </div>
                  <div className={css({ display: "grid", gap: "2", p: "4" })}>
                    <h3 className={css({ fontWeight: "semibold", color: "escuro" })}>{projeto.nome}</h3>
                    <p className={css({ fontSize: "sm", color: "textoSuave" })}>{projeto.estilo}</p>
                    {projeto.paleta?.length && <ul aria-label="Paleta de referência" className={css({ display: "flex", flexWrap: "wrap", gap: "2" })}>
                      {projeto.paleta.map(({ hex, nome: cor }) => (
                        <li key={hex} title={cor} className={amostra} style={{ backgroundColor: hex }}>
                          <span className={css({ srOnly: true })}>{cor}</span>
                        </li>
                      ))}
                    </ul>}
                    <a href={linkWhatsAppAtelie(`Olá! Gostaria de conversar sobre um quartinho inspirado em ${projeto.nome}.`)} target="_blank" rel="noopener noreferrer" className={whatsapp}>
                      <WhatsappLogo size={18} aria-hidden /> Consultar esta inspiração
                    </a>
                  </div>
                </li>
            ))}
          </ul>
        </section>
      ))}
    </article>
  );
}

const titulo = css({ fontFamily: "titulo", fontSize: { base: "3xl", desktop: "4xl" }, lineHeight: "tight", color: "escuro" });
const apoio = css({ mt: "3", fontSize: "sm", lineHeight: "relaxed", color: "texto" });
const atalho = css({ px: "4", py: "2", borderRadius: "pilula", borderWidth: "1px", borderColor: "borda", fontSize: "sm", color: "escuro", _hover: { bg: "fundoSutil" } });
const grade = css({ display: "grid", gap: "4", gridTemplateColumns: { base: "minmax(0, 1fr)", sm: "repeat(2, minmax(0, 1fr))", desktop: "repeat(3, minmax(0, 1fr))" } });
const cartao = css({ display: "grid", overflow: "hidden", borderRadius: "cartao", bg: "superficie", borderWidth: "1px", borderColor: "borda" });
const amostra = css({ w: "4", h: "4", borderRadius: "full", borderWidth: "1px", borderColor: "borda" });
const whatsapp = css({ display: "inline-flex", alignItems: "center", gap: "2", mt: "1", fontSize: "sm", color: "marcaTexto", _hover: { textDecoration: "underline" } });
