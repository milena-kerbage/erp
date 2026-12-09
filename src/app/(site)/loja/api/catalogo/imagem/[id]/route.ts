import { arquivoDaImagem } from "@/lib/loja/gestao/imagens";
import { tratarFotoCatalogo, VERSAO_TRATAMENTO_FOTO } from "@/lib/loja/gestao/tratamentoFoto";
import { erroDaApi } from "@/loja/lib/contas/servidor";

// GET /api/catalogo/imagem/{id}?tamanho=mini|grande&v=<hash>-r1: versão tratada da foto de um produto ATIVO
// da loja. URLs antigas continuam servindo a versão original. Cada versão tem sua própria chave de
// cache longo e imutável, com ETag para a revalidação condicional. Produto em rascunho/arquivado: 404.
export const runtime = "nodejs";

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const query = new URL(request.url).searchParams;
  const tamanho = query.get("tamanho") === "mini" ? "mini" : "grande";
  const formato = query.get("formato") === "avif" ? "avif" : "webp";
  const tratada = query.get("v")?.endsWith(`-r${VERSAO_TRATAMENTO_FOTO}`) ?? false;
  try {
    const foto = await arquivoDaImagem(id, tamanho, true, undefined, tratada ? "webp" : formato);
    const etag = tratada ? `${foto.etag.slice(0, -1)}-r${VERSAO_TRATAMENTO_FOTO}-${formato}"` : foto.etag;
    // O endereço muda quando a foto muda (id próprio + ?v=hash + ?formato): a CDN guarda 1 ano e quase
    // nunca chama esta função de novo. Sem Vary: o formato vem na URL, não no Accept (Vary por navegador
    // só fragmentaria o cache da CDN). stale-if-error: se o banco ou a R2 caírem, a CDN segue servindo.
    const cabecalhos = { ETag: etag, "Cache-Control": "public, max-age=31536000, s-maxage=31536000, immutable, stale-if-error=31536000", "X-Content-Type-Options": "nosniff" };
    if (request.headers.get("if-none-match") === etag) return new Response(null, { status: 304, headers: cabecalhos });
    const conteudo = tratada ? await tratarFotoCatalogo(foto.conteudo, formato) : foto.conteudo;
    return new Response(new Uint8Array(conteudo), {
      headers: { ...cabecalhos, "Content-Type": tratada ? `image/${formato}` : foto.tipo, "Content-Length": String(conteudo.length), "Content-Disposition": "inline" },
    });
  } catch (erro) {
    return erroDaApi(erro);
  }
}
