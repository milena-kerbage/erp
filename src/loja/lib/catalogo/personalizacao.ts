export const AVISO_PRAZO = "As datas podem variar conforme a data prevista do parto e a agenda do ateliê. Confirme a previsão pelo WhatsApp.";

export const AVISO_PERSONALIZACAO = "Atenção à personalização. A paleta da foto é a do conjunto. Você pode escolher outras cores e combinar tecidos, bordados e medidas com o ateliê.";

export function rotuloPara(valor: string): string | undefined {
  if (valor === "menina") return "Para ela";
  if (valor === "menino") return "Para ele";
}
