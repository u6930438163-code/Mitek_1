from __future__ import annotations

from dataclasses import dataclass, field
from datetime import datetime, timezone
from math import gcd
import re
from typing import Any, Callable, Iterable, Literal, Sequence

ALGORITHM_NAME_A101 = "A101"
ALGEBRA97_MAX_DIGITS = 24
DEFAULT_AUTHORIZED_CODES = (
    "A101-CORE-01",
    "A101-EIRA-02",
    "A101-SPHERE-03",
    "A101-ENCLAVE-04",
    "A101-SOLAR-05",
)
_SIGNAL_CLEAN_RE = re.compile(r"[^a-z0-9ąćęłńóśźż]", re.IGNORECASE)


def _now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def parse_exact_int(
    value: int | str,
    field_name: str = "value",
    allow_negative: bool = False,
) -> int:
    """Wymusza dokładną arytmetykę całkowitą (zero floatów i przybliżeń)."""
    if isinstance(value, bool):
        raise TypeError(f"Nieprawidłowy typ bool dla {field_name}.")
    if isinstance(value, int):
        result = value
    elif isinstance(value, str):
        cleaned = value.strip().replace("_", "")
        pattern = r"^-?\d+$" if allow_negative else r"^\d+$"
        if not re.fullmatch(pattern, cleaned):
            raise ValueError(f"{field_name} musi być poprawną liczbą całkowitą.")
        result = int(cleaned)
    else:
        raise TypeError(f"Nieprawidłowy typ dla {field_name} (dozwolony int lub str).")

    if not allow_negative and result < 0:
        raise ValueError(f"{field_name} nie może być ujemne w Algebrze 97.")
    if len(str(abs(result))) > ALGEBRA97_MAX_DIGITS:
        raise ValueError(f"{field_name} przekracza limit {ALGEBRA97_MAX_DIGITS} cyfr.")
    return result


@dataclass(frozen=True)
class ExactRatio:
    numerator: int
    denominator: int
    reduced: str
    percentage: float  # wyłącznie do prezentacji, nieużywane w obliczeniach


def build_exact_ratio(numerator: int, denominator: int) -> ExactRatio:
    if denominator <= 0:
        return ExactRatio(0, 1, "0/1", 0.0)
    divisor = gcd(numerator, denominator) or 1
    num = numerator // divisor
    den = denominator // divisor
    scaled_micro_pct = (num * 1_000_000) // den
    return ExactRatio(
        numerator=num,
        denominator=den,
        reduced=f"{num}/{den}",
        percentage=round(scaled_micro_pct / 10_000, 4),
    )


@dataclass(frozen=True)
class Algebra97Box:
    """Podstawowy obiekt Algebry 97: S = x + y (bez wag, δ = 0)."""
    id: str
    label: str
    total_s: int
    signal_x: int
    silence_y: int
    ratio: ExactRatio
    iterations_over_y: Literal[0] = 0
    weights_used: Literal[0] = 0
    relative_error_drift: Literal[0] = 0
    conservation_verified: Literal[True] = True
    created_at: str = field(default_factory=_now_iso)


def create_box(
    total_s: int | str,
    signal_x: int | str,
    *,
    box_id: str | None = None,
    label: str = "Pudełko Algebry 97",
    now_iso: str | None = None,
) -> Algebra97Box:
    """Aksjomat I & II: S = x + y, gdzie y = S - x wyznaczane jest w O(1)."""
    s = parse_exact_int(total_s, "S (całość)", allow_negative=False)
    x = parse_exact_int(signal_x, "x (sygnał)", allow_negative=False)
    if x > s:
        raise ValueError(f"Naruszenie Zasady Pudełka: x ({x}) > S ({s}).")
    y = s - x
    if x + y != s:
        raise RuntimeError("Naruszenie niezmiennika S = x + y.")
    return Algebra97Box(
        id=box_id or f"box97-{s}-{x}",
        label=label.strip()[:120],
        total_s=s,
        signal_x=x,
        silence_y=y,
        ratio=build_exact_ratio(x, s),
        created_at=now_iso or _now_iso(),
    )


def filter_step1(
    total_space_s: int | str,
    active_items: Iterable[Any],
    predicate_x: Callable[[Any], bool],
    label: str = "Filtr Kroku 1 (S = x + y)",
) -> tuple[Algebra97Box, list[Any], int]:
    """Aksjomat IV: separacja domeny x od tła y jednym predykatem."""
    matched_x = [item for item in active_items if predicate_x(item)]
    box = create_box(total_space_s, len(matched_x), label=label)
    return box, matched_x, box.silence_y


def shift_signal(
    box: Algebra97Box,
    delta: int | str,
) -> dict[str, Any]:
    """Aksjomat III: przesunięcie Δ między prądem x i ciszą y przy stałym S."""
    req_delta = parse_exact_int(delta, "Δ (przesunięcie)", allow_negative=True)
    next_x = box.signal_x + req_delta
    clamped = False
    if next_x < 0:
        next_x = 0
        clamped = True
    elif next_x > box.total_s:
        next_x = box.total_s
        clamped = True

    applied_dx = next_x - box.signal_x
    applied_dy = -applied_dx
    sign = "+" if applied_dx >= 0 else ""
    next_box = create_box(
        box.total_s,
        next_x,
        box_id=f"{box.id}-shift",
        label=f"{box.label} [Δ={sign}{applied_dx}]",
    )
    return {
        "previous": box,
        "next": next_box,
        "applied_delta_x": applied_dx,
        "applied_delta_y": applied_dy,
        "clamped": clamped,
    }


def negate_box(box: Algebra97Box) -> Algebra97Box:
    """Aksjomat VI.1: inwolucja ¬(S, x) = (S, S - x), czyli ¬x = y i ¬(¬B) = B."""
    return create_box(
        box.total_s,
        box.silence_y,
        box_id=f"{box.id}-neg",
        label=f"¬({box.label})",
    )


def merge_boxes(
    boxes: Sequence[Algebra97Box],
    label: str = "Połączone Pudełko (S₁ + S₂)",
) -> Algebra97Box:
    """Aksjomat V: S_nowe = Σ S_i, x_nowe = Σ x_i, y_nowe = S_nowe - x_nowe."""
    if not boxes:
        return create_box(0, 0, label=label)
    total_s = sum(b.total_s for b in boxes)
    total_x = sum(b.signal_x for b in boxes)
    return create_box(total_s, total_x, box_id=f"box97-merge-{len(boxes)}", label=label)


def reinforce_signal(
    box: Algebra97Box,
    mode: Literal["coherent_clamp", "domain_expand"] = "coherent_clamp",
) -> Algebra97Box:
    """Aksjomat VI.2: wzmocnienie sygnału (x ⊕ x)."""
    if mode == "domain_expand":
        return create_box(
            box.total_s * 2,
            box.signal_x * 2,
            box_id=f"{box.id}-expand",
            label=f"{box.label} (x ⊕ x · ekspansja 2S)",
        )
    amplified = min(box.signal_x * 2, box.total_s)
    return create_box(
        box.total_s,
        amplified,
        box_id=f"{box.id}-amplify",
        label=f"{box.label} (x ⊕ x · wzmocnienie w S)",
    )


def superpose_boxes(
    box_a: Algebra97Box,
    box_b: Algebra97Box,
    label: str = "Superpozycja Sygnałów (A ⊗ B)",
) -> dict[str, Any]:
    """Aksjomat VI.3: superpozycja i interferencja (A ⊗ B) bez wag i zaokrągleń."""
    total_s = box_a.total_s * box_b.total_s
    xx = box_a.signal_x * box_b.signal_x
    xy = box_a.signal_x * box_b.silence_y
    yx = box_a.silence_y * box_b.signal_x
    yy = box_a.silence_y * box_b.silence_y
    if xx + xy + yx + yy != total_s:
        raise RuntimeError("Tożsamość superpozycji xx + xy + yx + yy = S1·S2 naruszona.")
    composed = create_box(
        total_s,
        xx,
        box_id=f"box97-superpose-{box_a.id}-{box_b.id}",
        label=label,
    )
    return {
        "composed": composed,
        "matrix": {
            "xx_coherent": xx,
            "xy_cross": xy,
            "yx_cross": yx,
            "yy_silence": yy,
            "interference_total": xy + yx,
            "total_s": total_s,
            "conservation_identity_holds": True,
        },
        "weights_used": 0,
        "relative_error_drift": 0,
    }


def project_conditional(
    box: Algebra97Box,
    sub_signal_x: int | str,
    label: str | None = None,
) -> Algebra97Box:
    """Aksjomat VI.4: projekcja warunkowa (⊘), nowa całość S' = x."""
    sub_x = parse_exact_int(sub_signal_x, "x' (podfiltr)", allow_negative=False)
    if sub_x > box.signal_x:
        raise ValueError(f"Podfiltr x' ({sub_x}) nie może przekraczać domeny x ({box.signal_x}).")
    return create_box(
        box.signal_x,
        sub_x,
        box_id=f"{box.id}-cond",
        label=label or f"{box.label} ⊘ poddomena",
    )


def quantized_series_gate(
    total_codes_s: int | str,
    authorized_domain_x: Iterable[str],
    impulse: str,
) -> dict[str, Any]:
    """Aksjomat VII.1: bramka O(1) — sprawdza wyłącznie impuls ∈ domena(x)."""
    s = parse_exact_int(total_codes_s, "S (przestrzeń kodów)", allow_negative=False)
    domain_set = {
        code.strip()
        for code in authorized_domain_x
        if isinstance(code, str) and 0 < len(code.strip()) <= 128
    }
    x_count = len(domain_set)
    if x_count > s:
        raise ValueError(f"Rozmiar domeny x ({x_count}) przekracza przestrzeń S ({s}).")
    y_count = s - x_count
    clean_impulse = impulse.strip()
    in_x = bool(clean_impulse) and clean_impulse in domain_set
    return {
        "total_codes_s": s,
        "authorized_x_count": x_count,
        "background_y_count": y_count,
        "impulse": clean_impulse or "(pusty impuls)",
        "decision": "ALLOW_X" if in_x else "REJECT_Y",
        "matched_domain": "x" if in_x else "y",
        "inspected_y_elements": 0,
        "complexity": "O(1)",
        "weights_used": 0,
    }


def prove_noise_immunity(
    base_box: Algebra97Box,
    noise_mass_n: int | str = 1_000_000_000_000_000,
) -> dict[str, Any]:
    """Aksjomat VII.2: dowód odporności sygnału x na dowolny szum tła N."""
    n = parse_exact_int(noise_mass_n, "N (szum tła)", allow_negative=False)
    noisy_s = base_box.total_s + n
    noisy_box = create_box(
        noisy_s,
        base_box.signal_x,
        box_id=f"{base_box.id}-noise-proof",
        label=f"{base_box.label} + szum N={n}",
    )
    return {
        "base_box": base_box,
        "noise_added_to_y": n,
        "noisy_box": noisy_box,
        "signal_x_preserved_exact": noisy_box.signal_x == base_box.signal_x,
        "conservation_before": (base_box.signal_x + base_box.silence_y) == base_box.total_s,
        "conservation_after": (
            (noisy_box.signal_x + noisy_box.silence_y) == noisy_s
            and noisy_box.silence_y == base_box.silence_y + n
        ),
        "signal_to_noise_ratio": build_exact_ratio(base_box.signal_x, noisy_s),
        "iterations_over_y": 0,
        "internal_relative_error_delta": 0,
        "weights_used": 0,
    }


def materialize_pipeline(
    initial_box: Algebra97Box,
    steps: Sequence[dict[str, Any]],
) -> dict[str, Any]:
    """Aksjomat V.2: odroczona materializacja ciągu operacji Algebry 97."""
    current = initial_box
    trace: list[dict[str, Any]] = []
    for idx, step in enumerate(steps, start=1):
        op = step["op"]
        if op == "shift":
            res = shift_signal(current, step["delta"])
            current = res["next"]
            rule = f"shift Δ={res['applied_delta_x']}"
        elif op == "negate":
            current = negate_box(current)
            rule = "¬(S, x) = (S, S - x)"
        elif op == "merge":
            extra = create_box(step["total_s"], step["signal_x"], label=step.get("label", f"Pudełko #{idx + 1}"))
            current = merge_boxes([current, extra], label=step.get("label", f"Merge #{idx}"))
            rule = "S_nowe = S₁ + S₂, x_nowe = x₁ + x₂"
        elif op == "reinforce":
            mode = step.get("mode", "coherent_clamp")
            current = reinforce_signal(current, mode)
            rule = f"x ⊕ x ({mode})"
        elif op == "superpose":
            other = create_box(step["total_s"], step["signal_x"], label=step.get("label", f"Sygnał #{idx + 1}"))
            sup = superpose_boxes(current, other, label=step.get("label", f"Superpozycja #{idx}"))
            current = sup["composed"]
            rule = f"⊗ interferencja={sup['matrix']['interference_total']}"
        elif op == "project_conditional":
            current = project_conditional(current, step["sub_signal_x"], label=step.get("note"))
            rule = f"⊘ S'={current.total_s}, x'={current.signal_x}"
        else:
            raise ValueError(f"Nieznana operacja pipeline A101: {op}")

        trace.append({
            "step": idx,
            "op": op,
            "rule": rule,
            "total_s": current.total_s,
            "signal_x": current.signal_x,
            "silence_y": current.silence_y,
            "iterations_over_y": 0,
        })

    return {
        "initial_box": initial_box,
        "final_box": current,
        "steps_executed": len(steps),
        "deferred_materialization": True,
        "trace": trace,
        "weights_used": 0,
        "relative_error_drift": 0,
    }


@dataclass
class A101CommunicationEngine:
    """Bezwagowy algorytm komunikacyjny A101 (zastąpił A100) z pełnym stanem sesji."""
    authorized_codes: tuple[str, ...] = DEFAULT_AUTHORIZED_CODES
    total_evaluations: int = 0
    total_zero_loop_skips: int = 0
    cumulative_noise_bypassed: int = 0
    last_box: Algebra97Box = field(
        default_factory=lambda: create_box(
            52, 2, box_id="box97-notatka13-talia", label="Notatka nr 13 · Talia 52 kart (czerwone piątki)"
        )
    )

    def partition_message(self, message: str, domain_cardinality: int = 97) -> Algebra97Box:
        """
        Komunikacyjny podział bezwagowy wiadomości przychodzącej:
        - x = liczba unikalnych znaczących tokenów (>= 3 znaki) w [1, S]
        - y = S - x (tło wyznaczane w O(1), bez iteracji po y)
        """
        tokens = [t for t in message.strip().split() if t]
        s = max(domain_cardinality, len(tokens) + 13)
        unique_signal_tokens = {
            cleaned
            for t in tokens
            if len(cleaned := _SIGNAL_CLEAN_RE.sub("", t.lower())) >= 3
        }
        x = max(1, min(s, len(unique_signal_tokens) or 1))
        box = create_box(
            s,
            x,
            box_id=f"a101-turn-{self.total_evaluations + 1}",
            label="A101 · Podział komunikacyjny (bez wag)",
        )
        self.total_evaluations += 1
        self.total_zero_loop_skips += 1
        self.cumulative_noise_bypassed += box.silence_y
        self.last_box = box
        return box

    def evaluate_command(self, message: str) -> dict[str, Any]:
        """Uruchamia deterministyczne operacje komunikacyjne A101 dla treści wiadomości."""
        lower = message.lower()
        partition = self.partition_message(message)

        if re.search(r"bramk|firewall|szereg|kod", lower):
            impulse = "INTRUZ-999" if re.search(r"b[łl][ęe]d|intruz|odrzu|fa[łl]sz", lower) else "A101-CORE-01"
            gate = quantized_series_gate(1000, self.authorized_codes, impulse)
            return {"mode": "quantized_gate", "partition": partition, "gate": gate}

        if re.search(r"superpozycj|interferencj|mno[zż]", lower):
            sup = superpose_boxes(create_box(52, 4, label="Sygnał A"), create_box(100, 5, label="Sygnał B"))
            return {"mode": "superpose", "partition": partition, "superposition": sup}

        if re.search(r"dow[óo]d|szum|odporno", lower):
            proof = prove_noise_immunity(create_box(52, 2, label="Sygnał odniesienia"), 1_000_000_000_000_000)
            return {"mode": "noise_proof", "partition": partition, "noise_proof": proof}

        if re.search(r"[łl][aą]cz|pude[łl]k", lower):
            merged = merge_boxes([create_box(52, 2), create_box(52, 4)])
            return {"mode": "merge_boxes", "partition": partition, "box": merged}

        if re.search(r"przesuni|pr[aą]d|cisz", lower):
            shifted = shift_signal(create_box(52, 2), 6)
            return {"mode": "shift", "partition": partition, "shift": shifted}

        if re.search(r"negacj|inwolucj|odwr[óo]", lower):
            neg = negate_box(create_box(52, 2))
            return {"mode": "negate", "partition": partition, "box": neg}

        pipeline = materialize_pipeline(
            create_box(52, 2, label="Weryfikacja A101"),
            [
                {"op": "shift", "delta": 2},
                {"op": "merge", "total_s": 48, "signal_x": 6, "label": "Rozszerzenie S₂=48"},
            ],
        )
        return {"mode": "pipeline", "partition": partition, "pipeline": pipeline}


if __name__ == "__main__":
    engine = A101CommunicationEngine()

    msg_box = engine.partition_message("Sprawdź status kanału A101 oraz Eira")
    print(f"Podział wiadomości: S={msg_box.total_s}, x={msg_box.signal_x}, y={msg_box.silence_y} ({msg_box.ratio.reduced})")

    gate_ok = quantized_series_gate(1000, DEFAULT_AUTHORIZED_CODES, "A101-CORE-01")
    gate_block = quantized_series_gate(1000, DEFAULT_AUTHORIZED_CODES, "INTRUZ-999")
    print("Bramka OK:", gate_ok["decision"], "| Bramka intruz:", gate_block["decision"])

    sup = superpose_boxes(create_box(52, 4), create_box(100, 5))
    print("Superpozycja:", sup["matrix"])

    proof = prove_noise_immunity(create_box(52, 2), 1_000_000_000_000_000)
    print(
        f"Dowód szumu: x zachowane={proof['signal_x_preserved_exact']}, "
        f"S'={proof['noisy_box'].total_s}, y'={proof['noisy_box'].silence_y}, δ={proof['internal_relative_error_delta']}"
    )
