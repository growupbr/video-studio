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
  `_CLAUDE/renders/motion_vNN.mp4`.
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
  ficam os botões.
- **Curvas por papel.** Entrada com desaceleração (`power3.out`), saída mais curta que a entrada com
  aceleração (`power2.in`), punch que assenta em cerca de 0,3 s (`power2.out`). Nada para seco.
- **Movimento secundário** só na periferia; nunca atravessa o rosto.
- **Título do gancho.** Mostra a fala inteira do gancho, uma parte por vez, cada uma no tempo da sua
  palavra. Nenhum trecho falado fica sem texto entre duas partes. Sai antes da segunda ideia.
- **Cartão da chamada.** Entra na palavra-chave e fica até o fim.
- **Lista lida fora da câmera.** Quando quem fala lê uma lista olhando para outro lugar, o trecho vira cartão
  de tela cheia (`list_card`, fundo da identidade, sem o vídeo por baixo), com cada item entrando quando
  é dito e a legenda escondida. O cartão cobre o trecho inteiro da leitura.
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
- `perfis/<perfil>/estilo-motion.md`: quadros de entrada e saída, posição e tamanho da legenda, título em
  duas camadas, cartão no canto.
- `brands/<marca>/brand.md`: palavras proibidas e o que nunca usar.

## Scripts
| Script | Faz | Armadilhas |
| --- | --- | --- |
| `scripts/caption_blocks.py <_CLAUDE> --cuts cuts_vNN.json --items motion_items_vNN.json --keywords <palavra do CTA> --emphasis <palavras de peso> --out motion_vNN.json` | agrupa as palavras dos segmentos em blocos de 2 a 3, já no tempo da sequência, e marca palavra-chave e palavra de peso | não quebrar entre artigo e nome; respeitar o tempo mínimo de leitura; tempos vindos do corte aprovado |
| `remotion/` (legenda, `hook_title`, `list_card`, `cta`) | lê `motion_vNN.json` e anima por `interpolate` e `Easing` | fontes por `@remotion/google-fonts`, carregadas antes do primeiro quadro; título com `nowrap`; tudo derivado de `useCurrentFrame`, nunca de CSS animation |

## Passo a passo
1. Status e pendências.
2. Escreva o plano (`mo01…`) e mostre à pessoa em lista curta. Espere o "sim".
3. Gere os blocos de legenda e o `motion_vNN.json`.
4. Construa os componentes que faltarem no `remotion/`.
5. Renderize o rascunho em 540×960 com o corte e o motion. **Primeira vez:** um trecho de 5 s com o
   gancho antes do vídeo inteiro.

## Resumo no chat
Curto: quantos itens, o que cada ênfase destaca e o caminho do render. Marque `aguardando_aprovacao`.

## Revisão
Pelo id (`mo03 mais lento`, `mo05 sai`) ou pelo tempo. Ajustar só o citado, gerar versão nova e anotar
aprendizados.

## Aprovação
Marque `concluido`, diga quantos aprendizados ficaram anotados e sugira `/clear` e `/editar`.

## Regras comuns
Antes de começar, leia `.claude/skills/editar/regras-comuns.md`, uma vez por sessão.
