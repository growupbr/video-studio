# Catálogo — <perfil>

Padrões que já funcionaram. Repertório, nunca obrigação. Vazio até o primeiro vídeo aprovado.

## Biblioteca de sfx

Fica em `sfx/`, uma pasta por função, fora do git. A lista completa (arquivo, título, duração) sai do
`scripts/sfx_library_index.py` em `sfx/INDICE.md`. Todo arquivo entra no vídeo copiado para
`_CLAUDE/assets/sfx/` do projeto, nunca apontando direto para a biblioteca.

| Fonte | Pastas | Arquivos | Licença | Conferida em |
| --- | --- | --- | --- | --- |

## Regras da escolha automática

O `sfx-rules.json` diz, por função, quais eventos chamam a função, a lista de sons (`pool`), o ganho em
dB e se o som pode repetir. Uma função sem nenhum som faz o `pick_sfx.py` parar; por isso o perfil novo
começa com `functions` vazio. Formato de uma função, como exemplo:

```json
"title_in": {
  "events": ["hook_title_in"],
  "pool": ["whoosh/<arquivo>.wav"],
  "gain_db": -10,
  "repeat_ok": false
}
```

Um som novo que funcionou entra na lista da função; um som recusado entra em `refused` e nunca volta.

### Já usados

| Arquivo | Vídeo | Onde | Por quê |
| --- | --- | --- | --- |
