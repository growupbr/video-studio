---
name: edit-render
description: "Renderiza o vídeo final no Remotion em 1080×1920, a partir do bruto em resolução cheia, e confere o arquivo antes de entregar. Use em /edit-render, após a edit-som, ou quando a pessoa pedir o vídeo final."
---

# edit-render

Junta corte, motion, câmera e som aprovados e renderiza o vídeo final. Não decide nada de criativo: um
ajuste pedido aqui volta para a etapa dele.

- **Lê:** todos os blocos aprovados e os JSON das versões aprovadas.
- **Escreve:** `_CLAUDE/renders/final_vNN.mp4`, bloco `render` (versão, caminho, duração, loudness).
- **Próximo passo:** postar. A leitura do resultado é da `reels-organico` (orgânico) ou da
  `analise-trafego` (anúncio).

Se alguma etapa anterior não estiver `concluido`, pare e diga qual.

## Ofício
- **Fonte cheia.** O final lê uma fonte maior que a saída. O bruto HEVC 4K não decodifica no navegador
  do Remotion, então a fonte é o intermediário de 1440 da `edit-preparar`, já com o tone mapping, e isso
  fica registrado no bloco `render`.
- **Saída.** 1080×1920, fps do bruto, H.264 com áudio AAC, pronta para o Reels.
- **Cor final.** O filtro de cor do perfil vale só para as camadas de vídeo (pessoa e B-roll); legenda e
  cartões ficam fora, para manter a cor da identidade.
- **Velocidade.** Vem de `playbackRate` na `Sequence`, com `preservePitch` só na voz. Na velocidade, o
  quadro dos filhos fica fracionário, então todo índice de array por quadro passa por `Math.floor`
  (`cameraFrameAt`). O time-stretch sobe o pico em cerca de 0,1 dB; tire 0,3 dB da voz.
- **Conferir antes de entregar:**
  - duração igual à soma do corte;
  - loudness da voz no alvo do perfil;
  - nenhum quadro preto nas emendas;
  - legenda dentro da zona segura;
  - retenção: gancho na tela até 1,5 s, nenhum trecho acima de 4 s sem mudança visual (corte, motion,
    movimento de câmera ou B-roll), o quadro 0 não preto, porque vira a capa. Esses itens alertam e não
    bloqueiam; o loop aberto (o gancho abre uma pergunta que só fecha depois do meio) é revisão humana.
- **Três aberturas antes do final.** O gancho decide a retenção aos 3 s, então o primeiro render de um
  vídeo são três versões só dos primeiros ~8 s, do mesmo corte:
  - **A, afirmação:** a ordem aprovada, com o título do gancho;
  - **B, pergunta primeiro:** a pergunta da fala abre o vídeo (corte novo reordenado, sem a conjunção
    que a liga ao trecho anterior), com o título sobre ela e a resposta curta em destaque;
  - **C, imagem primeiro:** sem título; o B-roll mais forte entra, dividido ou em tela cheia, desde o quadro 0,
    com a legenda visível.
  Cada variante tem o próprio `cuts`, `motion`, `broll`, `camera` e `sound` em versão nova, gerados pelos
  scripts das etapas; o ganho da voz é o mesmo nas três, para a comparação ser justa. Renderize com
  `--frames=0-<~8 s ÷ velocidade>` para `renders/gancho_{A,B,C}_vNN.mp4`, copie para
  `~/Downloads/<slug>_gancho_{A,B,C}_vNN.mp4` e **pare**: a pessoa escolhe. A escolhida vira a versão do
  final e fica no bloco `render.gancho`.
- Um final novo nunca sobrescreve o anterior.

## Scripts
| Script | Faz | Armadilhas |
| --- | --- | --- |
| `remotion/` (render) | de dentro de `remotion/`: `npx remotion render Edit <_CLAUDE>/renders/final_vNN.mp4 --codec=h264 --audio-codec=aac --crf=18 --public-dir=<_CLAUDE> --props='{"cutsFile":…,"motionFile":…,"cameraFile":…,"soundFile":…,"brollFile":…,"cuts":null,"motion":null,"camera":null,"sound":null,"broll":null,"speed":<cortes.velocidade>}'`, em segundo plano | `--public-dir` ou caminho da mídia apontando para o projeto; concorrência ajustada à memória da máquina |
| `scripts/check_render.py <_CLAUDE> --render renders/final_vNN.mp4 --cuts … --motion … --sound … --camera … --broll … --speed <cortes.velocidade>` | ffprobe (tamanho, fps, codecs, duração), ebur128 (loudness e pico contra o ganho do `sound_vNN.json`) e blackdetect, aceitando o escuro só dentro dos `list_card`; sai com 1 se algo técnico falha. Imprime a retenção (`scripts/retention_checks.py`) com alertas que não mudam a saída | comparar com o corte aprovado, não com o rascunho |

## Passo a passo
1. Status: todas as etapas anteriores `concluido`.
2. Sem `render.gancho` escolhido: monte e renderize as três aberturas, entregue em `~/Downloads`,
   registre a pendência "a pessoa escolhe o gancho A/B/C" e pare. Com a escolha, siga.
3. Renderize o final em segundo plano, com as versões da abertura escolhida.
4. Rode a conferência e mostre o resultado.
5. Monte uma folha de quadros (`fps=1/3,scale=270:-1,tile=4x4`; o ffmpeg local não tem `drawtext`) e
   confira a zona segura a olho.
6. Copie para `~/Downloads/<slug>_final_vNN.mp4` sem sobrescrever.

## Resumo no chat
Curto: caminho do final, duração, loudness e o que a conferência achou. Marque
`aguardando_aprovacao`.

## Revisão
Um ajuste criativo volta para a etapa dele: marcar a pendência, sugerir `/clear` e `/editar`. Um
problema técnico do render se corrige aqui, em versão nova.

## Aprovação
Marque `concluido` e lembre que a chamada do post é a `call` do `project.json`. Sugira
`/editar aprendizados` se houver linhas abertas no caderno.

## Regras comuns
Antes de começar, leia `.claude/skills/editar/regras-comuns.md`, uma vez por sessão.
