# Katalog mechanizmów Lambda SI

## „Hacking” w eksperymencie GitHub

Mateusz Mitek użył tej nazwy w rozmowie o dwóch trafieniach. Pytanie brzmiało, czy da się przewidzieć cechę danych przed ich odczytaniem. Asystent dwukrotnie obstawił jeden plik, najpierw dla stanu bazowego, potem dla jego rodzica. Obie odpowiedzi sprawdzono przez autoryzowaną integrację GitHub. Nie było wtedy reguły wyprowadzającej wynik z A137. Zgadywanie liczby plików nie dało dostępu do repozytorium. Samo odjęcie usunięć od łącznej liczby zmian jest kontrolą rachunkową.

Odczyt objął historię pierwszych rodziców i materiały projektu. Do publikacji służy ta sama integracja z uprawnieniami zapisu. Nie obchodzono uwierzytelnienia. W lokalnym klonie sprawdź zakres publikacji poleceniem `git log --first-parent --stat 46e6d5164665b1b88780d1eb677264df5388a06e..main -- research/Lambda_SI_Starship_2809`. Późniejsze zmiany również mogą się znaleźć w tym zakresie.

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
