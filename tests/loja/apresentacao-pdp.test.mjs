import assert from 'node:assert/strict';
import test from 'node:test';
import '../../scripts/lib/registrar-ts.mjs';

const { produtoParaPagina } = await import('../../src/loja/componentes/produto/apresentacaoPdp.ts');
const { fotosDoProduto } = await import('../../src/loja/componentes/produto/dados.ts');

test('a PDP simplifica ficha, opções e descrição sem alterar os dados do cadastro', () => {
  const original = {
    nome: 'Kit berço 9 peças',
    resumo: 'Kit berço com 9 peças em 400 fios egípcios. Rolos com bordado à mão.',
    descricao: ['Rolo em linho e 400 fios egípcios.', 'Fronha em percal 230 fios.'],
    seo: { descricao: 'Peça em 400 fios egípcios e tricô.' },
    atributos: { tecido: ['400 fios egípcios'], cor: ['Cru', 'Rosê'] },
    ficha: [
      { titulo: 'Tecido e enchimento', itens: [['Composição', '400 fios egípcios']] },
      { titulo: 'Cuidados', itens: [['Lavagem', 'Usar ciclo delicado']] },
      { titulo: 'Detalhes', itens: [['Tecido e acabamento', 'Percal 230 fios'], ['Quantidade', '9 peças']] },
    ],
    variacao: { titulo: 'Tecido e acabamento', opcoes: [{ rotulo: 'Percal 230 fios, com babados', disponivel: true }] },
  };

  const vitrine = produtoParaPagina(original);
  assert.equal(vitrine.resumo, 'Kit berço com 9 peças. Rolos com bordado à mão.');
  assert.deepEqual(vitrine.descricao, ['Rolo em linho.', 'Fronha em percal.']);
  assert.equal(vitrine.seo.descricao, 'Peça em tricô.');
  assert.deepEqual(vitrine.ficha, [
    { titulo: 'Cuidados', itens: [['Lavagem', 'Usar ciclo delicado']] },
    { titulo: 'Detalhes', itens: [['Quantidade', '9 peças']] },
  ]);
  assert.equal(vitrine.variacao, undefined);
  assert.deepEqual(vitrine.atributos, { cor: ['Cru', 'Rosê'] });
  assert.equal(original.variacao.titulo, 'Tecido e acabamento');
  assert.equal(original.atributos.tecido[0], '400 fios egípcios');
});

test('galerias compartilham o limite de duas fotos e usam a proporção de cada original', () => {
  const capa = { src: '/capa.webp', alt: 'Kit inteiro', tipo: 'principal', largura: 800, altura: 1000 };
  const detalhe = { src: '/detalhe.webp', alt: 'Bordado', tipo: 'detalhe', largura: 1600, altura: 1000 };
  const outro = { src: '/outro.webp', alt: 'Avesso', tipo: 'detalhe', largura: 1000, altura: 1000 };
  const produto = { slug: 'kit', nome: 'Kit', caminho: '/kit-berco/kits', atributos: {} };
  assert.deepEqual(fotosDoProduto({ ...produto, imagens: [capa] }).map(({ proporcao }) => proporcao), [0.8]);
  assert.deepEqual(fotosDoProduto({ ...produto, imagens: [capa, detalhe, outro] }).map(({ proporcao }) => proporcao), [0.8, 1.6]);
});
