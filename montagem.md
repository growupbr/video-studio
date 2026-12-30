# Montagem do fluxo de edição

Fase atual: 7, fluxo pronto · Este arquivo vem com o kit. A `/fluxo-de-edicao` lê e atualiza o arquivo
quando a pessoa quiser adaptar o fluxo.

## Ambiente
- Preencha na primeira vez: sistema, Python, FFmpeg, Node.js e placa de vídeo.
- O `./scripts/check-environment.sh` confere tudo e diz como instalar o que falta: o `.venv/` com
  WhisperX e OpenCV, o modelo YuNet em `models/` e as dependências do `remotion/`.

## Decisões padrão do kit
- Revisão: vídeo pronto, renderizado pelo Remotion; ajuste pedido pelo chat.
- Tipo e formato: apresentador falando para a câmera, vertical 9:16, entrega em 1080×1920 no fps do
  bruto.
- Pastas: projeto em `projects/AAAA-MM-DD_nome/` com `_CLAUDE/`; o bruto fica onde está, sem mover;
  as ferramentas ficam neste repositório.
- Transcrição: WhisperX local, com tempo por palavra e mantendo as hesitações.
- Notas faladas: "nota de edição" … "fim da nota".
- Cortes: ritmo apertado; hesitação sai; na dúvida não corta e marca.
- Animação: legenda curta, título do gancho, ênfases, lista em tela cheia, organograma, telas de
  demonstração (navegador, terminal, chat e cartão) alternando com o rosto, B-roll em tela dividida ou
  cheia e cartão da chamada, tudo no Remotion. Nada passa sem 3 rodadas de crítica com nota.
- Câmera: alternância de planos nos cortes, aproximação lenta e punch nas ênfases.
- Som: voz nivelada e sfx leve, só com a licença registrada no catálogo do perfil.
- Nomes: prefixo `edit-`; skill mestra `/editar`.

## Perfil
- `perfis/_template/`: copie para `perfis/<perfil>/` e preencha. Os valores de cor, fonte e filtro de
  `identidade.md` vão para `remotion/src/brand-identity.ts`.

## Fluxo
Skills em `.claude/skills/` deste repositório.
1. `/editar`: skill mestra, mostra o estado e abre a etapa
2. `edit-preparar`: projeto, intermediário leve, áudio, transcrição, notas faladas e takes
3. `edit-cortes`: takes, pausas e prévia leve no Remotion
4. `edit-motion`: legenda, título do gancho, ênfases, listas, organograma, telas de demonstração,
   B-roll e cartão da chamada, com a revisão em rodadas
5. `edit-camera`: alternância de planos, aproximação lenta e punch
6. `edit-som`: voz nivelada e sfx com licença
7. `edit-render`: final 1080×1920 no fps do bruto, com a conferência automática

## Scripts
Em `scripts/`, com testes ao lado (`test_*.py`): `transcribe.py`, `video_state.py`, `cut_plan.py`,
`audio_energy.py`, `seam_check.py`, `vocabulary.py`, `caption_blocks.py`, `motion_review.py`,
`detect_faces.py`, `camera_plan.py`, `sound_events.py`, `pick_sfx.py`, `align_sfx.py`, `sfx_peaks.py`,
`sfx_level_diff.py`, `sfx_library_index.py`, `pace_report.py`, `retention_checks.py`,
`check_render.py`, `cover_score.py`, `cover_pick.py`, `style_metrics.py` e `style_fingerprint.py`.

## Próximo passo
Preencher o perfil e editar o primeiro vídeo com `/editar`.
