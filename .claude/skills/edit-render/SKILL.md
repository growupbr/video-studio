---
name: edit-render
description: "Renderiza o vídeo final no Remotion em 1080×1920, a partir do bruto em resolução cheia, e confere o arquivo antes de entregar. Use em /edit-render, após a edit-som, ou quando a pessoa pedir o vídeo final."
---

# edit-render

Junta corte, motion, câmera e som aprovados e renderiza o vídeo final. Não decide nada de criativo: um
ajuste pedido aqui volta para a etapa dele.

- **Lê:** todos os blocos aprovados e os JSON das versões aprovadas.
- **Escreve:** `_CLAUDE/renders/final_vNN.mp4`, `_CLAUDE/covers/cover_{1,2,3}_vNN.png`, bloco `render`
  (versão, caminho, duração, loudness, capa).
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
- **Capa.** Depois do final aprovado, a capa sai do próprio vídeo, não do quadro 0:
  - o `cover_pick.py` mede, em 1 quadro a cada 6 dos trechos do corte, o rosto pelo Face Landmarker do
    MediaPipe: descarta piscada (`eyeBlink` acima de 0,4) e boca aberta (`jawOpen` acima de 0,3), dá nota
    por nitidez do rosto × tamanho do rosto × frontalidade e fica com os 3 melhores, a 2 s ou mais um do
    outro;
  - a composição `Cover` põe 2 ou 3 palavras do gancho em pílulas da identidade (`brand-identity.ts`),
    em 1080×1920; o texto vai para baixo do recorte 3:4 da grade, ou para cima quando o rosto está baixo;
  - a grade do perfil mostra só o recorte central 3:4 (1080×1440, 240 px abaixo do topo), então cada capa
    ganha uma prévia desse recorte para conferir que o texto e o rosto cabem nele.
- Um final novo nunca sobrescreve o anterior.
- **Impressão digital do estilo.** Com o final aprovado, o `style_fingerprint.py` mede 5 números no render
  e nas referências de `perfis/<perfil>/referencias/` (fora do git), com a mesma régua dos dois lados:
  - cortes por segundo: troca de cena do ffmpeg (`scdet` 8 ou mais) somada ao salto do rosto, porque o
    jump cut de quem fala para a câmera quase não muda a cena;
  - zooms por minuto: o rosto crescendo ou encolhendo 4% ou mais dentro de um plano;
  - linha dos olhos: o quanto ela anda na tela, em % da altura;
  - intervalo entre novidades: a mediana do tempo entre um corte, um zoom ou um gráfico e o próximo;
  - palavras por segundo, pela transcrição.
  Cada referência é medida uma vez e fica guardada pelo tamanho do arquivo em
  `perfis/<perfil>/analises/fingerprint.json`, com a média dos renders ao lado da média das referências.
  Os números orientam a conversa com a pessoa; nenhum vira regra sem ela dizer.

## Scripts
| Script | Faz | Armadilhas |
| --- | --- | --- |
| `remotion/` (render) | de dentro de `remotion/`: `npx remotion render Edit <_CLAUDE>/renders/final_vNN.mp4 --codec=h264 --audio-codec=aac --crf=18 --public-dir=<_CLAUDE> --props='{"cutsFile":…,"motionFile":…,"cameraFile":…,"soundFile":…,"brollFile":…,"cuts":null,"motion":null,"camera":null,"sound":null,"broll":null,"speed":<cortes.velocidade>}'`, em segundo plano | `--public-dir` ou caminho da mídia apontando para o projeto; concorrência ajustada à memória da máquina |
| `scripts/check_render.py <_CLAUDE> --render renders/final_vNN.mp4 --cuts … --motion … --sound … --camera … --broll … --speed <cortes.velocidade>` | ffprobe (tamanho, fps, codecs, duração), ebur128 (loudness e pico contra o ganho do `sound_vNN.json`) e blackdetect, aceitando o escuro só dentro dos `list_card`; sai com 1 se algo técnico falha. Imprime a retenção (`scripts/retention_checks.py`) com alertas que não mudam a saída | comparar com o corte aprovado, não com o rascunho |
| `.venv/bin/python scripts/cover_pick.py <_CLAUDE> --cuts cuts_vNN.json` | escolhe os 3 quadros da capa no vídeo da fonte do corte (`scripts/cover_score.py` dá a nota) e grava `analysis/cover_vNN.json` e `covers/frame_{1,2,3}_vNN.png` | precisa de `models/face_landmarker.task` (o `check-environment.sh` diz como baixar); lê o vídeo em sequência, nunca guarda os quadros na memória; não sobrescreve |
| `remotion/` (capa) | de dentro de `remotion/`: `npx remotion still Cover <_CLAUDE>/covers/cover_<n>_vNN.png --public-dir=<_CLAUDE> --props='{"imageFile":"covers/frame_<n>_vNN.png","lines":[{"text":…,"accent":false},{"text":…,"accent":true}],"faceCenterY":<face_center_y do cover_vNN.json>}'`; depois `ffmpeg -i cover_<n>_vNN.png -vf crop=1080:1440:0:240 cover_<n>_3x4_vNN.png` | as palavras saem da fala do gancho escolhido, nunca inventadas; a composição recusa menos de 2 ou mais de 3 palavras |
| `.venv/bin/python scripts/style_fingerprint.py perfis/<perfil> --render <_CLAUDE>/renders/final_vNN.mp4` | mede os 5 números do render e das referências (`scripts/style_metrics.py` faz a conta), grava `perfis/<perfil>/analises/fingerprint.json` e imprime a tabela você / referências | transcreve cada vídeo novo com o WhisperX, então a primeira medida de uma referência demora; um arquivo com o mesmo tamanho não é medido de novo |

## Passo a passo
1. Status: todas as etapas anteriores `concluido`.
2. Sem `render.gancho` escolhido: monte e renderize as três aberturas, entregue em `~/Downloads`,
   registre a pendência "a pessoa escolhe o gancho A/B/C" e pare. Com a escolha, siga.
3. Renderize o final em segundo plano, com as versões da abertura escolhida.
4. Rode a conferência e mostre o resultado.
5. Monte uma folha de quadros (`fps=1/3,scale=270:-1,tile=4x4`; o ffmpeg local não tem `drawtext`) e
   confira a zona segura a olho.
6. Copie para `~/Downloads/<slug>_final_vNN.mp4` sem sobrescrever.
7. Com o final aprovado, rode o `cover_pick.py`, renderize as 3 capas com as palavras do gancho e as
   prévias 3:4, copie para `~/Downloads/<slug>_capa_<n>_vNN.png` e deixe a pessoa escolher. A escolhida
   fica em `render.capa`.
8. Rode o `style_fingerprint.py` com o final aprovado e mostre a tabela. Uma diferença grande para as
   referências vira sugestão para o próximo vídeo, nunca mudança neste.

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
