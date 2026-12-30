# Regras comuns das skills edit-*

Todas as skills de edição leem este arquivo uma vez por sessão. Uma regra geral que mudar muda aqui,
nunca em cada skill.

- **Ferramentas:** a raiz deste repositório. Os scripts ficam em `scripts/`, o Python do ambiente em
  `.venv/bin/python`, e o projeto Remotion compartilhado entre os vídeos em `remotion/`.
- **Vídeo:** `projects/<AAAA-MM-DD_nome>/`. O `project.json` da raiz é o do estúdio: destino, marca e
  chamada. O estado da edição fica em `_CLAUDE/projeto.json`.
- **Perfil:** `perfis/<perfil>/`. O nome do perfil vem do estado do vídeo.
- **Marca:** `brands/<marca>/brand.md`. O que não está nele não entra no vídeo.
- **Entrega:** o Remotion renderiza o vídeo pronto e não há programa de edição. A pessoa revisa
  assistindo e pede ajuste pelo chat, pelo tempo do vídeo ou pelo id (`s004`, `mo02`, `cam07`,
  `sfx03`).

## 1. Conversa e segurança
- Falar com a pessoa em português, de forma curta.
- O bruto nunca é movido, renomeado nem apagado, e pode ficar fora do repositório, por exemplo em
  Downloads. O caminho dele fica em `project.json` → `raw`.
- Tudo o que o Claude gera fica em `_CLAUDE/`. Um arquivo já entregue nunca é sobrescrito: sai em versão
  nova (`_v02`).
- Quando algo precisar ser apagado, o arquivo vai para `_CLAUDE/_descartar/` e a pessoa apaga depois.
- Nenhum depoimento, número, resultado ou cliente inventado na tela.
- Música e sfx só com a licença registrada em `perfis/<perfil>/catalogo.md`.

## 2. Estado do vídeo sem ler inteiro
O estado se lê e se muda sempre pelo `scripts/video_state.py`:
- `video_state.py <pasta> status` mostra onde o vídeo está;
- `video_state.py <pasta> <bloco>` mostra o resumo de um bloco, e `--json` mostra o bloco inteiro;
- `--item <id>` mostra um item;
- `--set <caminho> <valor>` muda um campo solto;
- `--etapa <etapa>=<status>` muda o status de uma etapa;
- `--pendencia <etapa> "<texto>"` anota uma pendência, e `--resolver <id>` resolve.

Os blocos inteiros são gravados pelos scripts de cada etapa. Os status possíveis são `pendente`,
`em_andamento`, `aguardando_aprovacao`, `concluido` e `nao_precisa`. Tempos de corte e marcadores ficam
no tempo do bruto, não no da sequência, para sobreviver a um corte novo.

## 3. Caderno de aprendizados (`_CLAUDE/aprendizados.md`)
Anotar na hora, durante a revisão de qualquer etapa, toda correção, elogio ou preferência que vale para
outros vídeos:
- "zoom mais sutil" ou "esse som ficou ótimo" **entram**;
- "tira essa frase" **não entra**, porque vale só para este vídeo;
- na dúvida, entra com "(talvez só deste vídeo)".

O formato é `- [ ] <etapa> · <o que foi pedido, com contexto> · <dd/mm>`. Depois de aplicado vira
`- [x] … → <onde entrou>`; se era só daquele vídeo, `- [-] …`. Nenhuma linha se apaga. Anotar não é
mudar: as skills só mudam quando a pessoa pede (seção 5).

## 4. Trechos, ponto salvo e fechar uma etapa
- Cortes e motion olham o vídeo inteiro. Câmera, som e render podem ir por trecho, escolhido na hora
  ("até 0:20", "o gancho"). Um item pertence ao trecho em que começa, e cada trecho lê o que os
  anteriores fizeram.
- **Ponto salvo:** o trecho ou a etapa terminou, as revisões foram aplicadas e o render foi gerado. Só
  então a skill sugere `/clear` e `/editar`.
- **Pendência:** um pedido ainda não aplicado é anotado na hora pelo script de estado e aparece no
  status.
- **Fechar a etapa** (aprovada inteira): marcar `concluido`, dizer quantos aprendizados ficaram anotados
  e sugerir `/clear` e `/editar`.
- Quando uma etapa travada muda depois (o corte muda depois do motion), a etapa seguinte avisa o que
  precisa ser refeito antes de seguir.

## 5. Aplicar os aprendizados (quando a pessoa pedir)
1. Ler as linhas `- [ ]` do caderno.
2. Propor onde cada uma entra: o gosto vai para o perfil (`estilo-*.md`, `identidade.md`,
   `catalogo.md`); o ofício, que vale para qualquer vídeo, vai para a skill da etapa; o que vale para
   todas as etapas vai para este arquivo.
3. A pessoa filtra. Gravar só o aprovado, mostrando antes o texto das mudanças maiores, e marcar cada
   linha.
4. Uma melhoria de ofício também serve ao kit comercial, mas sobe por lá, sem fato da marca. Daqui,
   nada sobe.

## 6. Remotion
- Antes de escrever código Remotion, carregar a skill `remotion-best-practices` e conferir a API no
  Context7. O que se lembra da API é hipótese.
- Uma composição só (`remotion/`) lê o plano do vídeo de um JSON em `_CLAUDE/` e nada fica fixo no
  código. O código é TypeScript, sem comentários, com nomes em inglês.
- O rascunho sai em resolução menor e o render final em 1080×1920, no fps do bruto.
- O render roda em segundo plano, e a espera não gasta limite.
- **Determinismo:** o mesmo plano dá o mesmo vídeo, quadro a quadro. Por isso o
  `remotion.config.ts` fixa o OpenGL em `swangle`, por software: na GPU o Chrome rasteriza texto,
  sombra e `filter` com variação entre execuções. Custa um render de 2 a 3 vezes mais lento. Tudo o
  que muda a imagem vem do plano e do `frame`, nunca de `Math.random`, `Date` ou do tempo do relógio.
  Para conferir que dois renders têm a mesma imagem, compare só o vídeo:
  `ffmpeg -v error -i <render> -map 0:v -f md5 -`. O `motion_review.py same` compara o arquivo
  inteiro, que muda quando só os metadados mudam.
- **Zona segura:** texto e elemento ficam dentro do `safeZone` de `brand-style.ts`, longe da barra do
  topo, da legenda do app embaixo e dos botões à direita.
- **Zonas ocupadas:** o rosto, com 15% de margem, e a faixa da legenda. O cartão é posicionado pelo
  `placeItems`, e o ícone solto pelo `placeAccents`. Nenhum elemento cobre o rosto nem a legenda. A
  única exceção é o `icon` preso a uma palavra da legenda, que existe para dar foco a ela.
