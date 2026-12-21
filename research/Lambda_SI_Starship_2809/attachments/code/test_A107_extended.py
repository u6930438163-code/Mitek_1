import unittest,itertools,hmac,hashlib,random,json
from fractions import Fraction

def prefix(a,b): return b[:len(a)]==a
def mac(k,m): return hmac.digest(k,m,'sha256')
def step(o,p): return hashlib.sha256(b'O'+o+p).digest(),hashlib.sha256(b'P'+p+o).digest()
class Extended(unittest.TestCase):
 def test_integer_large(self):
  for n in range(1,4097):
   x=2**n+1; self.assertEqual(x+(97-x),97)
 def test_normalization(self):
  for x in range(98): self.assertEqual(Fraction(x,97)+Fraction(97-x,97),1)
 def test_half_not_integer(self): self.assertFalse(any(x==97-x for x in range(98)))
 def test_scope_isolation(self):
  d={('E','P'):True,('A','P'):False}; d['A','P']=True; self.assertTrue(d['E','P'])
 def test_revision(self):
  for c,e in itertools.product([False,True],repeat=2):
   trace=[0,2,3] if c or e else [0]; self.assertEqual(3 in trace,any([c,e]))
 def test_ancestry(self):
  paths=[()] + [p for n in range(1,5) for p in itertools.product('ab',repeat=n)]
  for a,b,c in itertools.product(paths,repeat=3):
   if prefix(a,b) and prefix(b,c): self.assertTrue(prefix(a,c))
 def test_fork_counterexample(self):
  comp=lambda a,b:prefix(a,b) or prefix(b,a)
  self.assertTrue(comp(('a',),()) and comp((),('b',))); self.assertFalse(comp(('a',),('b',)))
 def test_hmac_mutation(self):
  k=b'reference-key'; m=b'action:0001'; tag=mac(k,m)
  for i in range(len(m)*8):
   b=bytearray(m); b[i//8]^=1<<(i%8); self.assertFalse(hmac.compare_digest(tag,mac(k,b)))
 def test_hmac_replay_counterexample(self):
  k=b'key'; m=b'action'; t=mac(k,m); self.assertTrue(hmac.compare_digest(t,mac(k,m)))
 def test_hmac_shared_key_counterexample(self): self.assertEqual(mac(b'copied',b'action'),mac(b'copied',b'action'))
 def test_replay_guard(self):
  seen=set()
  def accept(n):
   if n in seen:return False
   seen.add(n);return True
  for n in range(1000): self.assertTrue(accept(n)); self.assertFalse(accept(n))
 def test_coupling_sensitivity(self):
  o,p=bytes(32),bytes(32); a,b=step(o,p)
  self.assertNotEqual(a,step(o,b'1'+p[1:])[0]);self.assertNotEqual(b,step(b'1'+o[1:],p)[1])
 def test_coupling_repeatability(self):
  a=b=(bytes(32),bytes(32)); seen=set()
  for _ in range(1000):
   a=step(*a);b=step(*b);self.assertEqual(a,b);self.assertNotIn(a,seen);seen.add(a)
 def test_feedback_not_stability(self):
  o=p=1
  for _ in range(10):o,p=o+p,o+p
  self.assertEqual((o,p),(1024,1024))
 def test_memory_growth_not_accuracy(self):
  m=[True];m.append(False);self.assertGreater(len(m),1);self.assertLess(sum(m)/len(m),1)
 def test_global_reference_not_zero_cost(self):
  for n in [1,10,100,1000]: self.assertEqual(len([(i,'P0') for i in range(n)]),n)
if __name__=='__main__':unittest.main(verbosity=2)
