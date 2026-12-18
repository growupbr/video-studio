---
name: edit-camera
description: "Dá movimento de câmera ao apresentador no Remotion: alternância de planos nos cortes, aproximação lenta e punch nas ênfases, casados com a fala e com o motion. Use em /edit-camera, após a edit-motion, ou quando a pessoa pedir zoom, punch ou mais dinamismo."
---

# edit-camera

O movimento da câmera desenhado depois do motion pronto, aplicado como escala e posição do vídeo na
composição. Não mexe no texto da tela nem no som.

- **Lê:** `cortes` e `motions` aprovados, o perfil, o cache de rosto.
- **Escreve:** bloco `camera` (movimentos `cam01…`), `_CLAUDE/camera_vNN.json`,
  `_CLAUDE/analysis/faces_v01.json`, `_CLAUDE/renders/camera_vNN.mp4`.
- **Próximo passo:** `/edit-som`.

Se a `edit-motion` não estiver `concluido`, pare e sugira terminá-la.

## Ofício
- **Base por script.** O plano alterna entre aberto (100%) e fechado (o close do perfil), pelo lugar onde
  a câmera de fato terminou no corte anterior. O primeiro corte começa aberto, ou fechado se já entra sob
  cartão. Depois, o plano troca só se o anterior durou 40 quadros ou mais; senão segura (hold). Sob
  cartão, fecha e segura. Não reabre quando um cartão entra nos próximos 40 quadros. Punch só 8 quadros
  depois de uma troca de plano. Um corte com troca de menos de 5% gera aviso, e o hold não entra nessa
  conta.
- **Aproximação lenta** por baixo de tudo, numa camada própria; às vezes recua, como o perfil pede.
- **Punch** na palavra de ápice: entra acima e assenta em cerca de 0,3 s (`power2.out`). Variar a forma
  e não repetir em sequência.
- **Casar com o motion.** Quando um título ou cartão entra embaixo, o rosto sobe um pouco para não ficar
  atrás dele.
- **Cuidados, que pareceram bug quando aconteceram:**
  - nada de salto de escala no meio de um take visível;
  - todo movimento parte de onde a câmera está;
  - não inverter a direção no corte;
  - olhos a cerca de 35% da altura no plano fechado;
  - um movimento de escala por vez em cada camada;
  - nunca mostrar a borda do quadro.
- O rosto vem do detector YuNet do OpenCV, rodado no intermediário com amostragem, e o resultado fica em cache.
  Ele serve para enquadrar o close; a câmera não segue o rosto, como o perfil diz.
- Durante um `list_card` de tela cheia o vídeo não aparece: nenhum movimento ali.
- Cada movimento visível vira um evento com força e tempo para a `edit-som`.

## Perfil
- `perfis/<perfil>/estilo-camera.md`: close, aproximação, recuo, punch e se segue o rosto.

## Scripts
| Script | Faz | Armadilhas |
| --- | --- | --- |
| `.venv/bin/python scripts/detect_faces.py <_CLAUDE> --video media/<intermediário>` | YuNet no intermediário, uma amostra a cada poucos quadros, grava a caixa do rosto e os olhos | modelo em `models/` da pasta de ferramentas, baixado uma vez; roda no `.venv` (OpenCV); cache para não rodar de novo |
| `scripts/camera_plan.py <_CLAUDE> --cuts cuts_vNN.json --motion motion_vNN.json --faces analysis/faces_v01.json --out camera_vNN.json` | base mais os movimentos do rascunho, com escala e posição por quadro, avisos de conflito e eventos para o som | limitar o deslocamento pela margem; curva embutida em quadros densos; partir sempre do valor atual |
| `remotion/` (camada de câmera) | aplica escala e posição de `camera_vNN.json` ao vídeo | origem da transformação no centro; nunca escala menor que 100% |

## Passo a passo
1. Status e pendências.
2. Rode a detecção de rosto, se não houver cache.
3. Escreva o rascunho (`cam01…`): o quê, onde, duração, curva, de quanto a quanto.
4. Rode o `camera_plan.py` e leia os avisos.
5. Renderize o rascunho em 540×960, por trecho quando a pessoa pedir.

## Resumo no chat
Curto: quantos movimentos, onde estão os punches, os avisos e o caminho do render. Marque
`aguardando_aprovacao`.

## Revisão
Pelo id (`cam07 mais sutil`, `cam05 sai`, `no s014 sem punch`) ou pelo tempo. Ajustar só o citado,
gerar versão nova e anotar aprendizados.

## Aprovação
Marque `concluido`, diga quantos aprendizados ficaram anotados e sugira `/clear` e `/editar`.

## Regras comuns
Antes de começar, leia `.claude/skills/editar/regras-comuns.md`, uma vez por sessão.
