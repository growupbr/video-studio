---
name: edit-motion
description: "Planeja e constrói no Remotion o que aparece escrito na tela: legenda de 2 a 3 palavras com tarja, título do gancho, ênfases e cartão da chamada. Use em /edit-motion, após a edit-cortes, ou quando a pessoa pedir legenda, título ou animação."
---

# edit-motion

Tudo o que é desenhado por cima do vídeo: a legenda, o título do gancho, as ênfases e o cartão da
chamada. Planeja primeiro, mostra o plano e só depois constrói. Não mexe na câmera nem no som.

- **Lê:** `cortes` aprovado, `transcricao`, `project.json` (chamada), `brands/<marca>/brand.md`, o
  perfil.
- **Escreve:** bloco `motions` (itens `mo01…` no tempo do bruto), `_CLAUDE/motion_vNN.json`,
  `_CLAUDE/renders/motion_vNN.mp4`, as stills em `_CLAUDE/renders/stills_vNN/` e a crítica em
  `_CLAUDE/analysis/motion_review_vNN.json`.
- **Próximo passo:** `/edit-camera`.

Se a `edit-cortes` não estiver `concluido`, pare e sugira terminá-la. Se o corte mudou depois do plano,
mostre o alerta antes.

## Ofício
- **O que aparece nasce do que está sendo dito.** Ênfase só em número, palavra-chave ou prova; texto que
  repete a fala sem somar não entra.
- **Legenda.** Blocos de 2 a 3 palavras que nunca quebram uma ideia no meio. A palavra entra quando é
  dita e o bloco recentraliza a cada palavra; revelar sem recentralizar deixa o começo torto. Cada bloco
  fica na tela pelo menos o tempo de leitura (1 a 1,5 s para uma linha curta).
- **Dois destaques na legenda.** A palavra de peso (`--emphasis`: a que carrega a ideia, como "nunca"
  ou "de graça") muda de cor e dá um pop; a palavra-chave do CTA (`--keywords`: a que a pessoa vai
  comentar) é a única que ganha a caixa. Se tudo vira caixa, a do CTA deixa de chamar atenção. O punch da
  câmera nasce das duas.
- **Zona segura do Reels.** Nada nos 14% de cima nem nos 20% de baixo, e nada colado à direita, onde
  ficam os botões. Os valores vivem em `safeZone`, no `brand-style.ts`.
- **Zonas ocupadas.** O rosto (com 15% de margem, do `faces_vNN.json`) e a faixa da legenda são zonas
  ocupadas, calculadas por quadro em `remotion/src/layout/`. Nada novo entra nelas: o `placeItems` e o
  `placeAccents` procuram o lugar livre mais perto do pedido e, sem lugar, o item não entra. A única
  exceção é o ícone preso a uma palavra da legenda (`icon` na palavra), que existe para dar foco a ela.
- **Molas, não curvas.** Toda entrada e saída sai de `remotion/src/motion/`: `enterSpring` e
  `exitProgress` com um dos quatro presets de `springs.ts`. `snappy` para texto e ícone pequeno,
  `default` para cartão, `heavy` para o que ocupa a tela, `playful` só para o ícone de ênfase. A saída é
  mais curta que a entrada, e nada desliza em linha reta nem para seco.
- **Movimento secundário** só na periferia; nunca atravessa o rosto.
- **Ícones.** Dois usos: o `accent` solto, num lugar livre fora do rosto e da legenda, e o `icon` preso
  a uma palavra da legenda, que entra com ela. Ícone animado é Lottie (`@remotion/lottie`) em
  `_CLAUDE/assets/`, e a origem e a licença de cada arquivo ficam num `SOURCES.md` ao lado. Traço
  desenhado (sublinhado, círculo, seta) usa `evolvePath` de `@remotion/paths`.
- **Título do gancho.** Mostra a fala inteira do gancho, uma parte por vez, cada uma no tempo da sua
  palavra. Nenhum trecho falado fica sem texto entre duas partes. Sai antes da segunda ideia.
- **Cartão da chamada.** Entra na palavra-chave e fica até o fim.
- **Lista lida fora da câmera.** Quando quem fala lê uma lista olhando para outro lugar, o trecho vira cartão
  de tela cheia (`list_card`, fundo da identidade, sem o vídeo por baixo), com cada item entrando quando
  é dito e a legenda escondida. O cartão cobre o trecho inteiro da leitura e leva `"layout": "full"`;
  sem o campo, a lista abre só o painel de baixo (`split`) e o rosto sobe, o que serve quando quem fala
  olha para a câmera.
- **Organograma.** Quando a fala apresenta uma estrutura (um todo e as partes dele, um papel e o que ele
  faz), o trecho vira um painel de tela cheia em árvore (`org_chart`): a primeira parte é a raiz, em
  destaque, e as outras descem por um tronco, cada uma entrando no tempo da palavra que a cita; a parte
  com `accent` sai na cor de destaque. A legenda continua visível por cima, e o `hook_title` e o
  `cta_card` ficam por cima dele. Até 5 partes abaixo da raiz, curtas, para caber acima da legenda.
  Quando a raiz é a ferramenta e a fala diz o nome dela, `mascot_frame` (o quadro da palavra) põe
  ao lado da raiz um mascote em pixel, na cor de destaque, que entra num pop e quica no lugar,
  com as pernas alternadas e uma piscada. Só na raiz, nunca em cima da legenda.
- **Tela de demonstração.** Quando a fala mostra uma ferramenta trabalhando (o que ela faz, passo a
  passo), o trecho vira tela (`screens` no `motion_vNN.json`, ao lado de `items`): o rosto encolhe para
  um cartão embaixo, uma janela ocupa o alto e a legenda desce para o vão entre os dois. Cada tela tem
  `id`, `start_frame`, `end_frame`, `step`/`steps` (o rastreador numerado no topo), `label`, `role` e
  `shots`, que se sucedem dentro da janela:
  - `browser`: print real da página (`image`, `image_width`, `image_height`, `url`), com `highlights`
    em pixels da imagem; o cursor vai até cada destaque. Print recortado em `assets/screens/`, sem dado
    de conta nem texto que a marca proíbe.
  - `terminal`: `command` digitado a partir de `command_frame` e `rows` com `label`, `result` e
    `result_frame`.
  - `chat`: `question`, `tabs` e `answers`.
  - `card`: `title`, `badge` opcional e `rows`.

  Toda linha tem `frame` no tempo da palavra que a cita e `tone` (`normal`, `accent`, `muted`,
  `strike`). O rosto volta a encher a tela entre duas telas, e é ali que entra o `hook_title` do
  trecho; as telas alternam com o rosto, nunca duas seguidas. Nada inventado na tela: número, nota ou
  resultado de exemplo leva a palavra "exemplo". As folhas da revisão cobrem os `items`; os quadros das
  telas se tiram à parte, um por shot, e entram na rodada.
- **B-roll.** Só onde a imagem diz a frase; se só enfeita, fica de fora. Duas formas, escolhidas pela
  pergunta "nesta frase pesa mais a imagem ou o rosto?":
  - **Tela cheia** quando a imagem conta a frase sozinha e a voz segue por baixo: ação ou cena concreta
    dita na frase, a abertura do gancho, ou o respiro depois de 8 a 10 s só de rosto. Dura de 1,5 a 3 s.
  - **Tela dividida** (apresentador em cima, clipe embaixo) quando o rosto ainda carrega a frase: opinião,
    ironia ou emoção, fala direta a quem assiste ("você", pergunta, conselho), prova pessoal ("eu fiz"),
    ou um argumento mais longo. Segura de 3 a 5 s.
  - Os dois tipos se alternam: nunca dois seguidos do mesmo. O CTA nunca vai em tela cheia, e o B-roll
    colado a um cartão de tela cheia vai dividido.
  - No `broll_vNN.json`, cada item leva `"layout": "split"` ou `"full"`, e o item sem o campo vale
    `split`. Nas duas, a legenda fica por cima. Clipe sem rosto. A origem de cada clipe (ferramenta,
    prompt, data) fica em `assets/broll/origem.md`.
- **Uma coisa por vez.** Ênfase grande e legenda não disputam o mesmo instante: a legenda cede.
- No plano, cada item recebe id, o quê, onde (palavra e tempo), duração, entrada e saída. Os ids não
  mudam de uma rodada para outra se o item não mudou.

## Perfil
- `perfis/<perfil>/identidade.md`: cores, fontes, caixa da palavra-chave e cor da palavra de peso; os
  valores de código ficam em `remotion/src/brand-identity.ts`.
- `perfis/<perfil>/estilo-motion.md`: velocidade, layout, elementos, molas por papel, posição e tamanho
  da legenda, gancho e fim, e o teto de elementos por vídeo.
- `perfis/<perfil>/referencias/motion/`: os vídeos de referência e as contact sheets; a crítica compara
  o render com eles.
- `brands/<marca>/brand.md`: palavras proibidas e o que nunca usar.

## Scripts
| Script | Faz | Armadilhas |
| --- | --- | --- |
| `scripts/caption_blocks.py <_CLAUDE> --cuts cuts_vNN.json --items motion_items_vNN.json --keywords <palavra do CTA> --emphasis <palavras de peso> --out motion_vNN.json` | agrupa as palavras dos segmentos em blocos de 2 a 3, já no tempo da sequência, e marca palavra-chave e palavra de peso | não quebrar entre artigo e nome; respeitar o tempo mínimo de leitura; tempos vindos do corte aprovado |
| `remotion/` (legenda, `hook_title`, `list_card`, `org_chart`, `cta_card`, `accents`, `screens`) | lê `motion_vNN.json` e o `faces_vNN.json` (prop `facesFile`) e anima pelas molas de `motion/` | fontes por `@remotion/google-fonts`, carregadas antes do primeiro quadro; título com `nowrap`; tudo derivado de `useCurrentFrame`, nunca de CSS animation; sem `faces`, as zonas não conhecem o rosto |
| `.venv/bin/python scripts/detect_faces.py <_CLAUDE> --video media/<intermediário>` | a caixa do rosto por quadro, que vira zona ocupada | o mesmo da `edit-camera`; roda aqui quando o `faces_vNN.json` ainda não existe |
| `scripts/motion_review.py sheets <_CLAUDE> --render renders/motion_vNN.mp4 --motion motion_vNN.json --speed <velocidade> --version <n>` | grava em `analysis/motion_review_sheets_vNN/` a contact sheet, o teste de celular e uma faixa por evento de motion | recusa uma versão que já existe; os quadros do plano viram tempo do render pela velocidade |
| `scripts/motion_review.py gate <_CLAUDE> --review analysis/motion_review_vNN.json` | libera o vídeo só com 3 rodadas ou mais, nota inteira de 1 a 10 nos sete critérios, até 3 problemas com tempo por rodada, as seis checagens de slop presentes e, na última rodada, toda nota ≥ 8 e nenhum slop com tempo | não dá nota: só confere a crítica escrita |
| `scripts/motion_review.py same <a> <b>` | compara o md5 de dois arquivos inteiros | o áudio entra no md5; para comparar só a imagem, ver a seção 6 das regras comuns |

## Passo a passo
Seis portões. Cada um termina mostrando o resultado e esperando o ok da pessoa; um portão recusado volta
a si mesmo, nunca pula para o seguinte.

1. **Shotlist.** Status e pendências. Escreva o plano (`mo01…`), um item por linha: o quê, a palavra e o
   tempo, a zona onde fica, a mola e o sfx que o acompanha. Espere o "sim".
2. **Stills.** Gere os blocos de legenda e o `motion_vNN.json`, construa os componentes que faltarem e
   renderize um still por item no quadro em que ele assenta, em `renders/stills_vNN/`:
   `npx remotion still Edit <saida>.png --frame=<quadro>`, com o mesmo `--public-dir` e as mesmas
   `--props` do render. O quadro do plano dividido pela velocidade, arredondado, é o quadro da
   composição. A pessoa aprova a composição parada antes do movimento.
3. **Animatic.** Rascunho em 540×960 (`--scale=0.5`) com o corte e o motion. **Primeira vez:** um
   trecho de 5 s com o gancho antes do vídeo inteiro.
4. **Passada completa.** O vídeo inteiro em 1080×1920, em `renders/motion_vNN.mp4`.
5. **Crítica ×3.** Rode o `motion_review.py sheets` sobre a passada e escreva
   `analysis/motion_review_vNN.json` com três rodadas ou mais. Cada rodada olha as sheets e as
   referências do perfil, dá a nota de cada critério (hook, phone_readability, motion_quality, variety,
   composition, brand_fidelity, sound_sync), lista até três problemas com o tempo e responde às seis
   checagens de slop: everything_fades_in, centered_title_over_gradient, corner_label,
   blurry_or_overlapping_text, linear_slide e dead_beat. Entre uma rodada e outra, corrija o que ela
   apontou numa versão nova. Só passa quando o `gate` sai com código 0.
6. **Polimento.** Com o gate verde, o último ajuste fino (tempo de uma entrada, um pixel de margem) e o
   render final da etapa. Mostre a crítica final junto do vídeo.

## Resumo no chat
Curto: o portão em que está, quantos itens, o que cada ênfase destaca, as notas da última rodada de
crítica e o caminho do render. Marque `aguardando_aprovacao`.

## Revisão
Pelo id (`mo03 mais lento`, `mo05 sai`) ou pelo tempo. Ajustar só o citado, gerar versão nova e anotar
aprendizados.

## Aprovação
Marque `concluido`, diga quantos aprendizados ficaram anotados e sugira `/clear` e `/editar`.

## Regras comuns
Antes de começar, leia `.claude/skills/editar/regras-comuns.md`, uma vez por sessão.
