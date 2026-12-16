#!/usr/bin/env bash
set -uo pipefail

missing=0

report_ok() { printf '  ok    %s\n' "$1"; }
report_fail() { printf '  falta %s\n' "$1"; missing=$((missing + 1)); }

require_command() {
  local command_name="$1" install_hint="$2"
  if command -v "$command_name" >/dev/null 2>&1; then
    report_ok "$command_name"
  else
    report_fail "$command_name ($install_hint)"
  fi
}

major_version_of() {
  printf '%s' "$1" | sed -E 's/^[^0-9]*([0-9]+).*/\1/'
}

require_minimum_major() {
  local label="$1" found_version="$2" minimum_major="$3" install_hint="$4"
  local found_major
  found_major="$(major_version_of "$found_version")"
  if [ -n "$found_major" ] && [ "$found_major" -ge "$minimum_major" ]; then
    report_ok "$label $found_version"
  else
    report_fail "$label $minimum_major ou mais nova, encontrada: ${found_version:-nenhuma} ($install_hint)"
  fi
}

require_skill() {
  local skill_name="$1" install_hint="$2"
  local project_root
  project_root="$(cd "$(dirname "$0")/.." && pwd)"
  if [ -f "$HOME/.claude/skills/$skill_name/SKILL.md" ] || [ -f "$project_root/.claude/skills/$skill_name/SKILL.md" ]; then
    report_ok "skill $skill_name"
  else
    report_fail "skill $skill_name ($install_hint)"
  fi
}

echo "Sistema"
if [ "$(uname -s)" = "Darwin" ]; then
  require_minimum_major "macOS" "$(sw_vers -productVersion)" 15 "o Remotion exige o macOS 15 Sequoia"
else
  report_ok "$(uname -s)"
fi

echo "Programas"
require_command claude "https://claude.com/claude-code"
require_command git "https://git-scm.com"
require_command ffmpeg "brew install ffmpeg"
require_command ffprobe "vem junto com o ffmpeg"
require_command uvx "brew install uv"
if command -v node >/dev/null 2>&1; then
  require_minimum_major "Node" "$(node --version)" 18 "https://nodejs.org"
else
  report_fail "node (https://nodejs.org)"
fi
require_command npx "vem junto com o Node"
if command -v python3 >/dev/null 2>&1; then
  python_minor="$(python3 -c 'import sys; print(sys.version_info[1])')"
  if [ "$(python3 -c 'import sys; print(sys.version_info[0])')" -eq 3 ] && [ "$python_minor" -ge 10 ]; then
    report_ok "Python $(python3 --version | cut -d' ' -f2)"
  else
    report_fail "Python 3.10 ou mais novo, encontrado: $(python3 --version 2>&1)"
  fi
else
  report_fail "python3 (brew install python)"
fi

echo "Skills"
require_skill fluxo-de-edicao "veja o README, passo 3"
require_skill remotion-best-practices "npx -y skills@latest add remotion-dev/skills -g -y"
require_skill copywriting "npx -y skills@latest add coreyhaines31/marketingskills -g"
require_skill ad-creative "npx -y skills@latest add coreyhaines31/marketingskills -g"
require_skill copy-editing "npx -y skills@latest add coreyhaines31/marketingskills -g"
require_skill criativos-anuncio "vem neste repositório"
require_skill copy-anuncios "vem neste repositório"
require_skill analise-trafego "vem neste repositório"
require_skill reels-organico "vem neste repositório"
require_skill criativo-estatico "vem neste repositório"

echo
if [ "$missing" -eq 0 ]; then
  echo "Tudo pronto. Abra o Claude Code nesta pasta e rode /fluxo-de-edicao."
  exit 0
fi
echo "Faltam $missing itens. Instale o que está marcado como falta e rode de novo."
exit 1
