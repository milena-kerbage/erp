import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import { css } from "styled-system/css";
import { Avaliacoes } from "@/loja/componentes/produto/Avaliacoes";
import { abasDe, fotosDoProduto } from "@/loja/componentes/produto/dados";
import { Galeria } from "@/loja/componentes/produto/Galeria";
import { GavetaDetalhes } from "@/loja/componentes/produto/GavetaDetalhes";
import { PainelCompra } from "@/loja/componentes/produto/PainelCompra";
import { VitrineSugestoes } from "@/loja/componentes/produto/Vitrine";
import { JsonLd } from "@/loja/componentes/seo/JsonLd";
import { indiceDaLoja } from "@/lib/loja/catalogo";
import { fotoPrincipal, segundaFoto } from "@/loja/lib/catalogo/fotos";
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
  const produto = buscarProduto((await params).slug);
  if (!produto) return {};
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
  const produto = buscarProduto(slug);
  if (!produto) {
    // Produto repetido que foi unido a outro: o endereço antigo leva ao que ficou.
    const destino = destinoDoUnido(slug);
    if (destino && buscarProduto(destino)) permanentRedirect(`/produto/${destino}`);
    notFound();
  }
  const complementos = buscarVarios(produto.complementos).slice(0, 4);
  const semelhantes = buscarVarios(produto.semelhantes).slice(0, 4);
  const sugestoes = [...new Map([...complementos, ...semelhantes].map((outro) => [outro.slug, outro])).values()].slice(0, 4);
  const avaliacoes = await avaliacoesIniciais(produto.slug);
  const resumo = avaliacoes && avaliacoes.resumo.total > 0 ? { nota: avaliacoes.resumo.media, total: avaliacoes.resumo.total } : null;
  const descricoes = [...new Set([produto.resumo, ...produto.descricao].map((texto) => texto.trim()).filter(Boolean))];
  const descricao = descricoes[0] || `Conheça ${produto.nome} e combine os detalhes com o Ateliê Milena Kerbage.`;
  const abas = abasDe(produto);
  if (descricoes.length > 1) {
    abas[0].grupos.unshift({ titulo: "Sobre a peça", itens: descricoes.slice(1).map((texto, indice) => [`Item ${indice + 1}`, texto]) });
  }
  const fotos = fotosDoProduto(produto);

  return (
    <article data-pagina-produto className={pagina}>
      <JsonLd dados={schemaProduto(produto, complementos, avaliacoes)} />
      <JsonLd dados={schemaTrilha(produto)} />
      <section aria-label="Produto" className={abertura}>
        <Galeria nome={produto.nome} fotos={fotos} compacta />
        <aside aria-label="Detalhes e consulta" className={painel}>
          <PainelCompra
            dados={{
              slug: produto.slug,
              nome: produto.nome,
              descricao,
              preco: produto.preco,
              trilha: produto.trilha,
              paleta: [...new Set(produto.atributos.cor ?? [])],
              variacao: produto.variacao,
              personalizacao: produto.personalizacao,
              avaliacoes: resumo,
            }}
          >
            <GavetaDetalhes nome={produto.nome} sku={produto.sku} abas={abas} larguraTotal />
          </PainelCompra>
        </aside>
      </section>
      <VitrineSugestoes
        id="pecas-relacionadas"
        titulo="Peças que combinam"
        produtos={sugestoes.map((outro) => ({ slug: outro.slug, nome: outro.nome, preco: outro.preco, marca: outro.marca, foto: fotoPrincipal(outro), segunda: segundaFoto(outro) }))}
      />
      <Avaliacoes produto={{ slug: produto.slug, nome: produto.nome }} inicial={avaliacoes} />
    </article>
  );
}

const pagina = css({ overflowX: "clip", bg: "fundo" });
const abertura = css({
  display: "grid",
  gridTemplateColumns: { base: "minmax(0, 1fr)", desktop: "[minmax(0, 1.35fr) minmax(350px, 1fr)]" },
  gap: { base: "5", desktop: "8" },
  alignItems: "start",
  maxW: "[1280px]",
  mx: "auto",
  pt: { desktop: "4" },
  px: { desktop: "6" },
});
const painel = css({ minW: "0", px: { base: "4", desktop: "0" }, pb: "6" });
