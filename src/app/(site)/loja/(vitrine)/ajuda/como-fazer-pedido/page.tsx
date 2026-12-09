import Link from "next/link";
import { prosa } from "@/loja/componentes/institucional/estilos";
import { BlocoContato, PaginaInstitucional } from "@/loja/componentes/institucional/PaginaInstitucional";
import { LateralAjuda, metadataTema, PerguntasDoTema, trilhaTema } from "@/loja/componentes/institucional/secoes";
import { AVISO_PRAZO } from "@/loja/lib/catalogo/personalizacao";

const SLUG = "como-fazer-pedido";
export const metadata = metadataTema(SLUG);

export default function ComoFazerPedido() {
  return (
    <PaginaInstitucional
      trilha={trilhaTema(SLUG)}
      titulo="Como fazer seu pedido"
      abertura="Conheça as peças no catálogo e combine seu pedido com a equipe pelo WhatsApp."
      lateral={<LateralAjuda atual={`/ajuda/${SLUG}`} />}
    >
      <div className={prosa}>
        <h2 id="passo-a-passo">Passo a passo</h2>
        <ol>
          <li>Abra a peça de que você gostou e toque em <strong>Consultar pelo WhatsApp</strong>.</li>
          <li>Conte à equipe o que você imaginou para a peça. Se quiser, informe suas preferências de cor, tamanho, bordado e a data prevista do parto.</li>
          <li>A equipe confirma as opções, o preço, o frete, a previsão e a forma de pagamento antes de fechar o pedido.</li>
        </ol>
        <p>{AVISO_PRAZO}</p>
        <h2 id="pagamento">Pagamento</h2>
        <p>A equipe explica as condições de pagamento e informa o meio seguro pelo WhatsApp.</p>
        <h2 id="depois-de-enviar">Acompanhe pelo WhatsApp</h2>
        <p>Na mesma conversa, você pode acompanhar a produção e combinar a entrega ou a retirada.</p>
        <p>Para ideias de enxoval e decoração, veja a página <Link href="/inspiracao-de-quartos">Inspiração de quartos</Link>.</p>
      </div>
      <PerguntasDoTema slug={SLUG} />
      <BlocoContato />
    </PaginaInstitucional>
  );
}
