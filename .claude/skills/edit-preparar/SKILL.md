---
name: edit-preparar
description: "Abre um vídeo novo e prepara o bruto: projeto, estado, intermediário com a cor corrigida, áudio, transcrição com tempo por palavra, notas de edição faladas e mapa dos takes. Use em /edit-preparar, ou quando a pessoa entregar um bruto novo para editar."
---

# edit-preparar

Transforma o bruto num projeto pronto para cortar. Não corta nada: só mede, transcreve e organiza.

- **Lê:** o bruto (só leitura), `brands/<marca>/brand.md`, `perfis/<perfil>/`.
- **Escreve:** `project.json`, `_CLAUDE/projeto.json` (blocos `midia`, `transcricao`, `notas_edicao`,
  `takes`), `_CLAUDE/media/`, `_CLAUDE/transcript_v01.json`, `_CLAUDE/aprendizados.md`.
- **Próximo passo:** `/edit-cortes`.

## Ofício
- **Abrir o projeto.** A pasta é `projects/<AAAA-MM-DD>_<slug>/`, com a data do dia. O `project.json`
  segue o modelo do `AGENTS.md`, com `raw` apontando para o bruto onde ele está. Destino, série e
  chamada vêm do pedido; se faltar o destino, pergunte se é anúncio ou orgânico.
- **Mídia.** Medir com `ffprobe`: codec, resolução, fps, duração, faixas de áudio e a cor
  (`color_transfer`). Um bruto em HEVC 4K ganha um intermediário H.264 de 1440×2560, no mesmo fps, em
  `_CLAUDE/media/source_1440_vNN.mp4`. Ele serve ao rascunho e ao final: é maior que a saída de 1080, e
  o navegador do Remotion não decodifica o HEVC 4K.
- **Cor do iPhone.** Bruto com `color_transfer=arib-std-b67` é HDR HLG. Convertido sem tone mapping, sai
  branco estourado e desbotado (o filtro `colorspace` trata HLG como gama SDR). O certo é o VideoToolbox:
  `-hwaccel videotoolbox -hwaccel_output_format videotoolbox_vld` e
  `scale_vt=w=1440:h=2560:color_matrix=bt709:color_primaries=bt709:color_transfer=bt709`, depois
  `hwdownload,format=p010le,format=yuv420p`, com as tags bt709 na saída. Conferir um quadro antes de seguir.
- **Áudio.** Escolher a faixa da voz (a estéreo, quando houver outra de vários canais) e extrair um WAV
  mono de 16 kHz para a transcrição.
- **Transcrição.** WhisperX local, mantendo as hesitações, com alinhamento por palavra. O alinhador às
  vezes estica a última palavra de uma frase até a próxima fala: o que passa de 1,2 s é limitado na
  leitura, não na transcrição.
- **Notas faladas.** A pessoa marca com "nota de edição" … "fim da nota". O trecho sai do vídeo e vira
  instrução em `notas_edicao`, com a interpretação escrita para a pessoa confirmar.
- **Takes.** Ler a transcrição por frase e agrupar as tentativas da mesma ideia. Um retake costuma vir
  depois de uma pausa longa, com as mesmas primeiras palavras. Isso só vira mapa aqui; a escolha é da
  `edit-cortes`.
- As lacunas da transcrição se conferem no áudio: silêncio total é pausa entre tentativas, e fala baixa
  pode ser palavra perdida.

## Perfil
- `perfis/<perfil>/estilo-cortes.md`: o que conta como nota falada e como hesitação.

## Scripts
| Script | Faz | Armadilhas |
| --- | --- | --- |
| `.venv/bin/python scripts/transcribe.py <wav> <saida.json> --brand brands/<marca>/brand.md` | WhisperX large-v3 em CPU, int8, alinhado em PT, com a seção `## Vocabulário` da marca como dica (`initial_prompt` e `hotwords`) | recusa sobrescrever a saída; em CPU leva minutos por minuto de bruto, conforme a máquina; a conexão com o Hugging Face pode cair e o retry resolve |
| `scripts/video_state.py <pasta do projeto> [--set bloco json] [--etapa nome=status]` | lê e muda `_CLAUDE/projeto.json` (seção 2 das regras comuns) | gravar por arquivo temporário e troca, para não corromper o estado |
| intermediário e áudio | `ffmpeg` direto, sem script | não tocar no bruto; `-map` explícito na faixa da voz; tone mapping no HLG |

Um script que faltar nasce no primeiro vídeo que precisar dele, testado e guardado em `scripts/`.

## Passo a passo
1. Se o projeto já existe, rode o status e continue do que falta.
2. Crie a pasta, o `project.json`, o estado e o caderno vazio.
3. Meça a mídia, gere o intermediário e o WAV (em segundo plano, quando o bruto for longo).
4. Transcreva em segundo plano. A espera não gasta limite.
5. Leia a transcrição por frase e escreva as notas faladas e o mapa de takes.

## Resumo no chat
Curto: duração, quantas frases, as notas faladas com a interpretação, os grupos de takes e o que parece
retake. Marque a etapa como `aguardando_aprovacao`.

## Revisão
A pessoa corrige a interpretação de uma nota ou de um take. Ajustar só o que ela citou e anotar
aprendizados no caderno.

## Aprovação
Marque `concluido`, diga quantos aprendizados ficaram anotados e sugira `/clear` e `/editar`.

## Regras comuns
Antes de começar, leia `.claude/skills/editar/regras-comuns.md`, uma vez por sessão.
