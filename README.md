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

   Ele lista o que falta e como instalar. Siga em frente quando ele disser que está tudo pronto.

## Primeiro uso

1. Copie `brands/_template/` para `brands/<sua-marca>/` e preencha o `brand.md`: produto, preço,
   voz, palavras proibidas e regras visuais. O Claude só escreve o que estiver nele.
2. Abra o Claude Code na pasta (`claude`) e rode `/fluxo-de-edicao`. Ele entrevista você sobre o
   seu estilo e monta as etapas da edição neste repositório. Quando perguntar como você entrega o
   vídeo, responda "sem programa", com o Remotion como motor.
3. Para cada vídeo, peça pelo caminho do `AGENTS.md`: planejamento, roteiro, edição e, depois que
   ele rodar, a leitura do resultado.

O bruto de cada vídeo fica em `projects/<AAAA-MM-DD_nome>/`, fora do git. Nada do que você grava
sai da sua máquina, a não ser o que você mandar para o Claude ou para um gerador de avatar.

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
