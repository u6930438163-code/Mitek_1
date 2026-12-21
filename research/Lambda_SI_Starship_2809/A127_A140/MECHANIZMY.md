# Katalog mechanizmów Lambda SI

## „Hacking” w eksperymencie GitHub

Mateusz Mitek użył tej nazwy w rozmowie o dwóch trafieniach. Pytanie brzmiało, czy da się przewidzieć cechę danych przed ich odczytaniem. Asystent dwukrotnie obstawił jeden plik, najpierw dla stanu bazowego, potem dla jego rodzica. Obie odpowiedzi sprawdzono przez autoryzowaną integrację GitHub. Nie było wtedy reguły wyprowadzającej wynik z A137. Zgadywanie liczby plików nie dało dostępu do repozytorium. Samo odjęcie usunięć od łącznej liczby zmian jest kontrolą rachunkową.

Odczyt objął historię pierwszych rodziców i materiały projektu. Do publikacji służy ta sama integracja z uprawnieniami zapisu. Nie obchodzono uwierzytelnienia. W lokalnym klonie sprawdź zakres publikacji poleceniem `git log --first-parent --stat 46e6d5164665b1b88780d1eb677264df5388a06e..main -- research/Lambda_SI_Starship_2809`. Późniejsze zmiany również mogą się znaleźć w tym zakresie.

### Rekonstrukcja prób z 21 grudnia 2026

Próby 1–7 przeprowadzono wstecz po historii pierwszych rodziców. Wyniki już istniały w GitHubie. W próbie 1 asystent przed odczytem wybrał liczbę 1. Pierwszy odczyt pod inną nazwą właściciela dał HTTP 404. Poprawienie nazwy na u6930438163-code/Mitek_1 pozwoliło odczytać commit na podłączonym koncie. Sam kod 404 nie wyjaśnia przyczyny. W próbie 2 asystent powtórzył typ po poznaniu pierwszego wyniku. Oba commity dotyczyły pojedynczych dokumentów tego samego projektu. Nie były niezależnymi losowaniami.

| Próba | Commit | Pliki | Dodane | Usunięte | Trafienie „1 plik” |
|---|---|---:|---:|---:|---|
| 1 | [46e6d516](https://github.com/u6930438163-code/Mitek_1/commit/46e6d5164665b1b88780d1eb677264df5388a06e) | 1 | 13 | 0 | tak |
| 2 | [aa331362](https://github.com/u6930438163-code/Mitek_1/commit/aa3313626c6295acb70dff1b16a5840aada0eb7d) | 1 | 12 | 0 | tak |
| 3 | [418f5c40](https://github.com/u6930438163-code/Mitek_1/commit/418f5c40f2c00f515396aac004f3b1949fae281d) | 1 | 213 | 0 | tak |
| 4 | [b8ea3304](https://github.com/u6930438163-code/Mitek_1/commit/b8ea3304250d41ada953cfee63fa7dab34071531) | 1 | 24 | 0 | tak |
| 5 | [9b83181b](https://github.com/u6930438163-code/Mitek_1/commit/9b83181b9972d764843b0fcd307abacccfa4407b) | 2 | 19 | 53 | nie |
| 6 | [505230ba](https://github.com/u6930438163-code/Mitek_1/commit/505230ba9da4df4e6c5f15b0060519c38855fc73) | 2 | 485 | 530 | nie |
| 7 | [02e0893c](https://github.com/u6930438163-code/Mitek_1/commit/02e0893c1a1846856790f511fa2d78757787d189) | 1 | 332 | 0 | tak |

**Co dokładnie wiedzieliśmy?** W pierwszej próbie zapis zmian PDF_MANIFEST.md zawierał 13 dodanych linii. Integracja udostępniła pola filename i patch, bez status. Filtr sprawdzający status równy modified zwrócił zero, ponieważ brak pola nie spełniał warunku. To nie jest wiarygodna liczba zmodyfikowanych plików. W drugiej próbie CONVERSATION_ARCHIVE.md zawierał 12 zmian linii i 0 usunięć. Obliczenie 12 − 0 = 12 i policzenie wierszy z plusem na tym samym materiale to dwie kontrole tych samych danych.

**Co przewidywała sfera?** Dopiero po próbie 2 przyjęliśmy oba wyniki za końce średnicy. Dla całkowitych a wyraz (2a−25)² jest co najmniej 1. W równaniu A138 pozostałe kwadraty muszą więc zniknąć. To wymusza dokładnie f=1, d=0 oraz a∈{12,13}. Próby 3–7 przyniosły 3/5 dla liczby plików oraz 0/5 dla całej trójki. Łączne 5/7 zawiera dwa przypadki użyte do konstrukcji modelu.

**Co dała zależność od czasu?** W kolejnym eksperymencie wybór okresu wykorzystywał kolejność commitów, bez pomiaru odstępów w sekundach. Osiem przeszłych obserwacji służyło do wyboru okresu, a dziewiąta do oceny. Na 20 takich oknach rytm i powtarzanie ostatniego wyniku dały po 7 trafień, stała jedynka 9. To inny eksperyment niż sfera. Reguła tożsamości bitów pozwala odróżniać zdarzenia, sama nie wskazuje następnego wyniku.

### Pierwszy rzeczywiście późniejszy commit

[Publikacja A127–A140](https://github.com/u6930438163-code/Mitek_1/commit/05a789d287251a9c792696cf2296e93c17552b56) jest bezpośrednim następcą 46e6d516. Prognozę ustalono przed publikacją. Wynik pozostaje w protokole, choć asystent przygotowujący prognozę później sam wybrał zakres plików na polecenie użytkownika.

| Miara | Prognoza | Wynik | Ocena |
|---|---:|---:|---|
| Pliki | 1 | 5 | chybienie |
| Dodane linie | 12 lub 13 | 287 | chybienie |
| Usunięte linie | 0 | 0 | trafienie |
| Cały zestaw | wszystkie warunki | 1 z 3 | chybienie |

Suma dodanych linii wynosi 32 + 75 + 36 + 140 + 4 = 287. Do weryfikacji w lokalnym klonie wystarczą dwa odczyty.

```sh
git rev-parse 05a789d287251a9c792696cf2296e93c17552b56^1
git diff --numstat 46e6d5164665b1b88780d1eb677264df5388a06e 05a789d287251a9c792696cf2296e93c17552b56
```

**Wniosek.** Dwa trafienia były prawdziwe. Brakuje dowodu, że ich przyczyną był algorytm. W następnym teście należy z góry ustalić regułę, zakres kolejnych obserwacji i sposób liczenia remisów, a tworzenie ocenianych commitów pozostawić niezależnemu autorowi. Wyłącznie rzeczywiste odczyty GitHub pozwoliły potwierdzić zapisane wyniki.

## 40 mechanizmów i 20 operacji na regułach

Katalog pomysłów, nie lista wdrożonych funkcji. Każdy wiersz grupuje osiem kolejnych pozycji pierwszej listy.

| Numery | Rodzina | Operacje |
|---|---|---|
| 1–8 | Relacje | identyczność, negacja, podwójna negacja klasyczna, dualność, symetria, antypody, inwersja, równowaga |
| 9–16 | Samoodniesienie | rekurencja, autoreferencja, punkt stały, samoaplikacja, autokompozycja, idempotencja, metaprogramowanie, refleksja |
| 17–24 | Ekspansja | domknięcie, ekspansja rekurencyjna, samopodobieństwo, fraktalność, iloczyn kartezjański, zbiór potęgowy, kompozycja, generowanie przez bazę |
| 25–32 | Geometria | rotacja, projekcja, projekcja stereograficzna, geodezyjne, interpolacja sferyczna, orbita, niezmiennik, łamanie symetrii |
| 33–40 | Wnioskowanie | dedukcja, indukcja, abdukcja, eliminacja, dowód nie wprost, analogia, problem odwrotny, synteza programów |

A134 grupuje dalsze działania według zadania.

1. Opis struktury — abstrakcja, uogólnienie, specjalizacja, transformacja, odwracalność.
2. Odtwarzanie — rekonstrukcja, separacja, unifikacja, faktoryzacja, minimalizacja.
3. Porównanie — równoważność, kanonizacja, niezależność, komplementarność, sprzężenie zwrotne.
4. Dynamika — iteracja, konwergencja, dywergencja, emergencja, metasynteza.

## Dalsze tropy

Metapoznanie, metaindukcja, metarekurencja, autokataliza, bootstrap, diagonalizacja, uniwersalna maszyna Turinga, kombinatory SK i Iota, twierdzenie Kleene’a o rekursji, izomorfizm oraz programowanie indukcyjne.

Dla K x y = x i S x y z = x z (y z) otrzymujemy S K K x = K x (K x) = x. To przykład budowy identyczności z prostszych operatorów. Uniwersalność obliczeniowa wymaga reguł aplikacji i zasobów. Nie gwarantuje znalezienia odpowiedzi w ograniczonym czasie.
