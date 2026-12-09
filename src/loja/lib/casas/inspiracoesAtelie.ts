type InspiracaoAtelie = {
  id: string;
  nome: string;
  estilo: string;
  foto: { src: string; alt: string };
  tema: 'menina' | 'menino' | 'neutro';
  paleta?: { hex: string; nome: string }[];
};

export const INSPIRACOES_ATELIE: InspiracaoAtelie[] = [
  {
    id: 'fazendinha', nome: 'Fazendinha', estilo: 'Rosê e verde com painel ilustrado', tema: 'menina',
    foto: { src: '/vitrine/inspiracoes/fazendinha.webp', alt: 'Berço em rosê e verde com painel ilustrado de fazenda' },
    paleta: [{ hex: '#d8aba3', nome: 'Rosê' }, { hex: '#9aa98e', nome: 'Sálvia' }, { hex: '#f4ebdf', nome: 'Creme' }],
  },
  {
    id: 'cerejas-e-xadrez', nome: 'Cerejas e xadrez', estilo: 'Laços vermelhos, madeira e luz quente', tema: 'menina',
    foto: { src: '/vitrine/inspiracoes/cerejas-e-xadrez.webp', alt: 'Quarto com berço de madeira, bordados de cereja e parede em xadrez vermelho' },
    paleta: [{ hex: '#a14e43', nome: 'Vermelho' }, { hex: '#f0dcc0', nome: 'Creme' }, { hex: '#ad875c', nome: 'Madeira' }],
  },
  {
    id: 'casinha-floral', nome: 'Casinha floral', estilo: 'Almofadas coloridas e estampa de jardim', tema: 'menina',
    foto: { src: '/vitrine/inspiracoes/casinha-floral.webp', alt: 'Cama casinha de madeira com almofadas florais e amarelas' },
    paleta: [{ hex: '#dfb04a', nome: 'Amarelo' }, { hex: '#d9a89b', nome: 'Rosê' }, { hex: '#9ba893', nome: 'Verde' }],
  },
  {
    id: 'azul-e-terra', nome: 'Azul e terra', estilo: 'Almofadas em azul, sálvia e terracota', tema: 'menino',
    foto: { src: '/vitrine/inspiracoes/azul-e-terra.webp', alt: 'Cama clara com almofadas em azul, verde e laranja sob nichos brancos' },
    paleta: [{ hex: '#294966', nome: 'Azul' }, { hex: '#a3a98f', nome: 'Sálvia' }, { hex: '#c86e3c', nome: 'Terracota' }],
  },
  {
    id: 'jardim-de-algodao', nome: 'Jardim de algodão', estilo: 'Branco com babados e pequenos detalhes florais', tema: 'neutro',
    foto: { src: '/vitrine/inspiracoes/jardim-de-algodao.webp', alt: 'Quarto com enxoval branco de babados, berço de madeira e parede floral' },
    paleta: [{ hex: '#f2ece3', nome: 'Algodão' }, { hex: '#839878', nome: 'Verde' }, { hex: '#cf9e65', nome: 'Caramelo' }],
  },
];
