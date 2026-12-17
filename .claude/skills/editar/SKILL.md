---
name: editar
description: "Ponto de entrada da edição de vídeo da pessoa: mostra onde o vídeo está (etapas, pendências, alertas, aprendizados anotados) e abre a skill da etapa certa. Também aplica os aprendizados (/editar aprendizados). Use em /editar, ao começar ou retomar um vídeo, depois de um /clear, ou quando a pessoa perguntar em que pé está o vídeo."
---

# editar

Fluxo: preparar → cortes → motion → câmera → som → render

Antes de tudo, leia `regras-comuns.md` (nesta pasta), uma vez por sessão.

## /editar
1. **Qual vídeo.**
   - Se a pessoa passou um bruto novo (um `.mov` ou `.mp4`), é um vídeo novo: abra a `edit-preparar`.
   - Se citou um projeto, use esse.
   - Se não disse nada, liste os projetos de `projects/` que têm `_CLAUDE/projeto.json` com alguma etapa
     ainda aberta e pergunte qual.
2. **Status.** Rode `.venv/bin/python scripts/video_state.py <pasta> status` e mostre de forma curta:
   etapas, o que foi feito por trecho, pendências, alertas e quantos aprendizados estão anotados.
3. **Próximo passo.** Diga qual é e pergunte se segue. Com o "sim", abra a skill da etapa e siga as
   instruções dela.
   - Etapa aguardando revisão: o próximo passo é continuar essa mesma etapa, nunca pular.
   - Pendência do gancho aberta: pergunte qual das três aberturas (A, B ou C) ficou e registre antes de
     seguir para o final.
   - Alerta de algo desatualizado (o corte mudou depois do motion): mostre primeiro e espere a decisão.
   - Se a pessoa pediu outra etapa ou um trecho ("sim, até 0:20"), abra essa etapa e passe o trecho.
4. **Uma etapa por vez.** Não encadeie etapas sozinho nem dê `/clear`: isso é sempre da pessoa.
5. **Modelo.** Lembre numa linha o modelo sugerido para a etapa. Trocar logo depois do `/clear` não
   custa nada.

| Etapa | Modelo | Esforço |
| --- | --- | --- |
| `/editar` | o mais leve | baixo |
| `edit-preparar`, `edit-render` | intermediário | médio |
| `edit-cortes`, `edit-motion`, `edit-camera` | o mais capaz | alto |
| `edit-som`, aplicar aprendizados | o mais capaz | médio |

## /editar aprendizados
Siga a seção 5 das regras comuns.

## Regras
- Esta skill não edita o vídeo nem roda scripts de etapa: isso é das skills de cada etapa.
- Nunca mover, renomear ou apagar o bruto nem os arquivos do projeto.
