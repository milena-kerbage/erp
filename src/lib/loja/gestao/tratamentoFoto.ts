import sharp from 'sharp';

export const VERSAO_TRATAMENTO_FOTO = '1';

const limitar = (valor: number, minimo: number, maximo: number) => Math.min(maximo, Math.max(minimo, valor));
const luminancia = (r: number, g: number, b: number) => r * 0.2126 + g * 0.7152 + b * 0.0722;

/** Ajusta a luz em função da exposição da foto e preserva trama, bordados e altas luzes. */
export async function tratarFotoCatalogo(conteudo: Buffer, formato: 'webp' | 'avif' = 'webp') {
  const { data, info } = await sharp(conteudo).rotate().toColourspace('srgb').raw().toBuffer({ resolveWithObject: true });
  const { width, height, channels } = info;
  const passo = channels * Math.max(1, Math.floor(width * height / 4096));
  let acumulada = 0;
  let total = 0;
  for (let i = 0; i < data.length; i += passo) {
    if (channels === 4 && data[i + 3] < 128) continue;
    acumulada += luminancia(data[i], data[i + 1], data[i + 2]);
    total++;
  }
  const media = total ? acumulada / total : 155;
  const luz = limitar((198 - media) * 0.00055, 0.012, 0.072);
  const alcance = Math.max(1, Math.round(Math.min(width, height) * 0.009));
  const suavizada = await sharp(data, { raw: { width, height, channels } })
    .removeAlpha().blur(Math.max(0.8, alcance / 2)).raw().toBuffer();
  for (let i = 0; i < data.length; i += channels) {
    const r = data[i], g = data[i + 1], b = data[i + 2];
    const valor = luminancia(r, g, b);
    const tom = valor / 255;
    const meioTom = 4 * tom * (1 - tom);
    const cor = 0.034 * meioTom;
    // Tonalidade e branco do tecido são conservados ao limitar a correção ao espaço disponível.
    const minimo = Math.min(r, g, b), maximo = Math.max(r, g, b);
    const j = i / channels * 3;
    const entorno = luminancia(suavizada[j], suavizada[j + 1], suavizada[j + 2]);
    const diferenca = entorno - valor;
    // Suaviza sombras rasas em tecido claro, mantendo contornos marcados e detalhes coloridos.
    const sombra = limitar(diferenca, 0, 12) * 0.24 * limitar((22 - diferenca) / 10, 0, 1)
      * limitar((valor - 115) / 55, 0, 1) * limitar((42 - maximo + minimo) / 28, 0, 1);
    const variacao = 255 * meioTom * (luz + 0.036 * (tom - 0.5)) + sombra;
    const ganho = 1 + Math.max(0, Math.min(cor, (255 - maximo) / 255, minimo / 255));
    const base = limitar(variacao, -minimo * 0.4, (255 - maximo) * 0.4);
    data[i] = Math.round(limitar(valor + (r - valor) * ganho + base, 0, 255));
    data[i + 1] = Math.round(limitar(valor + (g - valor) * ganho + base, 0, 255));
    data[i + 2] = Math.round(limitar(valor + (b - valor) * ganho + base, 0, 255));
  }

  const imagem = sharp(data, { raw: { width, height, channels } });
  return formato === 'avif' ? imagem.avif({ quality: 67, effort: 2 }).toBuffer() : imagem.webp({ quality: 88, effort: 3 }).toBuffer();
}
