---
name: edit-cortes
description: "Escolhe os takes, tira erros, hesitações e pausas e entrega a prévia leve dos cortes renderizada pelo Remotion. Use em /edit-cortes, após a edit-preparar, ou quando a pessoa pedir para cortar, encurtar ou trocar um take."
---

# edit-cortes

Monta o primeiro corte: a história contada pelos melhores takes, no ritmo do perfil. Entrega uma prévia
leve, sem motion, câmera nem som. É a primeira revisão da pessoa.

- **Lê:** `transcricao`, `notas_edicao`, `takes`, `project.json` (destino e chamada), o perfil.
- **Escreve:** bloco `cortes` (versão e segmentos `s001…` no tempo do bruto), `marcadores`,
  `_CLAUDE/cuts_vNN.json`, `_CLAUDE/renders/cortes_vNN.mp4`.
- **Próximo passo:** `/edit-motion`.

Se a `edit-preparar` não estiver `concluido`, pare e sugira terminá-la.

## Ofício
- **A história primeiro.** Gancho nos primeiros segundos, uma ideia por frase, chamada no fim. No
  orgânico, a palavra-chave do CTA é a `call` do `project.json`; no anúncio, a chamada do anúncio. As
  duas nunca se misturam.
- **Take.** Entre tentativas da mesma ideia fica a mais limpa e com mais energia, quase sempre a última.
  Frase que repete o gancho ou a lista sai.
- **Sempre sai:** nota falada, take interrompido, CTA incompleto, lacunas entre tentativas.
- **Hesitação sai.** Na dúvida, não corta: marca (`m001`) e pergunta.
- **Pausas.** Pausa interna acima do ar do perfil cai para o ar do perfil. Pausa que dá peso a uma
  palavra pode ficar: marcar.
- **Bordas.** Cada borda parte do tempo da palavra e é ajustada pela energia do áudio, procurando o
  vale mais próximo, com a folga do perfil antes e depois, e arredondada para frame numa função só. Um
  corte no meio de um som gera estalo.
- **Fim da última palavra.** O alinhador estica a última palavra da frase por cima do silêncio que vem
  depois. O `cut_plan.py` recua esse fim até a última janela com voz (acima de −40 dBFS); sem isso, a
  pausa com o olhar desviado entra no corte.
- **Cauda do CTA.** Se depois da última palavra quem fala fica olhando para a câmera, o último trecho estica
  cerca de 1,5 s para segurar o cartão da chamada.
- **Duração.** O alvo é o do perfil. Passou do alvo, a prévia mostra o que mais pode sair.
- **Ritmo.** Depois do corte, o `pace_report.py` mede as palavras por segundo na tela, aponta as
  janelas de 5 s abaixo de 80% do alvo e as pausas acima do ar do perfil, e sugere a velocidade do
  vídeo dentro da faixa do perfil. Trecho lento se resolve primeiro no corte; a velocidade vem por
  cima, com `preservePitch`, e passa a valer em todas as prévias e no final (prop `speed`).

## Perfil
- `perfis/<perfil>/estilo-cortes.md`: duração alvo, ar entre frases, folga, regra da dúvida, palavras
  por segundo alvo e faixa de velocidade.

## Scripts
| Script | Faz | Armadilhas |
| --- | --- | --- |
| `scripts/cut_plan.py <_CLAUDE> --segments 0,6,7 --video media/<intermediário> --fps 24 --out cuts_vNN.json` | da lista de segmentos escolhidos gera `cuts_vNN.json` com bordas ajustadas pela energia, pausas internas apertadas e duração total | palavra esticada pelo alinhador (limitar a 1,2 s); arredondar para frame uma vez só; não sobrescrever |
| `scripts/pace_report.py <_CLAUDE> --cuts cuts_vNN.json --target-wps <alvo> --max-air <ar máximo> --speed-range <mín> <máx>` | palavras/s na tela, janelas lentas, pausas longas e a velocidade sugerida, com os valores do perfil | a pausa conta só o que passa do ar mais a folga das bordas; a sugestão é arredondada a 0,05 e presa na faixa |
| `remotion/` (composição `Edit`) | lê `cuts_vNN.json` e emenda os trechos do intermediário | `Video` de `@remotion/media` com `trimBefore` por trecho, em frames do fps do bruto; áudio sem clique na emenda; props `cutsFile`, `motionFile`, `cameraFile`, `soundFile`, `brollFile` (os que ainda não existem vão `null`) e `speed` e `--public-dir` na `_CLAUDE` |

Um script que faltar nasce no primeiro vídeo que precisar dele, testado e guardado em `scripts/`.

## Passo a passo
1. Status e pendências desta etapa.
2. Leia a transcrição por frase e as notas. Escreva a seleção como lista de segmentos com o motivo de
   cada saída.
3. Rode o `cut_plan.py`, que gera `cuts_vNN.json`.
4. Rode o `pace_report.py`. Trecho lento ou pausa longa que sobrou volta para o corte; a velocidade
   sugerida vai para `cortes.velocidade` no estado.
5. Renderize a prévia leve em 540×960 em `_CLAUDE/renders/cortes_vNN.mp4`, de dentro de `remotion/`:
   `npx remotion render Edit <saida> --scale=0.5 --public-dir=<_CLAUDE> --props='{"cutsFile":"cuts_vNN.json","motionFile":null,"cameraFile":null,"soundFile":null,"brollFile":null,"cuts":null,"motion":null,"camera":null,"sound":null,"broll":null,"speed":<velocidade>}'`.
6. **Primeira vez de todas:** antes do vídeo inteiro, renderize 5 s com duas emendas para a pessoa
   conferir som e imagem na emenda. Só depois siga.

## Resumo no chat
Curto: duração (no corte e na velocidade sugerida), palavras/s, o que saiu e por quê (uma linha por grupo), os marcadores de dúvida e o caminho da
prévia. Marque `aguardando_aprovacao`.

## Revisão
A pessoa pede pelo tempo da prévia ou pelo segmento (`s004 sai`, `em 0:12 aperta`). Ajustar só o que foi
citado, gerar versão nova (`cuts_v02`, `cortes_v02.mp4`) e anotar aprendizados.

## Aprovação
Marque `concluido`, diga quantos aprendizados ficaram anotados e sugira `/clear` e `/editar`. Se o corte
mudar depois de o motion começar, a `edit-motion` recebe um alerta.

## Regras comuns
Antes de começar, leia `.claude/skills/editar/regras-comuns.md`, uma vez por sessão.
