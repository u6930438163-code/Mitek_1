"""Finite examples for A136, A137 and A139."""
import unittest
from itertools import combinations

P, Q, R = (0, 0, 1), (0, 0, -1), (1, 0, 0)
B = {P, Q}
OMEGA = B | {R, (-1, 0, 0), (0, 1, 0), (0, -1, 0)}


def antipodes(points):
    return {(-x, -y, -z) for x, y, z in points}


def status(x, known, excluded, universe=OMEGA):
    if x not in universe or not (known | excluded) <= universe:
        raise ValueError("outside universe")
    if x in known and x in excluded:
        return "CONFLICT"
    if x in excluded:
        return "EXCLUDED"
    return "KNOWN" if x in known else "HOLD"


class Antysfera(unittest.TestCase):
    def test_nowhere(self):
        self.assertEqual(antipodes(set()), set())
        self.assertEqual(OMEGA - set(), OMEGA)
        self.assertNotIn((0, 0, 0), OMEGA)

    def test_two_poles(self):
        self.assertEqual(antipodes(B), B)
        self.assertEqual(antipodes({P}), {Q})
        self.assertIn(R, OMEGA - B)
        self.assertEqual(B - B, set())

    def test_no_evidence(self):
        for x in OMEGA:
            self.assertEqual(status(x, set(), set()), "HOLD")
        self.assertEqual(status(R, set(), B), "HOLD")
        self.assertEqual(status(Q, set(), B), "EXCLUDED")
        self.assertEqual(status(P, {P}, B), "CONFLICT")
        self.assertEqual(status(P, {P}, B - {P}), "KNOWN")
        with self.assertRaises(ValueError):
            status(R, set(), B, B)

    def test_all_64_subsets(self):
        for n in range(len(OMEGA) + 1):
            for subset in combinations(OMEGA, n):
                a = set(subset)
                self.assertEqual(antipodes(antipodes(a)), a)
                self.assertEqual(OMEGA - (OMEGA - a), a)
                self.assertEqual(OMEGA - antipodes(a), antipodes(OMEGA - a))
                p, q = P in a, Q in a
                self.assertEqual(not (not p and not q), p or q)


if __name__ == "__main__":
    unittest.main()
