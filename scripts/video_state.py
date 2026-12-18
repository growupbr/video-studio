import argparse
import json
import os
import sys
import tempfile
from pathlib import Path

STAGES = ["preparar", "cortes", "motion", "camera", "som", "render"]
STATUSES = {"pendente", "em_andamento", "aguardando_aprovacao", "concluido", "nao_precisa"}
DEPENDENT_BLOCKS = ["motions", "camera", "sfx", "render"]


def state_path(folder: Path) -> Path:
    return folder / "_CLAUDE" / "projeto.json"


def load_state(folder: Path) -> dict:
    path = state_path(folder)
    if not path.exists():
        sys.exit(f"sem estado: {path} não existe (rode --init <perfil>)")
    return json.loads(path.read_text(encoding="utf-8"))


def save_state(folder: Path, state: dict) -> None:
    path = state_path(folder)
    descriptor, temporary = tempfile.mkstemp(dir=path.parent, suffix=".tmp")
    with os.fdopen(descriptor, "w", encoding="utf-8") as handle:
        json.dump(state, handle, ensure_ascii=False, indent=2)
        handle.write("\n")
    os.replace(temporary, path)


def init_state(folder: Path, profile: str) -> None:
    path = state_path(folder)
    if path.exists():
        sys.exit(f"o estado já existe: {path}")
    path.parent.mkdir(parents=True, exist_ok=True)
    state = {
        "projeto": folder.name,
        "perfil": profile,
        "etapas": {stage: "pendente" for stage in STAGES},
        "pendencias": [],
    }
    save_state(folder, state)
    notebook = folder / "_CLAUDE" / "aprendizados.md"
    if not notebook.exists():
        notebook.write_text("# Aprendizados\n\n", encoding="utf-8")
    print(f"estado criado: {path}")


def alerts(state: dict) -> list[str]:
    cuts_version = state.get("cortes", {}).get("versao")
    found = []
    for block in DEPENDENT_BLOCKS:
        based_on = state.get(block, {}).get("cuts_version")
        if cuts_version is not None and based_on is not None and based_on != cuts_version:
            found.append(f"{block} foi feito sobre o corte v{based_on}; o corte atual é v{cuts_version}")
    return found


def open_learnings(folder: Path) -> int:
    notebook = folder / "_CLAUDE" / "aprendizados.md"
    if not notebook.exists():
        return 0
    return sum(1 for line in notebook.read_text(encoding="utf-8").splitlines() if line.startswith("- [ ]"))


def print_status(folder: Path, state: dict) -> None:
    print(f"projeto: {state.get('projeto')} · perfil: {state.get('perfil')}")
    for stage, status in state.get("etapas", {}).items():
        print(f"  {stage}: {status}")
    open_items = [item for item in state.get("pendencias", []) if not item.get("resolvida")]
    for item in open_items:
        print(f"  pendência {item['id']} ({item['etapa']}): {item['texto']}")
    for alert in alerts(state):
        print(f"  alerta: {alert}")
    print(f"  aprendizados abertos: {open_learnings(folder)}")


def summarize(value: object) -> str:
    if isinstance(value, list):
        return f"lista com {len(value)} itens"
    if isinstance(value, dict):
        return f"objeto com {len(value)} campos"
    return json.dumps(value, ensure_ascii=False)


def print_block(state: dict, block: str, as_json: bool) -> None:
    if block not in state:
        sys.exit(f"bloco inexistente: {block}")
    content = state[block]
    if as_json or not isinstance(content, dict):
        print(json.dumps(content, ensure_ascii=False, indent=2))
        return
    for key, value in content.items():
        print(f"  {key}: {summarize(value)}")


def find_item(node: object, item_id: str) -> object | None:
    if isinstance(node, dict):
        if node.get("id") == item_id:
            return node
        children = node.values()
    elif isinstance(node, list):
        children = node
    else:
        return None
    for child in children:
        found = find_item(child, item_id)
        if found is not None:
            return found
    return None


def parse_value(raw: str) -> object:
    try:
        return json.loads(raw)
    except json.JSONDecodeError:
        return raw


def set_field(state: dict, dotted_path: str, raw: str) -> None:
    keys = dotted_path.split(".")
    node = state
    for key in keys[:-1]:
        node = node.setdefault(key, {})
        if not isinstance(node, dict):
            sys.exit(f"{key} não é um objeto em {dotted_path}")
    node[keys[-1]] = parse_value(raw)


def set_stage(state: dict, assignment: str) -> None:
    stage, separator, status = assignment.partition("=")
    if not separator or stage not in STAGES:
        sys.exit(f"use --etapa <etapa>=<status>, com etapa em {STAGES}")
    if status not in STATUSES:
        sys.exit(f"status inválido: {status}; use um de {sorted(STATUSES)}")
    state["etapas"][stage] = status


def add_pending(state: dict, stage: str, text: str) -> str:
    pending = state.setdefault("pendencias", [])
    next_number = max((int(item["id"][1:]) for item in pending), default=0) + 1
    item_id = f"p{next_number:02d}"
    pending.append({"id": item_id, "etapa": stage, "texto": text, "resolvida": False})
    return item_id


def resolve_pending(state: dict, item_id: str) -> None:
    for item in state.get("pendencias", []):
        if item["id"] == item_id:
            item["resolvida"] = True
            return
    sys.exit(f"pendência inexistente: {item_id}")


def build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(description="Lê e muda _CLAUDE/projeto.json de um vídeo.")
    parser.add_argument("folder", type=Path)
    parser.add_argument("block", nargs="?", default="status")
    parser.add_argument("--json", action="store_true")
    parser.add_argument("--init", metavar="PERFIL")
    parser.add_argument("--item")
    parser.add_argument("--set", nargs=2, metavar=("CAMINHO", "VALOR"))
    parser.add_argument("--etapa")
    parser.add_argument("--pendencia", nargs=2, metavar=("ETAPA", "TEXTO"))
    parser.add_argument("--resolver")
    return parser


def main() -> None:
    args = build_parser().parse_args()
    folder = args.folder.resolve()
    if args.init:
        init_state(folder, args.init)
        return
    state = load_state(folder)
    if args.item:
        item = find_item(state, args.item)
        if item is None:
            sys.exit(f"item inexistente: {args.item}")
        print(json.dumps(item, ensure_ascii=False, indent=2))
        return
    changed = False
    if args.set:
        set_field(state, *args.set)
        changed = True
    if args.etapa:
        set_stage(state, args.etapa)
        changed = True
    if args.pendencia:
        print(f"pendência {add_pending(state, *args.pendencia)} anotada")
        changed = True
    if args.resolver:
        resolve_pending(state, args.resolver)
        changed = True
    if changed:
        save_state(folder, state)
        return
    if args.block == "status":
        print_status(folder, state)
    else:
        print_block(state, args.block, args.json)


if __name__ == "__main__":
    main()
