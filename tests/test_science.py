"""Public fixtures only. Never read the archive or serialized application layer."""
import unittest
from fractions import Fraction
from itertools import combinations
from math import comb
import shapely as sh
from research.science import adjust, check_months, distribution, graphs, infer, path, rings


class TestSpatial(unittest.TestCase):
    def test_adjacency(self):
        b = sh.box
        items = [b(0, 0, 2, 2), b(2, 0, 4, 2), b(2, 2, 4, 4), b(9, 9, 10, 10)]
        g, over = graphs(items)
        self.assertEqual(g["queen"][0], {1, 2})
        self.assertEqual(g["rook"][0], {1})
        self.assertEqual(g["rook"][3], set())
        self.assertEqual(over, [])
        for i in range(len(items)):
            for graph in g.values():
                self.assertNotIn(i, graph[i])
                for j in graph[i]:
                    self.assertIn(i, graph[j])
            self.assertTrue(g["rook"][i] <= g["queen"][i])

    def test_sliver(self):
        g, pairs = graphs([sh.box(0, 0, 1, 1), sh.box(0.99999, 0, 2, 1)])
        self.assertEqual(g["queen"][0], set())
        self.assertEqual(g["intersects"][0], {1})
        self.assertAlmostEqual(pairs[0][2], 0.00001)

    def test_strict_boundary_and_gap(self):
        a, b = sh.box(-1, 0, 0, 1), sh.box(0, 0, 1, 0.01)
        g, _ = graphs([a, b, sh.box(0.0001, 0.4, 1, 0.6)])
        self.assertEqual(g["queen"][0], {1})
        self.assertFalse(g["rook"][0])

    def test_interior_ring_and_island(self):
        shape = sh.box(-124, 48, -123, 49).difference(sh.box(-123.7, 48.2, -123.2, 48.6))
        island = sh.box(-123.55, 48.3, -123.45, 48.4)
        multi = sh.MultiPolygon([shape, island])
        self.assertEqual(len(rings(multi)), 2)
        self.assertEqual(path(multi).count("Z"), 3)
        self.assertFalse(graphs([shape, island])[0]["intersects"][0])
        self.assertRaises(ValueError, graphs, [sh.Polygon()])
        self.assertRaises(ValueError, graphs, [sh.Polygon([(0, 0), (2, 2), (2, 0), (0, 2)])])


class TestStatistics(unittest.TestCase):
    def test_exact_all_subsets(self):
        vals = [0, 0, 1, 2, 3, 20]
        d = distribution(vals, 5)
        for m in range(1, 6):
            deviations = [abs(sum(a) * 6 - m * sum(vals)) for a in combinations(vals, m)]
            for t in deviations:
                self.assertEqual(d[m][t], Fraction(sum(v >= t for v in deviations), comb(6, m)))

    def test_bh(self):
        self.assertEqual(adjust([0.04, 0.01, 0.01, 0.9]), [0.04 * 4 / 3, 0.02, 0.02, 0.9])
        self.assertRaises(ValueError, adjust, [float("nan")])

    def test_island_and_degeneracy(self):
        vals = [0, 0, 0, 4]
        z, q, p = infer(vals, [set() for _ in vals], distribution(vals, 1))
        self.assertAlmostEqual(z[3], 3**0.5)
        self.assertEqual(p[3], 1)
        self.assertLess(q[3], 1)
        self.assertRaises(ValueError, infer, [0] * 4, [set()] * 4, {})
        self.assertRaises(ValueError, infer, vals, [{1, 2, 3}, set(), set(), set()], {})

    def test_measurement_flags(self):
        self.assertEqual(check_months([None] * 12), [])
        self.assertEqual(check_months([744, 678, 745, 721] + [0] * 8), [3, 4])
        self.assertRaises(ValueError, check_months, [1.3] * 12)
