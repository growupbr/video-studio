# Video Studio

Estúdio de vídeo com IA, independente de marca: do planejamento do conteúdo à edição final.
Chat e documentação em PT-BR; código, identificadores e nomes de arquivo em inglês.

## De onde vem cada vídeo

| Origem | O que muda no fluxo |
| --- | --- |
| Gravação real | passa por todas as etapas, cortes incluídos |
| Avatar clonado da pessoa | o roteiro vira fala gerada; quase nada a cortar, a voz já sai limpa |
| Avatar criado por IA | como o clonado, mais a ficha do personagem (rosto, voz, figurino) fixa entre vídeos |

## O caminho de um vídeo

1. **Planejamento:** `criativos-anuncio` monta o dossiê do público, os ângulos e as variações,
   com pesquisa na internet (a busca do Claude Code, mais `web-research` e `deep-research` quando
   estiverem instaladas).
2. **Copy e roteiro:** `copy-anuncios`, com o método das globais `copywriting`, `ad-creative` e
   `copy-editing`.
3. **Edição:** o fluxo montado pela `/fluxo-de-edicao`. A pasta de ferramentas dele (scripts,
   perfis de estilo, `montagem.md`) é este repositório. O motor é o **Remotion**: cortes, motion,
   zoom, legenda, áudio e render final saem dele, pelas skills `remotion-*`, e o vídeo é entregue
   pronto, sem programa de edição. O que analisa o bruto (transcrição, rosto, silêncio) só grava
   JSON, que a composição lê. Remotion é grátis até 3 pessoas na empresa; acima disso, Company
   License.
4. **Resultado:** `analise-trafego` lê o desempenho e decide o próximo teste.

## Marcas

Nenhuma skill guarda fato de marca. Cada marca tem `brands/<marca>/brand.md`, feito a partir de
`brands/_template/brand.md`: produto, voz, palavras proibidas, regras visuais e os números do
negócio. Toda skill lê o perfil da marca antes de escrever, e o que não está nele não entra no
vídeo nem no anúncio.

## Pastas

| Pasta | O que é |
| --- | --- |
| `.claude/skills/` | as skills deste estúdio, e as do fluxo de edição quando a montagem as gravar aqui |
| `brands/<marca>/` | o perfil da marca, o dossiê do público (`audience.md`) e as rodadas (`rounds/`) |
| `scripts/` | `check-environment.sh`: confere programas e skills antes do primeiro uso |
| `projects/<AAAA-MM-DD_nome>/` | um vídeo: brutos, assets, renders e `_CLAUDE/`. Fora do git |

## Regras

- Nunca mover, renomear ou apagar o material bruto de um vídeo. Tudo o que o Claude gera fica em
  `_CLAUDE/` e sai em versão nova (`_v02`), nunca por cima.
- Nenhum depoimento, número de clientes, avaliação ou resultado inventado, em nenhuma marca.
- Avatar clonado só da pessoa que autorizou o próprio clone.
