import unittest
from fractions import Fraction as F
from itertools import product
class Sphere(unittest.TestCase):
 def test_complement(self):
  for i in range(10001):
   x=F(i,10000); y=1-x
   self.assertEqual(x+y,1); self.assertEqual(1-y,x)
   self.assertEqual(x==y,i==5000)
 def test_uniform(self):
  for n in range(1,1001): self.assertEqual(sum([F(1,n)]*n),1)
 def test_partition(self):
  for a,b,c in product(range(11),repeat=3):
   s=a+b+c
   if s: self.assertEqual(sum(F(v,s) for v in (a,b,c)),1)
 def test_hierarchy(self):
  for i,j,k in product(range(11),repeat=3):
   x,y,z=F(i,10),F(j,10),F(k,10)
   self.assertEqual(x*y+x*(1-y)+(1-x)*z+(1-x)*(1-z),1)
 def test_subsets(self):
  for n in range(9):
   for bits in product((0,1),repeat=n):
    if n: self.assertEqual(F(sum(bits),n)+F(n-sum(bits),n),1)
 def test_infinite(self):
  for n in range(1,101): self.assertEqual(sum(F(1,2**k) for k in range(1,n+1)),1-F(1,2**n))
 def test_counterexamples(self):
  self.assertNotEqual(sum([1]*100),1)
  self.assertEqual(F(1,2)+F(1,2),1)
  self.assertEqual(F(1,3)+F(2,3),1)
  self.assertNotEqual((F(1,2),F(1,2)),(F(1,3),F(2,3)))
if __name__=='__main__': unittest.main(verbosity=2)
