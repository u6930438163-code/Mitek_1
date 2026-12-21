"""Reference prototype, not the original A97 engine."""
from fractions import Fraction
from itertools import product
from math import sin

def complement(total, active):
    if not 0 <= active <= total:
        raise ValueError('invalid partition')
    return total - active

def normalize(x, y):
    if min(x,y) < 0 or x+y == 0:
        raise ValueError('invalid mass')
    return Fraction(x,x+y), Fraction(y,x+y)

def np10(seq):
    if not seq or any(type(x) is not int or not 0<=x<=9 for x in seq):
        raise ValueError('expected digits')
    return seq[0]+sum(b if b>=a else -b for a,b in zip(seq,seq[1:]))

def rhythm(phase):
    e=(1+sin(phase))/2
    return e,1-e

def pairs(ids):
    return product(ids, repeat=2)

def encode(text):
    return ''.join(f'{b:08b}' for b in text.encode('utf-8'))

def decode(bits):
    if len(bits)%8 or set(bits)-set('01'):
        raise ValueError('invalid bits')
    return bytes(int(bits[i:i+8],2) for i in range(0,len(bits),8)).decode('utf-8')

def accept(old, candidate, verify):
    # verify must be independent and enforce protected invariants.
    return candidate if verify(old,candidate) else old

if __name__ == '__main__':
    assert complement(97,42)==55
    assert sum(normalize(2,3))==1
    assert np10(list(range(10)))==45
    assert np10([9,7])==2
    assert np10([9,8,7])==-6
    assert sum(rhythm(0.7))==1
    assert sum(1 for _ in pairs(range(210)))==44100
    assert decode(encode('Zażółć Λ'))=='Zażółć Λ'
    assert accept(1,2,lambda a,b: b==a)==1
    print('9 reference checks passed')
