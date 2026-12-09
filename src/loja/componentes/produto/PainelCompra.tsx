"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { css, cx } from "styled-system/css";
import { CalendarBlank, CaretDown, CaretRight, Info, Needle } from "@/loja/componentes/icones";
import { DESCONTO_PIX_PERCENTUAL } from "@/loja/lib/carrinho/totais";
import type { Produto } from "@/loja/lib/catalogo/exemplos";
import { AVISO_PERSONALIZACAO, AVISO_PRAZO } from "@/loja/lib/catalogo/personalizacao";
import { slugificar } from "@/loja/lib/catalogo/listagem";
import { EMPRESA } from "@/loja/lib/empresa";
import { precoOuConsulta, semPreco } from "@/loja/lib/formatacao/moeda";
import { linkWhatsAppAtelie } from "@/loja/lib/whatsapp";
import { abrirFormularioAvaliacao } from "./avaliacoes/eventos";
import { BotaoFavoritar } from "./BotaoFavoritar";
import { amostraDaCor } from "./cores";
import { dividirNome, partesDaOpcao } from "./dados";
import { Estrelas } from "./Estrelas";

export type DadosCompra = Pick<Produto, "slug" | "nome" | "preco" | "trilha" | "variacao" | "personalizacao"> & {
  paleta: string[];
  prontaEntrega: boolean;
  avaliacoes: { nota: number; total: number } | null;
};

const BORDADOS = ["Sem bordado", "Com bordado"];
const ROTULO_PIX = `${DESCONTO_PIX_PERCENTUAL}% OFF no Pix`;

export function PainelCompra({ dados }: { dados: DadosCompra }) {
  const { base, variacao: complementoNome } = dividirNome(dados.nome);
  const variacao = dados.variacao;
  const [escolha, setEscolha] = useState("");
  const [bordado, setBordado] = useState("");
  const [cores, setCores] = useState("");
  const [consultaFixa, setConsultaFixa] = useState(false);
  const botaoPrincipal = useRef<HTMLAnchorElement>(null);
  const opcao = variacao?.opcoes.find(({ rotulo }) => rotulo === escolha);
  const parteEscolhida = opcao && partesDaOpcao(opcao.rotulo);
  const preco = semPreco(dados.preco) ? dados.preco : ((Math.round(Number(dados.preco) * 100) + (opcao?.acrescimoCentavos ?? 0)) / 100).toFixed(2);
  const temPreco = !semPreco(preco);

  useEffect(() => {
    const tamanho = new URLSearchParams(window.location.search).get("tamanho");
    const correspondente = variacao?.opcoes.find(({ rotulo, disponivel }) => disponivel && slugificar(partesDaOpcao(rotulo).curto) === tamanho);
    setEscolha(correspondente?.rotulo ?? "");
    setBordado("");
    setCores("");
  }, [dados.slug, variacao]);

  useEffect(() => {
    const botao = botaoPrincipal.current;
    if (!botao) return;
    let passou = false;
    let noRodape = false;
    const atualizar = () => setConsultaFixa(passou && !noRodape);
    const observaBotao = new IntersectionObserver(([entrada]) => {
      passou = !entrada.isIntersecting && entrada.boundingClientRect.top < 0;
      atualizar();
    });
    observaBotao.observe(botao);
    const observaRodape = new IntersectionObserver(([entrada]) => {
      noRodape = entrada.isIntersecting;
      atualizar();
    }, { rootMargin: "0px 0px 100px 0px" });
    const rodape = document.querySelector("footer");
    if (rodape) observaRodape.observe(rodape);
    return () => {
      observaBotao.disconnect();
      observaRodape.disconnect();
    };
  }, []);

  function selecionar(rotulo: string) {
    const proxima = escolha === rotulo ? "" : rotulo;
    setEscolha(proxima);
    const url = new URL(window.location.href);
    if (proxima) url.searchParams.set("tamanho", slugificar(partesDaOpcao(proxima).curto));
    else url.searchParams.delete("tamanho");
    window.history.replaceState(window.history.state, "", url);
  }

  const consulta = linkWhatsAppAtelie([
    `Olá! Gostaria de consultar ${dados.nome}.`,
    opcao && `Opção: ${opcao.rotulo}.`,
    bordado && `Bordado: ${bordado}.`,
    cores.trim() && `Cores que imaginei: ${cores.trim()}.`,
  ].filter(Boolean).join("\n"));

  return (
    <div id="painel-compra" className={painel}>
      {dados.trilha.length > 0 && (
        <nav aria-label="Você está em" className={trilha}>
          <ol className={css({ display: "flex", flexWrap: "wrap" })}>
            {dados.trilha.map(({ rotulo, href }, indice) => (
              <li key={href}>
                {indice > 0 && <span aria-hidden className={css({ mx: "1" })}>/</span>}
                <Link href={href}>{rotulo}</Link>
              </li>
            ))}
          </ol>
        </nav>
      )}

      <div>
        <div className={linhaTitulo}>
          <h1 className={titulo}>{base}{complementoNome && <span className={css({ color: "textoSuave" })}> {complementoNome}</span>}</h1>
          <BotaoFavoritar slug={dados.slug} nome={dados.nome} variante="linha" />
        </div>
        <p className={precoEstilo}>{precoOuConsulta(preco)}{temPreco && <span className={seloPix}>{ROTULO_PIX}</span>}</p>
        <p className={notaPersonalizacao}><Needle size={16} aria-hidden className={iconeAviso} />{AVISO_PERSONALIZACAO}</p>
      </div>

      <div>
        {dados.paleta.length > 0 && <>
          <p className={rotulo}>Paleta do conjunto</p>
          <ul aria-label="Cores de referência do conjunto" className={amostras}>
            {dados.paleta.map((cor) => {
              const amostra = amostraDaCor(cor);
              return <li key={cor}>{amostra && <span aria-hidden className={cx(circulo, amostra)} />}{cor}</li>;
            })}
          </ul>
        </>}
        <label className={rotulo}>
          Cores que você imagina <span className={opcional}>(opcional)</span>
          <input type="text" value={cores} onChange={(evento) => setCores(evento.target.value)} maxLength={120} className={campo} placeholder="Ex.: linho cru e verde-oliva" />
        </label>
      </div>

      {variacao && variacao.opcoes.length > 0 && (
        <fieldset className={css({ minW: "0" })}>
          <legend className={rotulo}>{variacao.titulo} <span className={opcional}>(opcional)</span></legend>
          <div className={opcoes}>
            {variacao.opcoes.map(({ rotulo: nome, disponivel }) => (
              <button key={nome} type="button" aria-pressed={escolha === nome} disabled={!disponivel} onClick={() => selecionar(nome)} className={botaoOpcao}>
                {partesDaOpcao(nome).curto}
              </button>
            ))}
          </div>
          {parteEscolhida?.detalhe && <p className={textoApoio}>{parteEscolhida.detalhe}</p>}
        </fieldset>
      )}

      {dados.personalizacao && (
        <fieldset className={css({ minW: "0" })}>
          <legend className={rotulo}>Bordado do nome <span className={opcional}>(opcional)</span></legend>
          <div className={opcoes}>
            {BORDADOS.map((nome) => (
              <button key={nome} type="button" aria-pressed={bordado === nome} onClick={() => setBordado(bordado === nome ? "" : nome)} className={botaoOpcao}>{nome}</button>
            ))}
          </div>
        </fieldset>
      )}

      <div className={entrega}>
        <ul aria-label="Entrega e retirada" className={opcoesEntrega}>
          <li><strong>Entrega para todo o Brasil</strong><span>Frete combinado pelo WhatsApp</span></li>
          <li><strong>Retirada no ateliê</strong><span>{EMPRESA.cidade}/{EMPRESA.uf}</span></li>
        </ul>
        <p className={avisoPrazo}><CalendarBlank size={17} aria-hidden className={iconeAviso} />{dados.prontaEntrega ? `Pronta entrega. ${AVISO_PRAZO}` : AVISO_PRAZO}</p>
      </div>

      <div>
        <a ref={botaoPrincipal} href={consulta} target="_blank" rel="noopener noreferrer" className={botaoConsulta}>
          <span>Consultar pelo WhatsApp</span>
          <span className={precoBotao}>{precoOuConsulta(preco)}</span>
        </a>
        {temPreco && <p className={textoApoio}><Info size={15} aria-hidden />Consulte o parcelamento com o ateliê · {ROTULO_PIX}</p>}
      </div>

      {dados.avaliacoes ? (
        <a href="#avaliacoes" className={resumoAvaliacoes}>
          <span>{dados.avaliacoes.nota.toFixed(1).replace(".", ",")}</span>
          <Estrelas nota={dados.avaliacoes.nota} />
          <span className={totalAvaliacoes}>{dados.avaliacoes.total} {dados.avaliacoes.total === 1 ? "avaliação" : "avaliações"}<CaretDown size={14} aria-hidden /></span>
        </a>
      ) : (
        <button type="button" aria-haspopup="dialog" onClick={abrirFormularioAvaliacao} className={resumoAvaliacoes}>
          <Estrelas nota={0} />
          <span className={totalAvaliacoes}>Seja a primeira a avaliar<CaretRight size={14} aria-hidden /></span>
        </button>
      )}

      <div data-compra-fixa={consultaFixa || undefined} className={trilhoPilula}>
        <a href={consulta} target="_blank" rel="noopener noreferrer" className={botaoConsulta}>
          <span>Consultar pelo WhatsApp</span><span className={precoBotao}>{precoOuConsulta(preco)}</span>
        </a>
      </div>
    </div>
  );
}

const painel = css({ display: "flex", flexDirection: "column", gap: { base: "3", desktop: "4" } });
const trilha = css({ display: { base: "none", desktop: "block" }, fontSize: "sm", lineHeight: "texto", color: "textoSuave", "& a:hover": { textDecoration: "underline" } });
const linhaTitulo = css({ display: "grid", gridTemplateColumns: "[1fr 40px]", alignItems: "start", gap: "3" });
const titulo = css({ fontFamily: "corpo", fontSize: "subtitulo", fontWeight: "normal", lineHeight: "subtitulo", letterSpacing: "bloco", color: "escuro", textWrap: "pretty" });
const precoEstilo = css({ display: "flex", alignItems: "center", flexWrap: "wrap", gap: "2", mt: "2", fontSize: "sm", color: "escuro" });
const seloPix = css({ px: "2", borderRadius: "pilula", bg: "sucessoSuave", fontSize: "xs", fontWeight: "medium", lineHeight: "[20px]", color: "sucesso" });
const rotulo = css({ display: "block", fontSize: "sm", fontWeight: "medium", color: "escuro" });
const opcional = css({ fontWeight: "normal", color: "textoSuave" });
const amostras = css({
  display: "flex", flexWrap: "wrap", gap: "2", my: "2", fontSize: "xs", lineHeight: "texto", color: "textoSuave",
  "& li": { display: "inline-flex", alignItems: "center", gap: "1.5" },
});
const circulo = css({ display: "block", w: "5", h: "5", borderRadius: "pilula", boxShadow: "[inset 0 0 0 1px token(colors.contornoAmostra)]" });
const campo = css({ display: "block", w: "full", minH: "10", mt: "1", px: "3", borderWidth: "1px", borderColor: "borda", borderRadius: "md", bg: "superficie", fontWeight: "normal", _focusVisible: { outline: "none", boxShadow: "anelFoco" } });
const opcoes = css({ display: "flex", flexWrap: "wrap", gap: "2", mt: "1.5" });
const botaoOpcao = css({
  minH: "10", px: "3", borderRadius: "[4.8px]", borderWidth: "1px", borderColor: "borda", bg: "superficie", fontSize: "sm", color: "escuro", cursor: "pointer",
  _hover: { borderColor: "escuro" }, "&[aria-pressed=true]": { borderColor: "escuro", fontWeight: "semibold" },
  _disabled: { color: "desabilitado", bg: "fundoSutil", textDecoration: "line-through", cursor: "not-allowed" }, _focusVisible: { boxShadow: "anelFoco" },
});
const notaPersonalizacao = css({ display: "flex", gap: "2", mt: "2.5", px: "2", py: "2", borderRadius: "md", bg: "marcaSuave", fontSize: "xs", lineHeight: "texto", color: "texto" });
const iconeAviso = css({ flexShrink: "0", mt: "0.5", color: "marcaTexto" });
const entrega = css({ pt: "2.5", borderTopWidth: "1px", borderColor: "borda" });
const opcoesEntrega = css({
  display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: "2", lineHeight: "texto", fontSize: "xs", color: "textoSuave",
  "& li": { display: "flex", flexDirection: "column", gap: "0.5", borderWidth: "1px", borderColor: "borda", borderRadius: "[4.8px]", px: "2", py: "1.5" },
  "& strong": { fontWeight: "medium", color: "escuro" },
});
const avisoPrazo = css({ mt: "2", display: "flex", gap: "2", fontSize: "xs", color: "textoSuave", lineHeight: "texto" });
const botaoConsulta = css({
  display: "flex", alignItems: "center", justifyContent: "space-between", gap: "3", minH: "11", px: "4", py: "2.5", borderRadius: "pilula",
  bg: "marca", color: "sobreDestaque", fontSize: "sm", fontWeight: "medium", lineHeight: "texto", _hover: { bg: "marcaContraste" }, _focusVisible: { boxShadow: "anelFoco" },
});
const precoBotao = css({ flexShrink: "0", whiteSpace: "nowrap" });
const textoApoio = css({ display: "flex", gap: "1.5", alignItems: "center", mt: "1.5", fontSize: "xs", lineHeight: "texto", color: "textoSuave" });
const resumoAvaliacoes = css({
  display: "flex", alignItems: "center", gap: "2", w: "full", pt: "2", borderTopWidth: "1px", borderColor: "borda", color: "escuro", fontSize: "sm", cursor: "pointer",
  _focusVisible: { boxShadow: "anelFoco" }, _hover: { "& > span:last-child": { textDecoration: "underline" } },
});
const totalAvaliacoes = css({ display: "inline-flex", alignItems: "center", gap: "1", ml: "auto" });
const trilhoPilula = css({
  position: "fixed", bottom: "[calc(16px + env(safe-area-inset-bottom))]", left: "[50%]", zIndex: "pilulaCompra", w: "max-content", maxW: "[calc(100vw - 24px)]",
  transform: "translate(-50%, 8px)", opacity: "0", visibility: "hidden", transitionProperty: "opacity, visibility, transform", transitionDuration: "aparecer",
  "&[data-compra-fixa]": { opacity: "1", visibility: "visible", transform: "translate(-50%, 0)" },
});
