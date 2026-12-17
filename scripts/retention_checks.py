HOOK_LIMIT_SECONDS = 1.5
STATIC_LIMIT_SECONDS = 4.0
HOOK_KIND = "hook_title"


def hook_start_seconds(motion: dict, fps: float, speed: float) -> float | None:
    hooks = [item for item in motion["items"] if item["kind"] == HOOK_KIND]
    if not hooks:
        return None
    first_part = min(part["start_frame"] for part in hooks[0]["parts"])
    return first_part / fps / speed


def visual_change_frames(cuts: dict, motion: dict, camera: dict | None, broll: dict | None) -> list[int]:
    frames = {clip["start_frame"] for clip in cuts["clips"]}
    for item in motion["items"]:
        frames.update((item["start_frame"], item["end_frame"]))
        frames.update(part["start_frame"] for part in item.get("parts", []))
    if camera is not None:
        frames.update(move["start_frame"] for move in camera["moves"])
    if broll is not None:
        for item in broll["items"]:
            frames.update((item["start_frame"], item["end_frame"]))
    return sorted(frames)


def longest_static_stretch(change_frames: list[int], duration_frames: int) -> tuple[int, int]:
    boundaries = [frame for frame in change_frames if 0 <= frame < duration_frames]
    boundaries = sorted({0, *boundaries, duration_frames})
    stretches = zip(boundaries, boundaries[1:])
    return max(stretches, key=lambda stretch: stretch[1] - stretch[0])


def retention_report(
    cuts: dict,
    motion: dict,
    camera: dict | None,
    broll: dict | None,
    speed: float,
    first_frame_black: bool,
) -> tuple[list[str], list[str]]:
    fps = cuts["fps"]
    lines: list[str] = []
    alerts: list[str] = []

    hook = hook_start_seconds(motion, fps, speed)
    if hook is None:
        alerts.append("sem hook_title: confira a olho se o gancho aparece até 1,5 s")
    else:
        lines.append(f"gancho na tela em {hook:.2f} s (limite {HOOK_LIMIT_SECONDS:g} s)")
        if hook > HOOK_LIMIT_SECONDS:
            alerts.append(f"gancho em {hook:.2f} s, depois de {HOOK_LIMIT_SECONDS:g} s")

    start, end = longest_static_stretch(visual_change_frames(cuts, motion, camera, broll), cuts["duration_frames"])
    static_seconds = (end - start) / fps / speed
    lines.append(f"maior trecho sem mudança visual: {static_seconds:.2f} s, de {start / fps / speed:.2f} a {end / fps / speed:.2f} s (limite {STATIC_LIMIT_SECONDS:g} s)")
    if static_seconds > STATIC_LIMIT_SECONDS:
        alerts.append(f"{static_seconds:.2f} s sem mudança visual a partir de {start / fps / speed:.2f} s")
    if camera is None or broll is None:
        lines.append("sem --camera ou --broll: o trecho parado pode ser menor do que o medido")

    lines.append("capa: o quadro 0 " + ("é preto" if first_frame_black else "não é preto"))
    if first_frame_black:
        alerts.append("o quadro 0 é preto e vira a capa no feed")

    lines.append("revisão humana: o gancho abre uma pergunta que só fecha depois do meio, e o fim leva de volta ao começo?")
    return lines, alerts
