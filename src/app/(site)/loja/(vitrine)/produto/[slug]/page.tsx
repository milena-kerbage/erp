import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import { css } from "styled-system/css";
import { Avaliacoes } from "@/loja/componentes/produto/Avaliacoes";
import { produtoParaPagina } from "@/loja/componentes/produto/apresentacaoPdp";
import { abasDe, destaquesDe, fotosDoProduto, linhaDe, usoDe } from "@/loja/componentes/produto/dados";
import { Destaques } from "@/loja/componentes/produto/Destaques";
import { Galeria } from "@/loja/componentes/produto/Galeria";
import { GavetaDetalhes } from "@/loja/componentes/produto/GavetaDetalhes";
import { type Look, Looks } from "@/loja/componentes/produto/Looks";
import { PainelCompra } from "@/loja/componentes/produto/PainelCompra";
import { FaleComAtelie, HeroLinha, PensadoPara, PorQueVaiAmar, recuo, VoceTambem } from "@/loja/componentes/produto/secoes";
import { JsonLd } from "@/loja/componentes/seo/JsonLd";
import { indiceDaLoja } from "@/lib/loja/catalogo";
import { PRONTA_ENTREGA, type Produto } from "@/loja/lib/catalogo/exemplos";
import { fotoPrincipal } from "@/loja/lib/catalogo/fotos";
import { destinoDoUnido } from "@/loja/lib/catalogo/unidos";
import { comVersao, compartilhamento, robotsDoCatalogo, semMarca, SITE } from "@/loja/lib/seo/compartilhar";
import { schemaProduto, schemaTrilha } from "@/loja/lib/seo/produto";
import { avaliacoesIniciais } from "@/loja/lib/avaliacoes/servidor";

// Avaliações aprovadas vêm do banco com cache por produto: a página é regenerada em até 10 min, ou na
// hora quando o ERP modera (revalidateTag "avaliacoes:<slug>").
export const revalidate = 600;

// Catálogo do cadastro do ERP (ou o de exemplo, no fallback): src/lib/loja/catalogo.ts. Produto novo
// depois do build é gerado na primeira visita.
export async function generateStaticParams() {
  return (await indiceDaLoja()).listarSlugs().map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: PageProps<"/loja/produto/[slug]">): Promise<Metadata> {
  const { buscarProduto, catalogo } = await indiceDaLoja();
  const cadastrado = buscarProduto((await params).slug);
  if (!cadastrado) return {};
  const produto = produtoParaPagina(cadastrado);
  const titulo = semMarca(produto.seo?.titulo ?? produto.nome);
  const descricao = produto.seo?.descricao ?? `${produto.resumo} Do Ateliê Milena Kerbage, em Fortaleza: pode ser personalizado e tem entrega para todo o Brasil.`;
  const caminho = `/produto/${produto.slug}`;
  return {
    title: titulo,
    description: descricao,
    alternates: { canonical: caminho },
    // Foto, nome e "a partir de" na prévia do link (WhatsApp, Instagram, Facebook): /og/produto/{slug}.
    ...compartilhamento({ titulo: `${titulo} | ${SITE}`, descricao, caminho, imagem: comVersao(`/og/produto/${produto.slug}`, catalogo.versao), alt: fotoPrincipal(produto)?.alt ?? produto.nome }),
    // Catálogo real (cadastro do ERP) indexado; o de exemplo (preços fictícios), nunca.
    robots: robotsDoCatalogo(catalogo.origem),
  };
}

export default async function PaginaProduto({ params }: PageProps<"/loja/produto/[slug]">) {
  const { buscarProduto, buscarVarios } = await indiceDaLoja();
  const { slug } = await params;
  const cadastrado = buscarProduto(slug);
  if (!cadastrado) {
    // Produto repetido que foi unido a outro: o endereço antigo leva ao que ficou.
    const destino = destinoDoUnido(slug);
    if (destino && buscarProduto(destino)) permanentRedirect(`/produto/${destino}`);
    notFound();
  }
  const produto = produtoParaPagina(cadastrado);
  const complementos = buscarVarios(produto.complementos).slice(0, 4).map(produtoParaPagina);
  const semelhantes = buscarVarios(produto.semelhantes).slice(0, 8).map(produtoParaPagina);
  const categoria = produto.trilha.at(-1);
  const avaliacoes = await avaliacoesIniciais(produto.slug);
  const resumo = avaliacoes && avaliacoes.resumo.total > 0 ? { nota: avaliacoes.resumo.media, total: avaliacoes.resumo.total } : null;
  const descricoes = [...new Set(produto.descricao.filter((texto) => texto !== produto.resumo))];
  const abas = abasDe(produto);
  if (descricoes.length > 0) {
    abas[0].grupos.unshift({ titulo: "Sobre a peça", itens: descricoes.map((texto, indice) => [`Item ${indice + 1}`, texto]) });
  }
  const fotos = fotosDoProduto(produto);
  const peca = (outro: Produto) => ({ slug: outro.slug, nome: outro.nome, preco: outro.preco, foto: fotosDoProduto(outro)[0] });
  const looks: Look[] = [
    { titulo: "Peças que combinam", pecas: complementos.map(peca) },
    { titulo: categoria ? `Mais ${categoria.rotulo.toLowerCase()}` : "Mais peças do ateliê", pecas: semelhantes.slice(0, 4).map(peca) },
    { titulo: "Mais do ateliê", pecas: semelhantes.slice(4, 8).map(peca) },
  ].filter((look) => look.pecas.length >= 2);

  return (
    <article data-pagina-produto className={pagina}>
      <JsonLd dados={schemaProduto(produto, complementos, avaliacoes)} />
      <JsonLd dados={schemaTrilha(produto)} />
      <section aria-label="Produto" className={abertura}>
        <Galeria nome={produto.nome} fotos={fotos} temComplementos={looks.length > 0} compacta />
        <aside aria-label="Detalhes e consulta" className={painel}>
          <PainelCompra
            dados={{
              slug: produto.slug,
              nome: produto.nome,
              preco: produto.preco,
              trilha: produto.trilha,
              paleta: [...new Set(produto.atributos.cor ?? [])],
              variacao: produto.variacao,
              personalizacao: produto.personalizacao,
              prontaEntrega: produto.atributos.entrega?.includes(PRONTA_ENTREGA) ?? false,
              avaliacoes: resumo,
            }}
          />
        </aside>
      </section>
      <PensadoPara uso={usoDe(produto)} />
      <PorQueVaiAmar texto={produto.resumo} />
      <div className={recuo}><GavetaDetalhes nome={produto.nome} sku={produto.sku} abas={abas} /></div>
      <FaleComAtelie nome={produto.nome} />
      <HeroLinha linha={linhaDe(produto)} />
      <Destaques frase="Do seu jeito: qualquer peça pode ser personalizada ou modificada." destaques={destaquesDe(produto)} fotos={fotos} />
      <Looks looks={looks} href={produto.trilha[0]?.href ?? "/"} />
      <Avaliacoes produto={{ slug: produto.slug, nome: produto.nome }} inicial={avaliacoes} />
      <VoceTambem produtos={semelhantes} />
    </article>
  );
}

const pagina = css({ overflowX: "clip", bg: "fundo" });
const abertura = css({
  display: "grid",
  gridTemplateColumns: { base: "minmax(0, 1fr)", desktop: "[minmax(0, 1fr) token(sizes.painelCompra)]" },
  gap: { base: "3", desktop: "5" },
  alignItems: "start",
  maxW: "[1280px]",
  mx: "auto",
  pt: { desktop: "4" },
  px: { desktop: "6" },
});
const painel = css({ minW: "0", px: { base: "4", desktop: "0" }, pb: "3" });
