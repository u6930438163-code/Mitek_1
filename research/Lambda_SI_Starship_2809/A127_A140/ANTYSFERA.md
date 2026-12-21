# A136–A139 • Antysfera, „nigdzie” i brak dwóch punktów

Pytanie Mateusza Mitka z projektu Lambda SI brzmi: „Nie mamy dwóch punktów, więc rzutuj na antysferę i co mamy?”. Przyjmujemy, że nie ma **żadnego z dwóch**. Wynik zależy od tego, co zapisujemy w zbiorze.

## Eksperyment z kropką i słowem

Ustalmy przestrzeń Ω = S², biegun p = (0,0,1) oznaczony kropką i biegun q = (0,0,−1) oznaczony słowem. Połóżmy B = {p,q}. Na równiku wybierzmy punkt kontrolny r = (1,0,0).

| Co wiemy? | Operacja | Wynik | Czy r należy do wyniku? |
|---|---|---|---|
| Nie zarejestrowano żadnego bieguna | Odwróć położenie zarejestrowanych punktów | −∅ = ∅ | Nie |
| Nie wykluczono żadnego punktu | Zachowaj wszystkie niewykluczone możliwości | Ω ∖ ∅ = Ω | Tak |
| Wiemy, że oba bieguny są wykluczone | Usuń B ze sfery | Ω ∖ B | Tak |
| Jedynymi kandydatami były p i q, oba odrzucono | Usuń B z przestrzeni B | B ∖ B = ∅ | Nie |

Ostatni wiersz zmienia przestrzeń odniesienia. Gdy sprawdziliśmy tylko dwa bieguny i nie wykryliśmy tam sygnału, o równiku nadal nic nie wiemy.

## „Nigdzie” i „wszędzie” jako dwie funkcje

W A139 wspólny punkt 0D interpretujemy jako stałą regułę obecności. Dla każdej pozycji x w Ω i chwili t przyjmujemy

$$P_{wszędzie}(x,t)=1,\qquad P_{nigdzie}(x,t)=1-P_{wszędzie}(x,t)=0.$$

„Nigdzie” oznacza pusty zbiór miejsc spełniających warunek obecności. Nie ma współrzędnych. Początek układu (0,0,0) jest konkretnym punktem poza powierzchnią sfery jednostkowej. W tym modelu niezależność od czasu wynika z definicji obu funkcji.

## Dwa znaczenia Antysfery

- **A136, geometria.** Operator G(A) = {−x dla x ∈ A} zamienia bieguny. G(B) = B, G(∅) = ∅ i G(Ω) = Ω. Dla pojedynczej kropki wynikiem jest tylko drugi biegun.
- **A137, logika.** Operator C(A) = Ω ∖ A zmienia przynależność każdego punktu. C({p}) zawiera q i cały równik. C(∅) = Ω oraz C(Ω) = ∅.

Obie operacje zastosowane dwukrotnie przywracają zbiór wejściowy. Rozróżnia je już próba z pustym zbiorem.

## Trik dwóch nieobecnych punktów

Jeżeli zaczynamy bez wykluczeń, pełny zbiór możliwości można **opisać bez wypisywania punktów**. Przechowujemy definicję Ω i pusty zbiór wykluczeń E. Dla dowolnego zapytania o x wystarczy sprawdzić, czy x ∈ Ω oraz x ∉ E. Po wykluczeniu obu biegunów zapisujemy tylko E = {p,q}. Przywrócenie p usuwa p z E, a q pozostaje wykluczony.

Jeśli zaś brak obu punktów to dwa stwierdzenia logiczne, ich wspólna negacja daje w logice klasycznej

$$\neg(\neg P\land\neg Q)\equiv P\lor Q.$$

To oznacza „co najmniej jeden jest obecny”. Nie wynika z tego obecność obu ani wszystkich punktów sfery.

## Reguła dla Lambda SI

Przechowuj osobno potwierdzenia K i wykluczenia E. Pozostałe punkty U = Ω ∖ (K ∪ E) mają status HOLD. Sprzeczne wpisy K ∩ E wymagają wyjaśnienia. Gdy K = E = ∅, wszystko pozostaje możliwe, a liczba potwierdzeń wynosi zero. To granica między reprezentacją możliwości a wiedzą.

[Uruchom testy](test_antysfera.py) poleceniem `python3 test_antysfera.py` w tym katalogu. Testy używają sześciu punktów na osiach jako skończonego przykładu. [Galeria rozmów](../attachments/gallery/README.md) zawiera zrzut A137.
