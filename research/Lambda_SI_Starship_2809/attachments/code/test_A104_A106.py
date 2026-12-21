import unittest,itertools,hmac,hashlib
class Logic(unittest.TestCase):
 def test_scope(self):
  for a,b in itertools.product([False,True],repeat=2):
   d={('classical','P'):a,('alternative','P'):b}; self.assertEqual(len(d),2)
 def test_conflict(self):
  for a,b in itertools.product([False,True],repeat=2): self.assertEqual(a!=b,(a and not b) or (b and not a))
 def test_trigger(self):
  for c,e in itertools.product([False,True],repeat=2): self.assertEqual((3 if c or e else 0)==3,c or e)
 def test_exact(self):
  for x in range(98): self.assertEqual(x+(97-x),97)
 def test_point(self):
  self.assertEqual(len({(0,0)}),1); self.assertNotEqual({(0,0)},{(0,0),(1,0)})
 def test_fork(self):
  ancestor=('root',); a=ancestor+('A',); b=ancestor+('B',)
  comparable=lambda x,y:x==y[:len(x)] or y==x[:len(y)]
  self.assertTrue(comparable(a,ancestor) and comparable(ancestor,b)); self.assertFalse(comparable(a,b))
 def test_directed_ancestry(self):
  paths=[('r',),('r','a'),('r','a','b'),('r','c')]; pre=lambda x,y:x==y[:len(x)]
  for a,b,c in itertools.product(paths,repeat=3):
   if pre(a,b) and pre(b,c): self.assertTrue(pre(a,c))
 def test_hmac(self):
  key=b'test-key'; sign=lambda k,m:hmac.digest(k,m,'sha256'); tag=sign(key,b'action:1')
  self.assertTrue(hmac.compare_digest(tag,sign(key,b'action:1'))); self.assertFalse(hmac.compare_digest(tag,sign(key,b'action:2'))); self.assertFalse(hmac.compare_digest(tag,sign(b'other',b'action:1')))
 def test_ablation(self):
  for a,b,c in itertools.product([False,True],repeat=3): self.assertEqual(all((a,a and b,c)),a and b and c)
 def test_coupling(self):
  digest=lambda x:hashlib.sha256(x).digest(); o=p=b'initial'; pairs=set()
  for i in range(5):
   o,p=digest(b'O'+o+p),digest(b'P'+p+o); pairs.add((o,p))
  self.assertEqual(len(pairs),5)
if __name__=='__main__': unittest.main(verbosity=2)
