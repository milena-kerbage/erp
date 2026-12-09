import { css } from "styled-system/css";
import { Drop, Heart, Sparkle, TShirt, WarningCircle, WashingMachine, Yarn } from "@/loja/componentes/icones";
import { prosa } from "@/loja/componentes/institucional/estilos";
import { BlocoContato, PaginaInstitucional } from "@/loja/componentes/institucional/PaginaInstitucional";
import { LateralAjuda, metadataTema, PerguntasDoTema, trilhaTema } from "@/loja/componentes/institucional/secoes";

const SLUG = "tecidos-e-cuidados";
export const metadata = metadataTema(SLUG);

const topicos = [
  { id: "algodao", titulo: "Tecido 100% algodão", icone: Yarn, texto: "Estas orientações são para as peças em tecido 100% algodão. Confira a etiqueta da sua peça antes de lavar, secar ou passar." },
  { id: "lavagem", titulo: "Lavagem delicada", icone: WashingMachine, texto: "Lave à mão ou coloque na máquina em ciclo delicado. Lave o enxoval antes do primeiro uso." },
  { id: "sabao", titulo: "Sabão neutro", icone: Drop, texto: "Use sabão neutro, de preferência de coco." },
  { id: "amaciante", titulo: "Sem amaciante", icone: WarningCircle, texto: "Evite usar amaciante nas peças." },
  { id: "manchas", titulo: "Para tirar manchas", icone: Sparkle, texto: "Para algodão, misture uma colher de bicarbonato de sódio com duas colheres de vinagre de álcool. Teste em um ponto discreto, depois enxágue em água corrente ou lave normalmente." },
  { id: "passadoria", titulo: "Na hora de passar", icone: TShirt, texto: "Siga a temperatura indicada na etiqueta e borrife água se precisar umedecer a peça. Passe os bordados pelo avesso, em temperatura baixa. Mantenha álcool longe do ferro e de fontes de calor." },
];

export default function TecidosECuidados() {
  return (
    <PaginaInstitucional
      trilha={trilhaTema(SLUG)}
      titulo="Tecidos e cuidados"
      abertura="Cuidados do ateliê para manter as peças de algodão bonitas, macias e bem cuidadas no dia a dia."
      lateral={<LateralAjuda atual={`/ajuda/${SLUG}`} />}
    >
      <ul className={grade}>
        {topicos.map(({ id, titulo, icone: Icone, texto }) => (
          <li key={id} id={id} className={cartao}>
            <span className={medalhao}><Icone size={26} weight="duotone" aria-hidden /></span>
            <h2 className={rotulo}>{titulo}</h2>
            <p className={apoio}>{texto}</p>
          </li>
        ))}
      </ul>
      <p className={fecho}><Heart size={20} weight="duotone" aria-hidden /> Cuide com carinho e aproveite cada detalhe feito à mão, especialmente para você.</p>
      <div className={prosa}>
        <h2 id="sono-seguro">Sono seguro</h2>
        <p>Mantenha o berço livre de protetores, travesseiros e objetos soltos enquanto o bebê dorme.</p>
      </div>
      <PerguntasDoTema slug={SLUG} />
      <BlocoContato />
    </PaginaInstitucional>
  );
}

const grade = css({ display: "grid", gridTemplateColumns: { base: "minmax(0, 1fr)", md: "repeat(2, minmax(0, 1fr))" }, gap: "4", mt: "6" });
const cartao = css({ p: { base: "4", md: "6" }, borderWidth: "1px", borderColor: "borda", borderRadius: "cartao", bg: "superficie" });
const medalhao = css({ display: "inline-grid", placeItems: "center", w: "12", h: "12", borderRadius: "full", bg: "fundoSutil", color: "marcaTexto" });
const rotulo = css({ mt: "3", fontSize: "lg", fontWeight: "semibold", color: "escuro" });
const apoio = css({ mt: "2", fontSize: "sm", lineHeight: "relaxed", color: "texto" });
const fecho = css({ display: "flex", alignItems: "center", gap: "2", mt: "6", p: "4", borderRadius: "cartao", bg: "fundoSutil", color: "marcaTexto", "& svg": { flexShrink: "0" } });
