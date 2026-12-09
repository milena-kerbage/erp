"use client";

import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import { css } from "styled-system/css";
import { AVISO_PERSONALIZACAO, AVISO_PRAZO } from "@/loja/lib/catalogo/personalizacao";
import type { Produto } from "@/loja/lib/catalogo/exemplos";
import { slugificar } from "@/loja/lib/catalogo/listagem";
import { precoOuConsulta } from "@/loja/lib/formatacao/moeda";
import { linkWhatsAppAtelie } from "@/loja/lib/whatsapp";
import { CalendarBlank, Needle, WhatsappLogo } from "@/loja/componentes/icones";
import { BotaoFavoritar } from "./BotaoFavoritar";
import { amostraDaCor } from "./cores";
import { partesDaOpcao } from "./dados";
import { Estrelas } from "./Estrelas";

export type DadosCompra = Pick<Produto, "slug" | "nome" | "preco" | "trilha" | "variacao" | "personalizacao"> & {
  descricao: string;
  paleta: string[];
  avaliacoes: { nota: number; total: number } | null;
};

export function PainelCompra({ dados, children }: { dados: DadosCompra; children?: ReactNode }) {
  const variacao = dados.variacao && !/^cores?\b/i.test(dados.variacao.titulo) ? dados.variacao : undefined;
  const opcoes = variacao?.opcoes ?? [];
  const [escolha, setEscolha] = useState("");
  const [bordado, setBordado] = useState("");
  const [cores, setCores] = useState("");
  const opcao = opcoes.find(({ rotulo }) => rotulo === escolha);
  const precoBase = Number(dados.preco);
  const preco = precoBase > 0 ? ((Math.round(precoBase * 100) + (opcao?.acrescimoCentavos ?? 0)) / 100).toFixed(2) : dados.preco;

  useEffect(() => {
    const tamanho = new URLSearchParams(window.location.search).get("tamanho");
    const correspondente = variacao?.opcoes.find(({ rotulo, disponivel }) => disponivel && slugificar(partesDaOpcao(rotulo).curto) === tamanho);
    setEscolha(correspondente?.rotulo ?? "");
    setBordado("");
    setCores("");
  }, [dados.slug, variacao]);

  const mensagem = [
    `Olá! Gostaria de consultar ${dados.nome}.`,
    opcao && `Opção: ${opcao.rotulo}.`,
    bordado && `Bordado: ${bordado}.`,
    cores.trim() && `Cores que imaginei: ${cores.trim()}.`,
  ].filter(Boolean).join("\n");

  return (
    <div id="painel-compra" className={painel}>
      {dados.trilha.length > 0 && (
        <nav aria-label="Você está em">
          <ol className={trilha}>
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
        <div className={css({ display: "flex", justifyContent: "space-between", alignItems: "start", gap: "3" })}>
          <h1 className={titulo}>{dados.nome}</h1>
          <BotaoFavoritar slug={dados.slug} nome={dados.nome} variante="linha" />
        </div>
        <p className={css({ mt: "2", fontSize: "lg", fontWeight: "semibold", color: "escuro" })}>{precoOuConsulta(preco)}</p>
        <p className={aviso}>
          <Needle size={18} aria-hidden className={iconeAviso} />
          <span>{AVISO_PERSONALIZACAO}</span>
        </p>
      </div>
      <p className={texto}>{dados.descricao}</p>
      {dados.paleta.length > 0 && (
        <div>
          <p className={rotulo}>Paleta do conjunto</p>
          <ul className={css({ display: "flex", gap: "2", flexWrap: "wrap", mt: "2" })} aria-label="Cores de referência do conjunto">
            {dados.paleta.map((cor) => {
              const tom = amostraDaCor(cor);
              return (
                <li key={cor} className={css({ display: "inline-flex", gap: "2", alignItems: "center", fontSize: "sm", color: "textoSuave" })}>
                  {tom && <span aria-hidden className={`${amostra} ${tom}`} />}{cor}
                </li>
              );
            })}
          </ul>
        </div>
      )}
      <div className={css({ display: "grid", gap: "3" })}>
        {variacao && opcoes.some(({ disponivel }) => disponivel) && (
          <label className={rotulo}>
            {variacao.titulo} <span className={opcional}>(opcional)</span>
            <select value={escolha} onChange={(evento) => setEscolha(evento.target.value)} className={campo}>
              <option value="">Combinar com o ateliê</option>
              {opcoes.filter(({ disponivel }) => disponivel).map(({ rotulo }) => <option key={rotulo} value={rotulo}>{rotulo}</option>)}
            </select>
          </label>
        )}
        {dados.personalizacao && (
          <label className={rotulo}>
            Bordado <span className={opcional}>(opcional)</span>
            <select value={bordado} onChange={(evento) => setBordado(evento.target.value)} className={campo}>
              <option value="">Combinar com o ateliê</option>
              <option>Com bordado</option>
              <option>Sem bordado</option>
            </select>
          </label>
        )}
        <label className={rotulo}>
          Cores que você imagina <span className={opcional}>(opcional)</span>
          <input type="text" value={cores} onChange={(evento) => setCores(evento.target.value)} maxLength={120} className={campo} placeholder="Ex.: linho cru e verde-oliva" />
        </label>
      </div>
      <p className={aviso}>
        <CalendarBlank size={18} aria-hidden className={iconeAviso} />
        <span>{AVISO_PRAZO}</span>
      </p>
      <a href={linkWhatsAppAtelie(mensagem)} target="_blank" rel="noopener noreferrer" className={acao}>
        <WhatsappLogo size={22} aria-hidden /> Consultar pelo WhatsApp
      </a>
      {dados.avaliacoes && (
        <a href="#avaliacoes" className={css({ display: "inline-flex", flexWrap: "wrap", alignItems: "center", gap: "2", color: "texto", fontSize: "sm" })}>
          <Estrelas nota={dados.avaliacoes.nota} />
          {dados.avaliacoes.total} {dados.avaliacoes.total === 1 ? "avaliação" : "avaliações"}
        </a>
      )}
      {children}
    </div>
  );
}

const painel = css({ display: "flex", flexDirection: "column", gap: "4" });
const trilha = css({ display: "flex", flexWrap: "wrap", fontSize: "sm", color: "textoSuave", "& a:hover": { textDecoration: "underline" } });
const titulo = css({ fontFamily: "corpo", fontSize: "subtitulo", lineHeight: "bloco", letterSpacing: "bloco", color: "escuro" });
const aviso = css({ display: "flex", gap: "2", mt: "2", fontSize: "sm", color: "texto", lineHeight: "texto" });
const iconeAviso = css({ flexShrink: "0", mt: "0.5", color: "marcaTexto" });
const texto = css({ fontSize: "sm", lineHeight: "relaxed", color: "texto" });
const rotulo = css({ display: "block", fontSize: "sm", fontWeight: "semibold", color: "escuro" });
const opcional = css({ fontWeight: "normal", color: "textoSuave" });
const amostra = css({ display: "inline-block", w: "4", h: "4", borderRadius: "full", borderWidth: "1px", borderColor: "borda", flexShrink: "0" });
const campo = css({ display: "block", w: "full", minH: "11", mt: "1", px: "3", borderWidth: "1px", borderColor: "borda", borderRadius: "md", bg: "superficie", color: "escuro", fontWeight: "normal", _focusVisible: { outline: "none", boxShadow: "anelFoco" } });
const acao = css({ display: "inline-flex", alignItems: "center", justifyContent: "center", gap: "2", minH: "12", px: "4", borderRadius: "pilula", bg: "escuro", color: "white", fontWeight: "semibold", _hover: { opacity: "0.88" }, _focusVisible: { outline: "none", boxShadow: "anelFoco" } });
