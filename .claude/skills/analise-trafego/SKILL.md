---
name: analise-trafego
description: Analisa o tráfego pago de qualquer marca cruzando o export do Gerenciador de Anúncios (Meta, TikTok, Google) com as vendas reais, e mede o desempenho dos vídeos. Use quando o pedido for analisar anúncios, campanhas, vídeos, ROAS, CPA, o que pausar, escalar ou testar, ou quando chegar um CSV de anúncios.
---

# Análise de tráfego pago

O painel de anúncios diz quanto gastou. Quem diz quanto vendeu é a fonte de vendas da marca. Toda
conclusão sai do cruzamento das duas, nunca do painel sozinho.

## Antes de analisar

1. Ler o perfil da marca, `brands/<marca>/brand.md`: os números do negócio e onde ficam as vendas.
   Sem esses números, a análise para no funil e diz isso.
2. Pedir os exports do mesmo período, nível **Campanhas** e nível **Anúncios**. Com o detalhamento
   **Por dia**, o arquivo serve também ao gráfico diário.
3. Buscar as vendas pagas do mesmo período na fonte do perfil. Venda reembolsada não conta.

## As colunas em que não se confia

- **Valor de conversão e ROAS do painel:** dependem do pixel e da atribuição. A receita é a da
  fonte de vendas.
- **Compras do painel:** o pixel pode contar clique em pagar e pagamento não concluído. Servem para
  comparar anúncios entre si. Registrar a diferença entre compras do painel e vendas pagas; acima
  de 15%, o rastreamento é o primeiro problema a relatar.
- Campanhas com janelas de atribuição diferentes não se comparam pela coluna "Resultados".

## As contas, nesta ordem

| Número | Conta |
| --- | --- |
| Receita | soma das vendas pagas, sem o frete |
| Margem antes do anúncio | receita − custo de produção − taxa do pagamento − comissões |
| ROAS real | receita ÷ gasto |
| ROAS de equilíbrio | receita ÷ margem antes do anúncio |
| CPA real | gasto ÷ vendas pagas |
| CPA de equilíbrio | margem antes do anúncio ÷ vendas pagas |
| Resultado do período | margem antes do anúncio − gasto |

Se houver gasto em outro canal no período, o ROAS de um canal sozinho fica superestimado: dizer
isso no relatório.

## O vídeo

| Número | Conta | O que diz |
| --- | --- | --- |
| Taxa de gancho | visualizações de 3 s ÷ impressões | se os três primeiros segundos param o scroll |
| Retenção | ThruPlays (ou 15 s) ÷ visualizações de 3 s | se o corpo segura quem parou |
| CTR do link | cliques no link ÷ impressões | se a chamada convence |

Gancho fraco com retenção boa: trocar só a abertura. Gancho bom com retenção fraca: o corpo não
cumpre o que o gancho prometeu. As duas boas e CTR fraco: a chamada ou a oferta. Comparar sempre
dentro da mesma conta e do mesmo posicionamento, nunca com número de fora.

## O funil

Cliques no link → visualizações da página → adições ao carrinho → finalizações iniciadas → vendas
pagas. Calcular a passagem de cada etapa e apontar a pior.

## Regras de decisão

Amostra pequena engana. Nenhum veredito sobre anúncio com menos de 1× o CPA de equilíbrio gasto.

| Situação | Decisão |
| --- | --- |
| Gastou 2× o CPA de equilíbrio sem nenhuma compra | pausar |
| Gastou 1× sem adição ao carrinho e com CTR muito abaixo da conta | pausar |
| CPA abaixo do equilíbrio com 5 compras ou mais | escalar: +20% de orçamento a cada 3 dias na mesma campanha, nunca duplicando em campanha nova |
| CPA entre 1× e 1,5× o equilíbrio | manter e trocar o criativo, não o público |
| CPM acima de 2× a média da conta | público pequeno demais ou criativo rejeitado: abrir o público antes de mexer no lance |
| Mais campanhas de venda do que o orçamento comporta | consolidar: uma de escala e uma de teste |

Teste de criativo: orçamento diário de 1× a 2× o CPA de equilíbrio, de 3 a 5 anúncios, um ângulo
por anúncio segundo a rodada da `criativos-anuncio` ou a `-estatico.md` da `criativo-estatico`. O
vencedor sobe para a campanha de escala pelo ID da publicação, para levar a prova social junto.

Na rodada `-estatico.md`, cada peça lida ganha na própria linha a métrica, o valor, a data da coleta
e o veredito (`pausar`, `manter` ou `escalar`). Métrica que o export não traz é `indisponível`.

## O relatório

Nesta ordem, com número em tudo e sem adjetivo:

1. **O período em uma linha:** gasto, vendas pagas, receita, ROAS real contra o de equilíbrio,
   resultado em reais.
2. **Rastreamento:** compras do painel contra vendas pagas, e o que está quebrado.
3. **O funil**, com a pior etapa marcada.
4. **Os vídeos:** gancho, retenção e CTR de cada um, com o diagnóstico.
5. **Por campanha e por anúncio:** pausar, manter, escalar, com a regra que levou à decisão.
6. **Os próximos testes**, no máximo cinco, cada um com hipótese, orçamento e o número que decide.
