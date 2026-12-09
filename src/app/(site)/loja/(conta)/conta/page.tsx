import { fotosDoCatalogo, MolduraConta } from "@/loja/componentes/conta/MolduraConta";
import { VisaoGeralConta } from "@/loja/componentes/conta/VisaoGeralConta";
import { catalogoDaSacola } from "@/lib/loja/catalogo";
import { MODULOS } from "@/loja/lib/modulos";
import { metadataPagina } from "@/loja/lib/seo/institucional";

export const metadata = metadataPagina({
  titulo: "Minha conta",
  descricao: "Gerencie seus dados, seus favoritos e seu cupom de primeira compra no Ateliê Milena Kerbage.",
  caminho: "/conta",
  indexar: false,
});

export default async function MinhaConta() {
  return (
    <MolduraConta>
      <VisaoGeralConta catalogo={await catalogoDaSacola()} fotos={MODULOS.pedidosNaLoja ? await fotosDoCatalogo() : {}} />
    </MolduraConta>
  );
}
