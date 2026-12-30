---
name: edit-som
description: "Trata o som do vídeo no Remotion: voz nivelada na loudness do perfil e efeitos leves alinhados ao que se vê, sem música salvo pedido. Use em /edit-som, após a edit-camera, ou quando a pessoa pedir som, volume, whoosh ou música."
---

# edit-som

O som entra por último, sobre corte, motion e câmera travados. Nivela a voz e decide onde entra efeito,
qual e em que nível. Música só quando o perfil ou a pessoa pedirem.

- **Lê:** `cortes`, `motions` e `camera` aprovados, os eventos da câmera, o perfil e o catálogo.
- **Escreve:** bloco `sfx` (itens `sfx01…`), `_CLAUDE/sound_vNN.json`, `_CLAUDE/renders/som_vNN.mp4`.
- **Próximo passo:** `/edit-render`.

Se a `edit-camera` não estiver `concluido`, pare e sugira terminá-la.

## Ofício
- **Voz.** Medir a loudness da voz do corte e calcular o ganho até o alvo do perfil. O teto de pico
  evita distorção. O ganho entra na composição, não num WAV novo:
  `voice.gain_db` do `sound_vNN.json` vira o `volume` linear do `Video`. Quando o pico limita o ganho, a voz
  fica abaixo do alvo; o Instagram normaliza no app, então não se aplica limitador fora do Remotion.
- **Eventos.** Um script junta no tempo da sequência os cortes, os movimentos da câmera, as entradas e
  saídas do motion, a entrada de cada ícone de destaque (`accent_in`) e de cada ícone preso a uma palavra
  da legenda (`word_icon`), cada um com id estável e a palavra dita naquele instante.
- **Sincronia.** Todo sfx tem o pico no quadro de um evento visual. O `align_sfx.py` leva cada âncora ao
  evento visual mais próximo dentro da tolerância (o corte seco nunca é alvo) e adianta o início pelo pico
  do arquivo; o sfx sem evento por perto fica onde está e sai num aviso. Serve tanto depois do
  `pick_sfx.py` quanto para sfx escolhidos à mão, sem trocar nenhum arquivo.
- **Som segue o que se vê.** Um protagonista por evento. O pico do whoosh cai no evento, então o som
  começa antes. Sem som em todo corte: só nas entradas que o perfil pede.
- **Som por função.** Cada evento que pede som tem uma função (entrada de título, entrada de B-roll, item
  de lista, frase de impacto, subida). O `perfis/<perfil>/sfx-rules.json` diz, por função, quais eventos
  a disparam, a lista de arquivos em ordem de preferência e o ganho. Frase de impacto e subida não vêm do
  motion: entram como deixa manual, no quadro da palavra.
- **Recusados.** Um som que a pessoa recusou vai para `refused` nas regras e nunca mais volta; o script
  falha se uma lista ainda o tiver.
- **Não repetir** o mesmo arquivo em 20 s de tela (contados já na velocidade do render). A exceção é o
  ritmo de lista (`repeat_ok`), em que o mesmo pop em cada item é o próprio efeito.
- **Nível.** O sfx fica de 8 a 14 dB abaixo do mix no instante em que toca: whoosh −10/−11 dB de ganho,
  pop −11, impacto −17/−18 (o grave soa mais alto do que mede). Conferir com o `sfx_level_diff.py`, que
  compara o render sem e com sfx. Nada mais alto que a voz.
- **Subida (riser).** Um swell curto de 2 a 3 s antes da virada ou do CTA, terminando na palavra; no
  máximo um por vídeo.
- **Licença.** Só entra som com a licença registrada no catálogo. Sem som licenciado, a etapa entrega a
  voz tratada e aponta o que falta no catálogo.

## Perfil
- `perfis/<perfil>/estilo-som.md`: alvo da voz, onde entra sfx, quanto abaixo da voz, música.
- `perfis/<perfil>/catalogo.md`: os sons disponíveis, com arquivo e licença.

## Scripts
| Script | Faz | Armadilhas |
| --- | --- | --- |
| `scripts/sound_events.py <_CLAUDE> --cuts cuts_vNN.json --motion motion_vNN.json --camera camera_vNN.json --target -16 --out sound_vNN.json` | junta os eventos e mede a loudness da voz (`ffmpeg ebur128` no áudio do corte) | tempos na sequência, vindos do corte aprovado; ids estáveis entre rodadas |
| `scripts/pick_sfx.py <_CLAUDE> --sound sound_vNN.json --profile perfis/<perfil> --broll broll_vNN.json --speed 1.1 --cue 120:impact:Pronto. --out sound_vNN.json` | escolhe o som de cada evento pela função, copia o arquivo para `_CLAUDE/assets/sfx/` e alinha o pico na deixa | lê o fps do corte; pula e avisa quando a função não tem som livre; um som por quadro |
| `scripts/align_sfx.py <_CLAUDE> --sound sound_vNN.json --motion motion_vNN.json --camera camera_vNN.json --tolerance 3 --out sound_vNN.json` | prende o pico de cada sfx ao evento visual mais próximo e grava o evento no efeito | os planos precisam ter o mesmo corte; no empate fica o evento mais cedo; não sobrescreve |
| `scripts/sfx_peaks.py <arquivos>` | duração, quadro do pico e loudness de cada sfx | o pico define o `start_frame`; som sem áudio falha |
| `scripts/sfx_level_diff.py <sem_sfx.mp4> <com_sfx.mp4> <quadros> --fps 24` | quantos dB o sfx ficou abaixo do mix em cada deixa | os dois renders precisam ter o mesmo corte |
| `scripts/sfx_library_index.py perfis/<perfil>/sfx --manifest <manifest.json>` | regrava o `sfx/INDICE.md` da biblioteca | só depois de baixar som novo |
| `remotion/` (`sound-plan.ts` e camada de áudio) | ganho da voz no `volume` do `Video`; sfx em `Audio` com dB convertido para linear, início antecipado pelo pico | volume derivado do quadro; o som não passa do fim do vídeo |

## Passo a passo
1. Status e pendências.
2. Rode o `sound_events.py`.
3. Rode o `pick_sfx.py` com o B-roll, a velocidade e uma `--cue` por frase de impacto ou subida. Leia
   os avisos de som pulado.
4. Rode o `align_sfx.py`. Cada aviso de sfx sem evento visual vira decisão: mover a deixa, tirar o som
   ou aceitar.
5. Renderize o rascunho. Se o pico passar do teto, baixe `voice.gain_db` em 0,3 dB numa versão nova.

## Resumo no chat
Curto: loudness antes e depois, quantos sons e onde, o que falta no catálogo e o caminho do render.
Marque `aguardando_aprovacao`.

## Revisão
Pelo id (`sfx03 mais baixo`, `sfx05 sai`) ou pelo tempo. Ajustar só o citado, gerar versão nova e anotar
aprendizados.

## Aprovação
Marque `concluido`, diga quantos aprendizados ficaram anotados e sugira `/clear` e `/editar`.

## Regras comuns
Antes de começar, leia `.claude/skills/editar/regras-comuns.md`, uma vez por sessão.
