export type FormatoFoto = 'original' | '1:1' | '4:5' | '3:2' | '16:9';

export const FORMATOS_FOTO: Record<FormatoFoto, number | null> = {
  original: null,
  '1:1': 1,
  '4:5': 4 / 5,
  '3:2': 3 / 2,
  '16:9': 16 / 9,
};

export const AJUSTES_INICIAIS = {
  formato: 'original' as FormatoFoto,
  giro: 0,
  zoom: 100,
  horizontal: 0,
  vertical: 0,
  brilho: 0,
  contraste: 0,
  saturacao: 0,
  temperatura: 0,
};

export type AjustesFoto = typeof AJUSTES_INICIAIS;
export const temEdicao = (ajustes: AjustesFoto) =>
  (Object.keys(AJUSTES_INICIAIS) as Array<keyof AjustesFoto>).some(chave => ajustes[chave] !== AJUSTES_INICIAIS[chave]);

/** O deslocamento de -100 a 100 percorre a área útil sem deixar o recorte sair da foto. */
export function enquadrarFoto(largura: number, altura: number, ajustes: AjustesFoto) {
  const gira = ajustes.giro % 180 !== 0;
  const larguraGirada = gira ? altura : largura;
  const alturaGirada = gira ? largura : altura;
  const proporcao = FORMATOS_FOTO[ajustes.formato] ?? larguraGirada / alturaGirada;
  const escala = ajustes.zoom / 100;
  const corteLargura = Math.min(larguraGirada, alturaGirada * proporcao) / escala;
  const corteAltura = Math.min(alturaGirada, larguraGirada / proporcao) / escala;
  return {
    largura: corteLargura,
    altura: corteAltura,
    x: (larguraGirada - corteLargura) * (ajustes.horizontal + 100) / 200,
    y: (alturaGirada - corteAltura) * (ajustes.vertical + 100) / 200,
  };
}

/** O canvas da prévia e o arquivo final passam pelas mesmas correções, inclusive no Safari. */
export function renderizarFoto(canvas: HTMLCanvasElement, imagem: HTMLImageElement, ajustes: AjustesFoto, limite: number) {
  const { naturalWidth: largura, naturalHeight: altura } = imagem;
  const corte = enquadrarFoto(largura, altura, ajustes);
  const escala = Math.min(1, limite / Math.max(corte.largura, corte.altura));
  canvas.width = Math.max(1, Math.round(corte.largura * escala));
  canvas.height = Math.max(1, Math.round(corte.altura * escala));
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) throw new Error('Não foi possível preparar a foto neste navegador.');

  const gira = ajustes.giro % 180 !== 0;
  ctx.imageSmoothingQuality = 'high';
  ctx.scale(canvas.width / corte.largura, canvas.height / corte.altura);
  ctx.translate((gira ? altura : largura) / 2 - corte.x, (gira ? largura : altura) / 2 - corte.y);
  ctx.rotate(ajustes.giro * Math.PI / 180);
  ctx.drawImage(imagem, -largura / 2, -altura / 2);

  const { brilho, contraste, saturacao, temperatura } = ajustes;
  if (!(brilho || contraste || saturacao || temperatura)) return;

  const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const ganho = 1 + brilho / 100;
  const contrasteLinear = 1 + contraste / 100;
  const intensidade = 1 + saturacao / 100;
  const calor = temperatura / 100;
  for (let i = 0; i < pixels.data.length; i += 4) {
    const r = pixels.data[i];
    const g = pixels.data[i + 1];
    const b = pixels.data[i + 2];
    const luminancia = 0.2126 * r + 0.7152 * g + 0.0722 * b;
    const corrigir = (valor: number, tom: number) => ((luminancia + (valor - luminancia) * intensidade) * ganho - 128) * contrasteLinear + 128 + tom * calor;
    pixels.data[i] = corrigir(r, 36);
    pixels.data[i + 1] = corrigir(g, 5);
    pixels.data[i + 2] = corrigir(b, -36);
  }
  ctx.putImageData(pixels, 0, 0);
}

export async function exportarFoto(imagem: HTMLImageElement, arquivo: File, ajustes: AjustesFoto, limiteBytes: number) {
  const canvas = document.createElement('canvas');
  const codificar = (tipo: string, qualidade: number) =>
    new Promise<Blob | null>(resolve => canvas.toBlob(resolve, tipo, qualidade));
  for (const dimensao of [1600, 1280, 1024]) {
    renderizarFoto(canvas, imagem, ajustes, dimensao);
    for (const qualidade of [0.95, 0.89, 0.82]) {
      const webp = await codificar('image/webp', qualidade);
      const blob = webp?.type === 'image/webp' ? webp
        : arquivo.type === 'image/png' ? webp : await codificar('image/jpeg', qualidade);
      if (!blob || blob.size > limiteBytes) continue;
      const extensao = blob.type === 'image/webp' ? 'webp' : blob.type === 'image/png' ? 'png' : 'jpg';
      const nome = arquivo.name.replace(/\.[^.]+$/, '') || 'foto';
      return new File([blob], `${nome}.${extensao}`, { type: blob.type, lastModified: arquivo.lastModified });
    }
  }
  throw new Error('A foto editada ficou acima de 3 MB. Ajuste o recorte e tente novamente.');
}
