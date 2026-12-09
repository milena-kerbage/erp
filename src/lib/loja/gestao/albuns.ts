import { readFileSync } from 'node:fs';
import { isAbsolute, relative, resolve, sep } from 'node:path';
import type { Actor } from '../../erp/access.ts';
import { criarCategoria } from './categorias.ts';
import { gestaoDb, texto } from './esquema.ts';
import { enviarImagem, LIMITES_IMAGEM, processarImagemProduto } from './imagens.ts';
import { atualizarProduto, criarProduto, obterProduto } from './produtos.ts';

// Produtos tirados dos álbuns de fotos do ateliê (Google Fotos), catalogados foto a foto. Entram ATIVOS e
// SEM PREÇO (R$ 0,00 = "Sob consulta" na loja): o valor é combinado pelo WhatsApp até a equipe cadastrar.
// Produtos existentes só recebem fotos com autorização explícita no manifesto. Rascunhos criados pelo
// importador podem retomar um envio interrompido e só ficam ativos com o lote completo.

const ATOR: Actor = { id: 'albuns-google-fotos', name: 'Importação dos álbuns', email: 'sistema@local', permission: 'admin' as Actor['permission'] };

export type ProdutoDoAlbum = {
  slug: string; sku: string; nome: string; categoria: string; extras?: string[]; resumo: string;
  descricao?: string[]; unidade?: string; personalizacao?: string;
  atributos: Record<string, string[]>; relevancia: number; fotos: Array<{ arquivo: string; alt: string }>;
  anexarAExistente?: boolean; publicarRascunho?: boolean;
};

/** Categorias que os álbuns podem pedir além das já criadas pelas segmentações. */
const CATEGORIAS_EXTRAS: Record<string, { nome: string; descricao: string; ordem: number }> = {
  'kit-cama-adulto': { nome: 'Kit cama adulto', descricao: 'Almofadões, almofadas, rolos e edredom para a cama de casal, no mesmo tema. Qualquer item pode ser personalizado.', ordem: 2 },
};

export type ResumoAlbuns = { criados: number; existentes: number; retomados: number; fotos: number; categoriasCriadas: number };

function enderecoFoto(pastaFotos: string, arquivo: string) {
  const raiz = resolve(pastaFotos);
  const endereco = resolve(raiz, arquivo);
  const caminhoRelativo = relative(raiz, endereco);
  if (!caminhoRelativo || isAbsolute(arquivo) || caminhoRelativo === '..' || caminhoRelativo.startsWith(`..${sep}`)) throw new Error('Use um caminho de foto relativo à pasta informada.');
  return endereco;
}

export async function aplicarProdutosDosAlbuns(produtos: ProdutoDoAlbum[], pastaFotos: string): Promise<ResumoAlbuns> {
  // Valida a lista de arquivos antes de gravar.
  if (!Array.isArray(produtos) || !produtos.length) throw new Error('Informe uma lista de produtos com fotos.');
  const slugs = new Set<string>(), skus = new Set<string>();
  for (const produto of produtos) {
    const sku = produto.sku.toUpperCase();
    if (slugs.has(produto.slug) || skus.has(sku)) throw new Error(`Slug ou SKU repetido na lista: ${produto.slug}`);
    slugs.add(produto.slug);
    skus.add(sku);
    if (!produto.fotos.length || produto.fotos.length > LIMITES_IMAGEM.porProduto) throw new Error(`${produto.slug}: informe de uma a ${LIMITES_IMAGEM.porProduto} fotos.`);
    for (const foto of produto.fotos) {
      const bytes = readFileSync(enderecoFoto(pastaFotos, foto.arquivo)).length;
      if (!bytes || bytes > LIMITES_IMAGEM.bytes) throw new Error(`${foto.arquivo}: envie uma foto de até 3 MB.`);
    }
  }
  const database = gestaoDb();
  const resumo: ResumoAlbuns = { criados: 0, existentes: 0, retomados: 0, fotos: 0, categoriasCriadas: 0 };
  const mapa = async () => new Map((await database.prepare('SELECT id, caminho FROM loja_categorias').all()).map((linha) => [texto(linha.caminho), texto(linha.id)]));
  let categorias = await mapa();
  for (const caminho of new Set(produtos.flatMap((produto) => [produto.categoria, ...(produto.extras ?? [])]))) {
    if (categorias.has(caminho)) continue;
    const extra = CATEGORIAS_EXTRAS[caminho];
    if (!extra) throw new Error(`Categoria ${caminho} não existe.`);
    await criarCategoria({ paiId: null, slug: caminho, nome: extra.nome, descricao: extra.descricao, ordem: extra.ordem, ativa: true }, ATOR);
    resumo.categoriasCriadas++;
  }
  categorias = await mapa();
  const id = (caminho: string) => categorias.get(caminho) as string;

  for (const produto of produtos) {
    const existia = await database.prepare('SELECT id, slug, sku, status FROM loja_produtos WHERE slug = ? OR sku = ?').get(produto.slug, produto.sku.toUpperCase());
    const corresponde = existia?.slug === produto.slug && existia?.sku === produto.sku.toUpperCase();
    if (existia && !corresponde && produto.anexarAExistente) throw new Error(`${produto.slug}: o slug e o SKU precisam identificar o mesmo produto cadastrado.`);
    const retomada = Boolean(corresponde && existia?.status === 'rascunho' && await database.prepare(
      "SELECT 1 FROM erp_audit WHERE actor = ? AND action = 'created' AND resource = 'loja_produtos' AND record_id = ?"
    ).get(ATOR.id, texto(existia.id)));
    if (existia && (existia.status === 'arquivado' || (!retomada && !produto.anexarAExistente))) {
      resumo.existentes++;
      continue;
    }
    const { produto: cadastro } = existia ? await obterProduto(texto(existia.id)) : await criarProduto({
      slug: produto.slug, sku: produto.sku, nome: produto.nome, resumo: produto.resumo,
      descricao: produto.descricao?.length ? produto.descricao : [produto.resumo],
      precoCentavos: 0, unidade: produto.unidade ?? (/^kit\b/i.test(produto.nome) ? 'kit' : 'peça'), personalizacao: produto.personalizacao ?? '',
      atributos: produto.atributos, disponibilidade: 'sob_encomenda', status: 'rascunho', relevancia: produto.relevancia,
      categoriaId: id(produto.categoria), categoriasExtras: (produto.extras ?? []).map(id),
      seoTitulo: `${produto.nome} | Milena Kerbage`.slice(0, 70), seoDescricao: produto.resumo.slice(0, 170),
    }, ATOR);
    const hashes = new Set((await database.prepare('SELECT hash FROM loja_produto_imagens WHERE produto_id = ?').all(cadastro.id)).map(foto => texto(foto.hash)));
    const fotos = [];
    for (const foto of produto.fotos) {
      const conteudo = readFileSync(enderecoFoto(pastaFotos, foto.arquivo));
      const { hash } = await processarImagemProduto(conteudo);
      if (hashes.has(hash)) continue;
      hashes.add(hash);
      fotos.push({ ...foto, conteudo });
    }
    if (cadastro.imagens.length + fotos.length > LIMITES_IMAGEM.porProduto) throw new Error(`${produto.slug}: as fotos novas passam do limite de ${LIMITES_IMAGEM.porProduto}.`);
    let revisao = cadastro.revisao;
    for (const foto of fotos) {
      revisao = (await enviarImagem(cadastro.id, { conteudo: foto.conteudo, revisao, alt: foto.alt }, ATOR)).revisao;
      resumo.fotos++;
    }
    if (cadastro.status === 'rascunho' && (!existia || retomada || produto.publicarRascunho)) {
      await atualizarProduto(cadastro.id, { revisao, status: 'ativo' }, ATOR);
    }
    if (retomada) resumo.retomados++;
    else if (existia) resumo.existentes++;
    else resumo.criados++;
  }
  return resumo;
}
