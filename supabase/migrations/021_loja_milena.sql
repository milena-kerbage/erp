BEGIN;
SET LOCAL search_path TO erp_core;
SELECT pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('loja-gestao', 0));

INSERT INTO loja_categorias (id, pai_id, slug, caminho, nome, descricao, ordem, criado, atualizado)
SELECT 'categoria-kit-berco-maternidade', id, 'kit-berco-maternidade', 'kit-maternidade/kit-berco-maternidade',
       'Kit berço maternidade', 'Conjuntos para o bercinho da maternidade e o moisés.', 1,
       (EXTRACT(EPOCH FROM NOW()) * 1000)::bigint, (EXTRACT(EPOCH FROM NOW()) * 1000)::bigint
FROM loja_categorias WHERE caminho = 'kit-maternidade'
ON CONFLICT (caminho) DO NOTHING;

UPDATE loja_produtos AS p
SET categoria_id = destino.id, revisao = p.revisao + 1, atualizado = (EXTRACT(EPOCH FROM NOW()) * 1000)::bigint
FROM loja_categorias AS destino, loja_categorias AS origem
WHERE destino.caminho = 'kit-maternidade/kit-berco-maternidade'
  AND origem.id = p.categoria_id
  AND p.categoria_id <> destino.id
  AND p.status <> 'arquivado'
  AND origem.caminho IN ('itens-complementares', 'kit-maternidade', 'kit-berco', 'kit-berco/kits')
  AND (p.slug = 'kit-berco-maternidade' OR p.slug LIKE 'kit-berco-maternidade-%'
       OR (p.slug LIKE 'kit-moises-%' AND origem.caminho = 'kit-maternidade'));

-- Corrige o vínculo se um acessório com outro cadastro já tiver sido incluído na loja.
UPDATE loja_produtos AS p
SET categoria_id = destino.id, revisao = p.revisao + 1, atualizado = (EXTRACT(EPOCH FROM NOW()) * 1000)::bigint
FROM loja_categorias AS destino
WHERE destino.caminho = 'itens-complementares'
  AND p.categoria_id <> destino.id
  AND p.status <> 'arquivado'
  AND (p.slug = 'porta-fraldas' OR p.slug LIKE 'porta-fraldas-%'
       OR p.slug LIKE 'capa-%garrafa%');

-- A peça foi solicitada pelo Ateliê. Fica em rascunho até ser identificada a foto correspondente.
INSERT INTO loja_produtos (id, slug, sku, nome, resumo, descricao_json, preco_centavos, unidade,
                           status, categoria_id, ordem, criado, atualizado)
SELECT 'produto-capa-decorativa-garrafa', 'capa-decorativa-de-garrafa', 'MK-CAPA-GARRAFA',
       'Capa decorativa de garrafa', 'Capa decorativa de garrafa para compor o enxoval.',
       json_build_array('Capa decorativa de garrafa para compor o enxoval.')::text, 0, 'peça', 'rascunho',
       categoria.id, LEAST(1000000, COALESCE((SELECT MAX(ordem) FROM loja_produtos), -10) + 10),
       (EXTRACT(EPOCH FROM NOW()) * 1000)::bigint, (EXTRACT(EPOCH FROM NOW()) * 1000)::bigint
FROM loja_categorias AS categoria
WHERE categoria.caminho = 'itens-complementares'
  AND NOT EXISTS (SELECT 1 FROM loja_produtos WHERE slug LIKE 'capa-%garrafa%')
ON CONFLICT DO NOTHING;

-- Preenche descrição vazia com o resumo que a equipe já registrou.
UPDATE loja_produtos AS p
SET descricao_json = json_build_array(TRIM(resumo))::text, revisao = p.revisao + 1,
    atualizado = (EXTRACT(EPOCH FROM NOW()) * 1000)::bigint
WHERE TRIM(resumo) <> '' AND NOT EXISTS (
  SELECT 1 FROM json_array_elements_text(p.descricao_json::json) AS texto WHERE TRIM(texto) <> ''
);

COMMIT;
