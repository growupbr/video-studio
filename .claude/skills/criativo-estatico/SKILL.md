---
name: criativo-estatico
description: Planeja criativo estático para a Meta (feed 1080×1350, stories e reels 1080×1920), de anúncio pago ou de post e carrossel orgânico do perfil, para qualquer marca, do público ao brief, ao prompt de imagem e ao registro na rodada. Use quando o pedido for imagem, arte, banner, estático, post ou carrossel, ou conceito, ângulo, variação ou lote de estático. Não cobre vídeo: vídeo de anúncio fica com a criativos-anuncio; Reels orgânico, com a reels-organico.
---

# Criativo estático

Um criativo é três escolhas: o **ângulo** (por que esta pessoa compraria), a **headline**
(esse motivo em palavras) e o **design** (o formato que mostra isso). Esta skill faz as três e
entrega o brief.

A imagem só é gerada depois de alguém aprovar os briefs. Refazer um brief é barato; refazer uma
imagem gasta crédito e tempo.

Esta skill não cobre vídeo. Vídeo de anúncio fica com a `criativos-anuncio`, e Reels orgânico, com
a `reels-organico`. O texto principal, o título e a descrição do anúncio estático ficam com a
`copy-anuncios`.

## O destino

Antes do primeiro brief, a peça tem um destino: anúncio pago ou post e carrossel orgânico do perfil.
Quando o pedido diz "anúncio", "criativo pago" ou "campanha", o destino é anúncio. Quando diz
"orgânico", "post" ou "carrossel do perfil", é orgânico. Fora disso, a skill pergunta uma vez,
antes de escrever. Um pedido só com "criativo" pergunta também se é vídeo ou estático; sendo vídeo,
o pedido sai desta skill.

O destino fica no nome do arquivo da rodada e em cada linha dela, e não é perguntado de novo.

| Destino | O que muda |
| --- | --- |
| Anúncio | os fatos de compra (preço, parcela, frete, prazo, garantia) podem entrar, se estiverem no `brand.md`; o resultado é lido pela `analise-trafego` |
| Orgânico | sem chamada de compra, sem preço e sem oferta empilhada, a não ser que a seção "Orgânico" do `brand.md` diga `sim` para cada um; o resultado é lido pela mediana e pelo desvio, nunca por ROAS ou CPA |

No orgânico, o carrossel reaproveita o melhor conteúdo recente: o post de maior desvio acima da
mediana do próprio formato nos últimos 30 dias, em `brands/<marca>/organic-posts.md`. A capa é o
brief; cada slide seguinte leva um ponto do post de origem, nas mesmas regras de legibilidade. Uma
chamada com palavra-chave só promete material da tabela de materiais da seção "Orgânico".

## O que o projeto precisa ter

Tudo vem de dois arquivos da marca, e de nenhum outro lugar:

1. **As regras da marca**, em `brands/<marca>/brand.md`: o que nunca se diz (seção "Nunca"), as
   cores e as fontes e onde o texto pode ficar na imagem (seção "Visual").
2. **Os fatos que o anúncio usa**, na seção "Os produtos" do `brand.md`: preço, parcela, frete,
   prazo, garantia. O criativo só cita número escrito ali ou na fonte que a tabela aponta.
3. **As personas**, em `brands/<marca>/audience.md`, montadas com a ficha compartilhada e
   corrigidas no mesmo lugar.
4. **A voz do cliente**, se existir, também no `audience.md`: frases reais de avaliações,
   comentários, WhatsApp e ligações, com o produto e a data. Sem ela, as personas são hipótese, e
   nenhuma frase delas vira depoimento.

Se faltar um desses, a skill para antes de escrever qualquer brief e diz o arquivo e a seção que
faltam, por exemplo: "falta onde o texto pode ficar: `brands/<marca>/brand.md`, seção Visual".
Sem `audience.md`, ele é montado antes pelo método da `criativos-anuncio`.

## Os cinco erros que esta skill existe para evitar

1. **Pedido sem formato.** "Faz um criativo do produto" gera a cara genérica de IA. Todo brief
   nomeia um formato da biblioteca.
2. **Ângulo que serve para qualquer marca.** "Qualidade em cada detalhe", "100% natural". O teste:
   troque o produto pelo do concorrente; se a frase continua de pé, ela não diz nada.
3. **Só variações de um ângulo.** O algoritmo não tem o que escolher.
4. **Só ângulos novos, sem multiplicar o que vendeu.** O vencedor fica com um anúncio só.
5. **Sempre o mesmo formato.** O feed aprende a pular a peça.

## A persona

Uma persona por público que compra por um motivo diferente. A ficha é a mesma do vídeo:
[`../criativos-anuncio/references/persona.md`](../criativos-anuncio/references/persona.md). Para o
estático pesam mais quem é, o problema, o que já tentou, os medos e os desejos, o que ela não quer
fazer, as objeções, o nível de consciência e o que faz ela parar o scroll.

Com voz do cliente disponível, as respostas saem das frases reais: por que comprou, em que situação
usa, o que usava antes, o que quase a fez desistir, o que diria ao indicar.

## Ângulos

Um ângulo é a persona mais um motivo. Cada persona rende pelo menos dois. Ângulos que costumam
existir em quase todo produto:

- a situação de uso (onde, quando, com quem)
- o que a pessoa usava antes e por que trocou
- a objeção respondida (preço, prazo, "não sei se é para mim")
- a data ou a estação
- o presente
- a oferta empilhada, para quem já conhece o produto; no orgânico, só com o `sim` do `brand.md`

### Marca com uma persona só

Com uma persona no `audience.md`, ela rende pelo menos três ângulos, e o lote continua 3 × 3: os
três conceitos saem de ângulos diferentes da mesma persona. O fim do lote declara a limitação ("um
lote de uma persona só não separa público de motivo") e recomenda montar a segunda persona.

## A biblioteca de formatos

O produto não precisa estar no centro. O que manda é o ângulo; o formato é o molde que o mostra.

**Base.** Texto curto, no lugar que a marca permite: um título e, no máximo, uma linha de apoio.

| Formato | Slug | Como é |
| --- | --- | --- |
| O produto e a promessa | `product-promise` | o produto ocupa o quadro, com o título |
| A cena de uso (POV) | `pov` | o que a pessoa vê quando usa: a mão, a mesa, o lugar |
| Isso ou isso | `this-or-that` | duas imagens lado a lado; até 3 itens de até 4 palavras por lado |
| O detalhe com setas | `arrows` | o produto com 2 ou 3 setas curtas para o que importa |
| O produto e os benefícios em volta | `benefits-ring` | o produto no centro, 3 ou 4 palavras em círculo |
| A data | `date` | um calendário ou uma folhinha com o dia marcado |
| O que vem dentro | `whats-inside` | o conteúdo aberto sobre a mesa, como imagem, sem leitura exigida |
| A oferta empilhada | `stacked-offer` | o produto, o preço, a parcela, o frete, cada número dos fatos do `brand.md` |
| O mapa | `map` | um pin no lugar, para negócio local ou entrega na região |

**Teste.** Formatos que não parecem anúncio. Entram no máximo em 1 de cada 3 briefs, marcados
"teste" no brief.

| Formato | Slug | Como é | Teto de texto |
| --- | --- | --- | --- |
| O bilhete | `note` | um bilhete à mão, um post-it, um guardanapo escrito | 12 palavras, 2 linhas |
| A conversa | `chat` | o print de uma conversa, com 2 balões | 12 palavras no total |
| O post | `post` | o print de um post curto de rede social | 12 palavras |
| A carta curta | `letter` | um cartão em fundo escuro, da marca para o cliente | 12 palavras, 2 linhas |
| O quadro branco | `whiteboard` | o comparativo "✗ isso · ✓ aquilo" escrito à mão | 3 itens de até 4 palavras por lado |

Acima do teto, o brief volta. Carta longa, página de caderno, parágrafo e lista de frases não entram
em formato nenhum: não param o scroll. A marca pode mudar o teto na seção "Visual" do `brand.md`;
vazio, vale o desta tabela.

A conversa e o post só levam frase real, com a fonte no `audience.md`. Nenhum formato autoriza
cliente, depoimento, avaliação ou número inventado.

## Os três modos de multiplicar

- **A. Um formato, vários ângulos.** Para achar o ângulo: o mesmo molde com três personas.
- **B. Um ângulo, várias headlines e designs.** Para achar a melhor forma de dizer o que já
  funciona.
- **C. O ângulo vencedor em vários formatos.** Para escalar o que vendeu sem cansar o público.

O lote padrão tem **3 conceitos × 3 variações = 9 briefs**. Os conceitos vêm de personas
diferentes, e as variações de cada um seguem o modo B. O lote usa pelo menos dois formatos. Quando
chega um vencedor, o lote inteiro é modo C.

Vencedor é uma linha de rodada com o veredito registrado: `escalar` no anúncio, acima da mediana do
formato no orgânico. Sem essa linha, o "vencedor" é palpite, o lote não é modo C e o brief diz isso.

## Proporção e zona segura

Só Meta.

| Onde | Tamanho | Proporção no nome do arquivo |
| --- | --- | --- |
| Feed | 1080 × 1350 | `4x5` |
| Stories e reels | 1080 × 1920 | `9x16` |

No 9:16, a headline, a linha de apoio, o logo e o produto ficam fora dos 270 px de cima, dos
672 px de baixo e dos 65 px de cada lateral: ali ficam o perfil, a legenda e os botões. Antes de
publicar, a peça é conferida na sobreposição de zona segura do Gerenciador de Anúncios ou do
editor do Instagram. Ao subir o anúncio, cada proporção recebe o próprio arquivo, nunca o corte
automático nem o ajuste da Meta AI.

## Legibilidade

- Em 1080 px de largura, a headline tem pelo menos 90 px de altura de letra e a linha de apoio,
  pelo menos 48 px.
- A headline se lê na miniatura: reduzida a 20% do tamanho, ela ainda se distingue do fundo.
- Nenhum texto encosta na borda, nem fica sobre o rosto ou sobre o produto.

## Acessibilidade

- A headline não depende só de cor: o destaque também vem de peso, tamanho ou posição.
- O texto essencial da imagem (a headline, o preço, a condição) vai também na legenda do post ou no
  texto do anúncio.

## O brief

Um bloco por criativo, nesta ordem:

```text
Conceito <n> · variação <n> · modo <A|B|C>
Destino: <anúncio|orgânico> · proporção <4x5|9x16>
Persona: <persona>
Ângulo: <ângulo>
Formato: <formato da biblioteca> [teste]
Headline: <headline>
Linha de apoio: <frase ou nenhuma>
Chamada: <chamada do anúncio, palavra-chave e material do orgânico, ou nenhuma>
Layout: <onde fica cada coisa, a luz, o fundo, a cor>
Foto: <real, gerada por IA com a foto real anexada, ou gerada do zero>
Prompt: <o prompt de imagem>
```

Depois dos 9 briefs, uma linha diz qual conceito tem mais chance e por quê.

## O prompt de imagem

Com o produto real, a foto vai anexada, e o prompt diz que o produto não pode ser redesenhado. Texto
de marca entra depois, no editor, e não pelo gerador. Quando o texto faz parte da cena (bilhete,
conversa), o prompt leva o idioma e a frase exata entre aspas, e diz "nenhum outro texto". Depois
de gerar, comparar a forma, a cor e os detalhes do produto com a foto real; se mudou, descartar.

## Onde fica cada coisa

- A rodada é `brands/<marca>/rounds/<AAAA-MM-DD>-<produto>-estatico.md` no anúncio e
  `<AAAA-MM-DD>-organico-estatico.md` no orgânico.
- O lote aprovado vira um projeto em `projects/<AAAA-MM-DD>_<produto ou assunto>-estatico/`, com
  o `project.json` em `"format": "static"`. As fotos reais ficam na raiz e nunca são movidas,
  renomeadas nem editadas.
- Cada peça sai em `_CLAUDE/`, em versão nova, nunca por cima:
  `c<conceito>-v<variação>-<slug>-<proporção>_v<NN>.png`, por exemplo `c2-v1-note-9x16_v01.png`.
  O slide de carrossel acrescenta `-s<n>` antes da versão.
- Peça com o produto diferente da foto real é descartada, e o descarte entra na rodada.

### A linha da rodada

Uma linha por peça, com estas colunas:

| Coluna | O que guarda |
| --- | --- |
| data, destino, conceito, variação, modo | a peça no lote |
| persona, ângulo, formato, proporção, headline | o brief |
| palavra-chave, chamada, material prometido | o que a peça pede; `nenhum` quando não pede |
| arquivo, status | o nome em `_CLAUDE/`; `aprovada` ou `descartada: <motivo>` |
| métrica, valor, data da coleta, veredito | o resultado, preenchido depois |

O resultado entra na mesma linha. No anúncio, a `analise-trafego` grava a métrica que decidiu, o
valor e o veredito (`pausar`, `manter` ou `escalar`). No orgânico, o post ganha a linha dele em
`organic-posts.md`, e a linha da rodada recebe o desvio da mediana do formato como veredito.
Métrica que a conta não mostra é `indisponível`, nunca 0.

## Rejeitar antes de entregar

- [ ] Cada brief nomeia persona, ângulo e um formato da biblioteca.
- [ ] Nenhuma headline passa no teste da troca de produto (erro 2).
- [ ] O lote tem 3 personas diferentes e pelo menos dois formatos, ou declara a persona única.
- [ ] No máximo 1 de cada 3 briefs é de teste, e nenhum passa do teto de texto.
- [ ] Nenhuma persona hipotética virou depoimento, avaliação ou número de clientes.
- [ ] Todo número e toda data saem do `brand.md` ou da fonte que ele aponta.
- [ ] Nenhuma regra da marca foi quebrada; no orgânico, nada de compra sem o `sim` do `brand.md`.
- [ ] No 9:16, nada essencial fora da zona segura.
- [ ] A headline se lê na miniatura, com o tamanho mínimo, longe da borda, do rosto e do produto.
- [ ] A headline não depende só de cor, e o texto essencial está na legenda ou no texto do anúncio.
- [ ] Modo C só com vencedor registrado na rodada.
- [ ] Nenhuma imagem gerada antes de os briefs serem aprovados.
