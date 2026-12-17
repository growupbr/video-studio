# Video Studio

Estúdio de vídeo com IA, independente de marca: do planejamento do conteúdo à edição final.
Chat e documentação em PT-BR; código, identificadores e nomes de arquivo em inglês.

## De onde vem cada vídeo

| Origem | O que muda no fluxo |
| --- | --- |
| Gravação real | passa por todas as etapas, cortes incluídos |
| Avatar clonado da pessoa | o roteiro vira fala gerada; quase nada a cortar, a voz já sai limpa |
| Avatar criado por IA | como o clonado, mais a ficha do personagem (rosto, voz, figurino) fixa entre vídeos |

## Porta de entrada

Todo vídeo novo começa por uma pergunta: anúncio pago ou Reels orgânico? Ela só é feita quando
o pedido não deixa claro. Quando a pessoa já diz "anúncio", "criativo pago" ou "campanha", o
destino é anúncio; quando diz "orgânico", "post" ou "Reels do perfil", é orgânico. Nos dois
casos o destino é registrado sem perguntar de novo. O mesmo vale para o formato: "vídeo", "reels"
ou "roteiro" é vídeo; "imagem", "arte", "banner", "estático", "post" ou "carrossel" é estático. O
pedido que diz só "criativo" pergunta os dois.

| Destino × formato | Skill |
| --- | --- |
| Anúncio, vídeo | `criativos-anuncio` |
| Anúncio, estático | `criativo-estatico` |
| Orgânico, Reels | `reels-organico` |
| Orgânico, post ou carrossel | `criativo-estatico` |

A tabela abaixo é o caminho do vídeo. O estático planeja, escreve o brief e o prompt de imagem na
`criativo-estatico`; o texto que acompanha o anúncio estático sai da `copy-anuncios`, e o resultado
é lido pela `analise-trafego` no anúncio e pela mediana do formato no orgânico.

| Etapa | Anúncio pago | Reels orgânico |
| --- | --- | --- |
| Planejamento | `criativos-anuncio` | `reels-organico` (pauta da semana) |
| Copy e roteiro | `copy-anuncios` | `reels-organico` |
| Edição | `/editar`, Remotion | a mesma |
| Resultado | `analise-trafego` (ROAS, CPA, vendas) | `reels-organico` (métricas orgânicas) |

- O destino de cada vídeo fica em `projects/<AAAA-MM-DD_nome>/project.json`, a fonte da verdade
  do vídeo. Ele é gravado quando a peça aprovada vira projeto. Antes disso, o nome do arquivo da
  rodada já diz o destino.
- Um vídeo orgânico nunca é lido por ROAS ou CPA, e a `analise-trafego` não se aplica a ele.
- Um mesmo bruto pode virar dois vídeos: cada um é um projeto separado, com o seu `project.json`.
  A chamada de anúncio nunca se mistura com a palavra-chave do orgânico.

```json
{
  "brand": "<marca>",
  "destination": "ad | organic",
  "format": "video | static",
  "source": "recording | cloned-avatar | ai-avatar | product-photo | ai-image",
  "date": "AAAA-MM-DD",
  "call": "<chamada do anúncio ou palavra-chave do orgânico>",
  "series": "<nome da série, só em organic>"
}
```

Sem `format`, o projeto é vídeo. No estático, a chamada e a série ficam na linha da rodada, não no
`project.json`.

Cada imagem gerada se chama `c<conceito>-v<variação>-<slug do formato>-<proporção>_v<NN>.png`, por
exemplo `c1-v2-this-or-that-4x5_v01.png`; o slide de carrossel ganha `-s<n>` antes da versão. O slug
de cada formato está na `criativo-estatico`.

## O caminho de um vídeo

O caminho abaixo é o do anúncio pago. O do Reels orgânico troca as etapas 1, 2 e 4 pela
`reels-organico`, como mostra a tabela da porta de entrada.

1. **Planejamento:** `criativos-anuncio` monta o dossiê do público, os ângulos e as variações,
   com pesquisa na internet (a busca do Claude Code, mais `web-research` e `deep-research` quando
   estiverem instaladas).
2. **Copy e roteiro:** `copy-anuncios`, com o método das globais `copywriting`, `ad-creative` e
   `copy-editing`.
3. **Edição:** o fluxo já vem montado neste repositório, com a skill mestra `/editar` e as etapas
   `edit-preparar`, `edit-cortes`, `edit-motion`, `edit-camera`, `edit-som` e `edit-render`. A
   `/fluxo-de-edicao` só serve para adaptar o fluxo, e o que foi decidido fica no `montagem.md`.
   O motor é o **Remotion**: cortes, motion, zoom, legenda, áudio e render final saem dele, pelas
   skills `remotion-*`, e o vídeo é entregue pronto, sem programa de edição. O que analisa o bruto
   (transcrição, rosto, silêncio) só grava JSON, que a composição lê. Remotion é grátis até 3
   pessoas na empresa; acima disso, Company License.
4. **Resultado:** `analise-trafego` lê o desempenho e decide o próximo teste.

## Marcas

Nenhuma skill guarda fato de marca. Cada marca tem `brands/<marca>/brand.md`, feito a partir de
`brands/_template/brand.md`: produto, voz, palavras proibidas, regras visuais e os números do
negócio. Toda skill lê o perfil da marca antes de escrever, e o que não está nele não entra no
vídeo nem no anúncio.

## Pastas

| Pasta | O que é |
| --- | --- |
| `.claude/skills/` | as skills deste estúdio, entre elas as do fluxo de edição (`editar` e `edit-*`) |
| `brands/<marca>/` | o perfil da marca, o dossiê do público (`audience.md`), as rodadas (`rounds/`) e o histórico orgânico (`organic-posts.md`) |
| `perfis/<perfil>/` | o estilo de edição: identidade, motion, câmera, cortes, som e o catálogo de sfx; `_template/` é o modelo, e os arquivos de som em `sfx/` ficam fora do git |
| `remotion/` | a composição que corta, anima, legenda e renderiza; cor, fonte e filtro só em `src/brand-identity.ts` |
| `scripts/` | os scripts Python da edição, com os testes ao lado, e o `check-environment.sh`, que confere programas e skills antes do primeiro uso |
| `.venv/`, `models/` | o Python da transcrição e o modelo de rosto, instalados pelo check. Fora do git |
| `projects/<AAAA-MM-DD_nome>/` | um vídeo ou um lote de estáticos: `project.json`, brutos ou fotos reais, assets, renders e `_CLAUDE/`. Fora do git |

## Regras

- Nunca mover, renomear ou apagar o material bruto de um vídeo. Tudo o que o Claude gera fica em
  `_CLAUDE/` e sai em versão nova (`_v02`), nunca por cima.
- Nenhum depoimento, número de clientes, avaliação ou resultado inventado, em nenhuma marca.
- Avatar clonado só da pessoa que autorizou o próprio clone.
- Este repositório é o kit comercial: `brands/` guarda só o `_template/`. Quem usa o kit para uma
  marca própria clona para outro repositório, com este como remote `kit`. Skill e estrutura
  melhoram aqui e descem com `git pull kit main`; marca, projetos e histórico de posts ficam no
  clone e nunca sobem para cá, nem em commit, nem em push, nem como exemplo em skill, template ou
  README.
