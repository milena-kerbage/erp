import type { Produto } from "../../lib/catalogo/exemplos.ts";

const CONTAGEM_DE_FIOS = /\b\d+\s*fios?(?:\s+egípcios?)?\b/giu;
const FICHA_TECNICA_DE_TECIDO = /^(?:tecido(?: e (?:enchimento|acabamento))?|composição|gramatura|enchimento|contagem de fios|quantidade de fios)$/iu;

function textoSemContagem(texto: string) {
  return texto
    .replace(/\(\s*percal\s+\d+\s*fios?\s+ou\s+\d+\s*fios?(?:\s+egípcios?)?\s*\)/giu, "")
    .replace(/(?:,)?\s+em\s+percal\s+\d+\s*fios?\s+ou\s+\d+\s*fios?(?:\s+egípcios?)?(?=\s*[.,;)]|\s*$)/giu, "")
    .replace(/\s+(?:em|de)\s+\d+\s*fios?(?:\s+egípcios?)?\s+e\s+/giu, " em ")
    .replace(/\s+e\s+\d+\s*fios?(?:\s+egípcios?)?\b/giu, "")
    .replace(/\s+(?:em|de)\s+\d+\s*fios?(?:\s+egípcios?)?\b/giu, "")
    .replace(CONTAGEM_DE_FIOS, "")
    .replace(/\s+([,.;:)])/g, "$1")
    .replace(/\s{2,}/g, " ")
    .trim();
}

/** Mantém a ficha completa no ERP e mostra na loja a descrição e os dados que ajudam na escolha. */
export function produtoParaPagina(produto: Produto): Produto {
  const { tecido: _tecido, ...atributos } = produto.atributos;
  const limpar = (texto: string | undefined) => texto && textoSemContagem(texto);
  const descricao = produto.descricao.map(textoSemContagem).filter(Boolean);
  const resumo = textoSemContagem(produto.resumo) || descricao[0] || `Conheça ${textoSemContagem(produto.nome)} e combine os detalhes com o Ateliê Milena Kerbage.`;
  const ficha = produto.ficha.filter((grupo) => !FICHA_TECNICA_DE_TECIDO.test(grupo.titulo.trim())).flatMap((grupo) => {
    const itens = grupo.itens
      .filter(([rotulo]) => !FICHA_TECNICA_DE_TECIDO.test(rotulo.trim()))
      .map(([rotulo, valor]): [string, string] => [textoSemContagem(rotulo), textoSemContagem(valor)])
      .filter(([, valor]) => Boolean(valor));
    return itens.length ? [{ ...grupo, itens }] : [];
  });
  const variacao = produto.variacao;
  const mostrarVariacao = variacao && !/^(?:cor(?:es)?|tecido)\b/iu.test(variacao.titulo.trim());
  return {
    ...produto,
    nome: textoSemContagem(produto.nome),
    resumo,
    descricao,
    atributos,
    ficha,
    pecas: produto.pecas?.map(textoSemContagem).filter(Boolean),
    personalizacao: limpar(produto.personalizacao),
    variacao: mostrarVariacao ? variacao : undefined,
    seo: { titulo: limpar(produto.seo?.titulo), descricao: limpar(produto.seo?.descricao) },
  };
}
