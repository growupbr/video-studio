# Video Studio

Um estúdio de vídeo que roda no Claude Code, na sua máquina e com a sua conta. Você entra com a
marca e o bruto (gravação, avatar clonado ou avatar criado por IA) e sai com o vídeo pronto: o
Claude pesquisa o público, escreve o roteiro, corta, anima, legenda e renderiza no Remotion.

## O que você precisa

- macOS 15 (Sequoia) ou mais novo, Windows x64 ou Linux com glibc 2.35 ou mais nova
- Claude Code, com um plano que o inclua
- Node 18 ou mais novo, Python 3.10 ou mais novo, ffmpeg, uv e git

## Instalação

1. Clone este repositório e entre na pasta.
2. Instale o que faltar. No macOS, com o Homebrew:

   ```bash
   brew install node python ffmpeg uv git
   ```

3. Instale as skills de fora, que ficam na sua conta do Claude Code e servem a qualquer projeto:

   ```bash
   git clone --depth 1 https://github.com/LeiteZ/fluxo-de-edicao ~/.claude/skills/fluxo-de-edicao
   npx -y skills@latest add remotion-dev/skills -g -y
   npx -y skills@latest add coreyhaines31/marketingskills -g
   ```

   Na última, marque `copywriting`, `ad-creative` e `copy-editing`.

4. Confira o ambiente:

   ```bash
   ./scripts/check-environment.sh
   ```

   Ele lista o que falta e como instalar, inclusive o `.venv/` da transcrição, o modelo de rosto em
   `models/` e o `npm ci` dentro de `remotion/`. Siga em frente quando ele disser que está tudo pronto.

## Primeiro uso

1. Copie `brands/_template/` para `brands/<sua-marca>/` e preencha o `brand.md`: produto, preço,
   voz, palavras proibidas, regras visuais e as provas com a fonte de cada uma. Se a marca vai
   postar Reels orgânico, preencha também a seção Orgânico. O Claude só escreve o que estiver no
   perfil.
2. Copie `perfis/_template/` para `perfis/<seu-perfil>/` e preencha o estilo de edição: identidade,
   motion, câmera, cortes e som. Passe as cores, as fontes e o filtro da `identidade.md` para
   `remotion/src/brand-identity.ts`; o kit vem com valores neutros.
3. Abra o Claude Code na pasta (`claude`) e rode `/editar` com o bruto do vídeo. O fluxo de edição
   já vem montado: preparar, cortes, motion, câmera, som e render, no Remotion. Para mudar o fluxo,
   rode `/fluxo-de-edicao` e diga o que quer adaptar.

## Anúncio pago ou Reels orgânico

Cada vídeo novo tem um destino, e o Claude pergunta qual é quando o pedido não diz. O destino
decide quem planeja, quem escreve e como o resultado é lido:

| Etapa | Anúncio pago | Reels orgânico |
| --- | --- | --- |
| Planejamento | `criativos-anuncio` | `reels-organico` |
| Roteiro | `copy-anuncios` | `reels-organico` |
| Edição | `/editar`, no Remotion | a mesma |
| Resultado | `analise-trafego`, por ROAS, CPA e vendas | `reels-organico`, por visualizações, salvamentos, compartilhamentos e DMs |

O destino fica gravado em `projects/<AAAA-MM-DD_nome>/project.json`. Um mesmo bruto pode virar um
anúncio e um Reels: são dois projetos, cada um com a sua chamada.

Imagem também tem destino. Cada combinação de destino e formato tem a sua skill:

| Destino × formato | Skill |
| --- | --- |
| Anúncio, vídeo | `criativos-anuncio` |
| Anúncio, estático | `criativo-estatico` |
| Orgânico, Reels | `reels-organico` |
| Orgânico, post ou carrossel | `criativo-estatico` |

Quando o pedido diz só "criativo", o Claude pergunta o destino e o formato.

### O primeiro anúncio

1. Peça: "planeja um anúncio pago de `<produto>` para `<marca>`".
2. Escolha um dos conceitos e peça o roteiro.
3. Grave, ou gere o avatar, e ponha o bruto em `projects/<AAAA-MM-DD_nome>/`.
4. Peça a edição. O vídeo sai renderizado em `_CLAUDE/`.
5. Depois que o anúncio rodar, mande o export do Gerenciador de Anúncios para a leitura.

### O primeiro estático

1. Confira em `brands/<marca>/brand.md` a seção "Visual" e as colunas de "Os produtos". O Claude
   para e aponta o campo que faltar.
2. Peça: "planeja estáticos de anúncio de `<produto>` para `<marca>`", ou "post orgânico" para o
   perfil.
3. Aprove os briefs. Só depois deles saem os prompts de imagem, um arquivo por proporção.
4. Ponha as fotos reais do produto em `projects/<AAAA-MM-DD>_<produto>-estatico/`. As imagens
   geradas ficam em `_CLAUDE/`; a que mudou o produto é descartada.
5. Depois de rodar, mande o export, ou os números do post, para a leitura.

### O primeiro Reels orgânico

1. Peça: "monta a pauta de Reels orgânico da semana para `<marca>`". Na primeira vez o Claude
   pergunta o nome da série e grava no perfil.
2. Escolha um assunto da pauta e peça o roteiro: gancho, os cinco blocos, capa, legenda e a
   mensagem da DM.
3. Grave, ou gere o avatar, e ponha o bruto em `projects/<AAAA-MM-DD_nome>/`.
4. Peça a edição. O vídeo sai renderizado em `_CLAUDE/`.
5. Depois de publicar, passe os números do post. Eles entram no histórico
   (`brands/<marca>/organic-posts.md`), e a leitura diz o que repetir e o que trocar.

O bruto de cada vídeo fica em `projects/`, fora do git. Nada do que você grava sai da sua máquina,
a não ser o que você mandar para o Claude ou para um gerador de avatar.

## Avatares

Os avatares clonados ou criados por IA saem dos geradores que você conectar ao seu Claude Code,
com a sua conta em cada um. Clone de voz ou de rosto só de quem autorizou o próprio clone.

## Licenças

- Este repositório: veja `LICENSE.md`. O uso é seu e da sua empresa; revender ou repassar não.
- Remotion: é grátis para pessoa física e para empresa de até 3 pessoas. Com 4 ou mais pessoas,
  a sua empresa precisa da Company License do Remotion: <https://www.remotion.dev/license>.
- `fluxo-de-edicao`, de Lucas Leite: MIT, instalada direto do repositório dele.
- Skills do Remotion e de copywriting: instaladas direto dos repositórios dos autores, nas
  licenças deles.
