---
name: copy-anuncios
description: Escreve a copy de anúncio pago e o roteiro de vídeo de anúncio de qualquer marca (Meta, Google, TikTok, YouTube, reels patrocinado), na voz e nos fatos do perfil da marca. Use quando o destino for anúncio pago e o pedido for roteiro, gancho, título, texto principal, descrição, RSA, legenda ou o texto do anúncio estático. O prompt de imagem fica com a criativo-estatico; roteiro de Reels orgânico, com a reels-organico.
---

# Copy de anúncio e roteiro

Método: `criativos-anuncio` (o ângulo, o formato e as variações), `copywriting`, `ad-creative` e
`copy-editing` (globais). Voz, fatos e limites: `brands/<marca>/brand.md`.

## Antes de escrever

1. Ler o perfil da marca inteiro: produtos, voz, "Nunca", visual.
2. Ler a linha da rodada em `brands/<marca>/rounds/`, a de vídeo ou a `-estatico.md`: o ângulo, a
   origem e o nível de consciência.
3. Toda data, preço, prazo e número sai da fonte que o perfil aponta, nunca da memória.

## A matriz de ângulos

Um criativo por célula, nunca dez variações de uma célula. Monte a matriz com os perfis do dossiê:

| Segmento | Motivação (na língua do público) | Gancho |
| --- | --- | --- |
| <perfil do dossiê> | <a dor ou o desejo, nas palavras dele> | <a frase, a cena ou a pergunta> |

Segmentos que quase todo produto tem: quem usa todo dia, quem está começando, quem vai dar de
presente, quem conhece a data, quem já viu e não comprou, quem quer ver antes.

## Roteiro de vídeo

| Bloco | Tempo | O que faz |
| --- | --- | --- |
| Gancho | 0–3 s | o ângulo em uma frase falada e no texto da tela; nada de apresentação |
| Problema ou cena | até 10 s | a situação em que o público se reconhece |
| Virada | | o método, o produto ou a prova, um de cada vez |
| Prova | | só fato do produto ou fala com fonte |
| Chamada | últimos 3 s | o que fazer e onde, uma ação só |

- Frase falada curta, de uma ideia, com a respiração no lugar do ponto.
- O texto da tela repete a ideia da fala, não a frase inteira.
- Para avatar (clonado ou criado): escrever como se fala, sem sigla nem número difícil de
  pronunciar; marcar a ênfase em **negrito** e a pausa com `/`.
- Três ganchos por roteiro, para a variação mais barata do método.

## Título de tela ou chapa

- Duas linhas curtas, ou uma. Nas fontes do perfil, sem exclamação.
- O nome do produto ou o assunto aparece nos dois primeiros segundos de leitura.
- Um verbo ou um lugar valem mais que um adjetivo.

## Texto principal (Meta)

1. Primeira frase: o gancho da célula. É o que aparece antes do "ver mais".
2. Segunda frase: o motivo verificável (a data, o resultado do método, a condição de compra).
3. Última frase: o preço ou a condição, se o perfil permite, e o prazo.
4. Sem urgência falsa ("corre", "últimas", "garanta") e sem o que estiver em "Nunca".

Título de até 40 caracteres, descrição de até 30.

## Pesquisa (Google RSA)

Títulos de até 30, descrições de até 90. Cada título faz sentido sozinho e em qualquer ordem.

## Texto do anúncio estático

A headline e o design do estático saem do brief da `criativo-estatico`, que também escreve o prompt
de imagem. Aqui sai só o texto que acompanha a imagem no anúncio: texto principal, título e
descrição, nos limites de "Texto principal (Meta)".

## Checagem final

- [ ] O gancho está nos três primeiros segundos, ou na primeira frase.
- [ ] Nenhuma palavra ou promessa da seção "Nunca" do perfil.
- [ ] Todo número (preço, prazo, desconto) bate com a fonte do perfil.
- [ ] Nenhum depoimento, número de clientes, avaliação ou resultado inventado.
- [ ] O roteiro de avatar lê em voz alta sem tropeço.
