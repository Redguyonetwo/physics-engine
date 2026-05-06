from math import sqrt
from time import time

primes = []

iterations = int(input('Prime numbers from 2-'))

start = time()

for n in range(2, iterations + 1):
    l = len(primes)
    if (l < 1):
        primes.append(n)
        continue
    
    prime = True
    
    for p in primes:
        if p > sqrt(n): #no number has a factor pair which are both greater than sqrt
            break
        if n % p == 0:
            prime = False
            break
    
    if prime:
        primes.append(n)

end = time()

print(', '.join(list(map(str, primes))))

print((end - start) * 1000, 'ms')
    
    