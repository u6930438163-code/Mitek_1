from fractions import Fraction as F
from itertools import product
import unittest, hashlib, math

class LambdaTests(unittest.TestCase):
 def test_A115(self):
  for i,j in product(range(101),repeat=2):
   x,z=F(i,100),F(j,100); d=z-x
   self.assertEqual(x+d+1-x-d,1)
 def test_A116(self):
  for i,j in product(range(101),repeat=2):
   x,z=F(i,100),F(j,100); d=z-x
   self.assertEqual((x+d-d,1-x-d+d),(x,1-x))
 def test_A117(self):
  for i,j in product(range(21),repeat=2):
   x,p=F(i,20),F(j,20); self.assertEqual(x*p+x*(1-p),x)
 def test_A118(self):
  for n in range(1,501): self.assertEqual(sum((F(1,2**k) for k in range(1,n+1)),F(0))+F(1,2**n),1)
 def test_A119(self):
  root=b'instance-1'; identity=hashlib.sha256(root).digest()
  for i in range(1000): self.assertEqual(hashlib.sha256(root).digest(),identity)
 def test_A120(self):
  for i in range(101):
   x=F(i,100); self.assertEqual(1-(1-x),x)
 def test_A121(self):
  for i in range(101):
   x=F(i,100)
   for _ in range(20):
    z=(x+F(1,2))/2; self.assertEqual(abs(z-F(1,2)),abs(x-F(1,2))/2); x=z
 def test_A122(self):
  for n in range(11):
   for bits in product('01',repeat=n):
    s=''.join(bits); self.assertEqual(format(int('1'+s,2),'b')[1:],s)
 def test_A123(self):
  for n in range(1,13): self.assertLess(sum(2**k for k in range(n)),2**n)
 def test_A124(self):
  for n in range(1,101): self.assertEqual(sum(1 for i in range(n) for j in range(i+1,n)),n*(n-1)//2)
 def test_A125(self):
  for i,j in product(range(21),repeat=2):
   x,p=F(i,20),F(j,20); leaves=[x*p,x*(1-p),1-x]; self.assertEqual(sum(leaves),1)
 def test_A126(self):
  leaves=[F(1)]
  for depth in range(13):
   self.assertEqual(sum(leaves),1); leaves=[v/2 for v in leaves for _ in range(2)]

if __name__=='__main__': unittest.main(verbosity=2)
