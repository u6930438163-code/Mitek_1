"""Lambda SI A127–A140. Python 3.10+, standard library only."""
from dataclasses import dataclass
from fractions import Fraction as Q
from itertools import product
from pathlib import Path
import csv


def index(bits):
    """Shortlex order, including empty string and leading zeroes."""
    if set(bits) - set("01"):
        raise ValueError("binary digits only")
    return int("1" + bits, 2) - 1


def decode(n):
    if type(n) is not int or n < 0:
        raise ValueError("natural index required")
    return bin(n + 1)[3:]


def point(n):
    """Exact unit circle within S². Recover n as y/(1+x)."""
    d = 1 + n*n
    return Q(1-n*n, d), Q(2*n, d), Q(0)


@dataclass(frozen=True)
class BitEvent:
    source: str
    time_ns: int
    sequence: int
    value: int

    def __post_init__(self):
        if not self.source or type(self.value) is not int or self.value not in (0, 1):
            raise ValueError("invalid source or bit")
        if any(type(x) is not int or x < 0 for x in (self.time_ns, self.sequence)):
            raise ValueError("invalid time or sequence")

    @property
    def key(self):
        return self.source, self.time_ns, self.sequence


def snapshot(events, until):
    seen = {}
    for e in events:
        if e.time_ns <= until:
            if e.key in seen and seen[e.key] != e:
                raise ValueError("conflicting payload for event")
            seen[e.key] = e
    return sorted(seen.values(), key=lambda e: (e.time_ns, e.source, e.sequence))


def nand_closure():
    # Truth tables encoded in four bits, rows 00,01,10,11.
    forms = {3: "x", 5: "y"}
    while True:
        before = len(forms)
        for a, b in product(list(forms), repeat=2):
            c = 15 ^ (a & b)
            forms.setdefault(c, f"N({forms[a]},{forms[b]})")
        if len(forms) == before:
            return forms


def select(universe, constraints):
    rejected = {x for x in universe if any(not test(x) for test in constraints)}
    return universe - rejected


def sphere(files, added, removed):
    return 4*(files-1)**2 + (2*added-25)**2 + 4*removed**2 == 1


def rhythm(w):
    # Newest first. Prototype only, not A97.
    def score(k):
        return Q(sum(a == b for a,b in zip(w, w[k:])), len(w)-k)
    return w[max(range(1,5), key=score)-1]


def replay():
    with Path(__file__).with_name("history.csv").open(encoding="utf8") as f:
        rows = list(csv.DictReader(f))
    counts = [int(r["files"]) for r in rows]
    assert len(rows) == len({r["sha"] for r in rows}) == 35
    assert [int(r["offset"]) for r in rows] == list(range(35))
    def hit(r):
        return sphere(*(int(r[k]) for k in ("files","added","removed")))
    assert all(map(hit, rows[:2]))
    print("sphere, held out /5:", sum(map(hit, rows[2:7])))
    print("one file /5:", counts[2:7].count(1))
    for rule in (rhythm, lambda w: w[0], lambda w: 1):
        print("hits /20:", sum(rule(counts[i+1:i+9]) == counts[i]
                               for i in range(26,6,-1)))


WORDS = dict(cy="eira", pl="śnieg", en="snow", de="Schnee", fr="neige",
             es="nieve", it="neve", ru="снег", ja="雪", zh="雪", ko="눈",
             fi="lumi", sv="snö", ar="ثلج", el="χιόνι", hi="बर्फ़", tr="kar",
             cs="sníh", uk="сніг", pt="neve")


def translate(word, source, target, sense=None):
    if sense == "name":
        return word
    if sense == "snow" and WORDS.get(source) == word:
        return WORDS.get(target)
    return None  # HOLD: insufficient context


if __name__ == "__main__":
    if not __debug__:
        raise RuntimeError("Run without -O for checks")
    for n in range(8191):
        bits = decode(n)
        assert index(bits) == n
        x,y,z = point(n)
        assert x*x+y*y+z*z == 1 and y/(1+x) == n
    assert decode(index("001")) == "001"
    forms = nand_closure()
    assert set(forms) == set(range(16))
    assert select(set(forms), [lambda x: x % 2 == 0, lambda x: 5 < x < 8]) == {6}
    a,b,c = (BitEvent("Eira", t, i, 1) for t,i in [(10,0),(11,1),(11,2)])
    assert a.value == b.value and a.key != b.key and b.key != c.key
    assert snapshot([b,a,c,a],10) == [a]
    assert snapshot([c,b,a],11) == [a,b,c]
    try:
        snapshot([a,BitEvent("Eira",10,0,0)],10)
    except ValueError:
        pass
    else:
        raise AssertionError("conflict undetected")
    assert translate("Eira","cy","pl","name") == "Eira"
    assert translate("eira","cy","pl") is None
    assert all(translate("eira","cy",k,"snow")==v for k,v in WORDS.items())
    print("OK: 8191 bit strings, 16 tables, events, translation")
    replay()
