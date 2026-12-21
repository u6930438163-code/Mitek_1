# Lambda SI • załączniki i wykresy

21 grudnia 2026 · Mateusz Mitek · [Główny opis projektu](../README.md)

### Pełna lista V69

[Indeks 63 źródeł i odtwarzanie](V69/README.md) · [Mapa metod](V69/METODY.md). Dla kompletu z inwentarza uruchom `python3 V69/restore_inventory.py` z katalogu załączników. Siedem pozycji pokrywa się z wcześniejszym zbiorem.

### Pakiet podstawowy

W katalogu [pdfs](pdfs) dostępnych jest bezpośrednio 21 PDF. Dwa dodatkowe dokumenty A97 w [parts](parts) zapisano bezstratnie w dziewięciu częściach każdy. Po pobraniu repozytorium wejdź do tego katalogu i uruchom `python3 restore.py`. Skrypt sprawdza [sumy plików](SHA256SUMS.txt), odtwarza obie wersje i porównuje je z [sumami oryginałów](ORIGINALS.txt). Nie zastąpi istniejącego pliku. Zawartość A97_original_draft_PL.zip odpowiada jednej z wersji. Pominięto powtórzone kopie tych samych dokumentów.

## Mapa materiałów

- A97, Blindspot, MR97, kombinatoryka, ekspansja pola i SI niesekwencyjna opisują źródłowe założenia badawcze.
- A101–A103 obejmują wersje PL i EN oraz [pakiet projektów i zrzutów ekranu](code/A97_A101_A102_A103_projects.zip). [Osobna próba punktu 0D](code/A103_test_punktu_0D.zip) zawiera też wyniki.
- A107 V29 obejmuje architekturę, budowę VM, weryfikację i polecenie projektowe. V66–V69 obejmują specyfikację, zalety, archiwum ustaleń, katalog, [dokumentację zbiorczą](pdfs/SI_Lambda_Master_V69_Dokumentacja.pdf) i [prototyp](code/SI_Lambda_V69_reference.py).
- [Kod, testy i zachowane wyniki](code) oraz [A127–A140](../A127_A140) pozostają oddzielone od działającego klienta. Zweryfikowano listę 63 PDF oraz numerację 210 pozycji. Pełnej listy 97 projektów nie potwierdzono.

## Tożsamość i pamięć

W modelu A139 wspólny punkt odniesienia pozostaje stały. Tożsamość zdarzenia opisuje trójka (źródło, czas, numer). Gdy dwa bity mają wartość 1 i ten sam czas, rozróżnia je jeszcze numer. Trzeci i czwarty odczyt mają wspólny klucz oraz wartość. Ten przypadek jest przykładem, a nie pomiarem działania VM.

![Tożsamość czterech odczytów](charts/identity.png)

Zbiór kluczy w tym przykładzie rośnie od zera do trzech. Ponowny odbiór tego samego zdarzenia nie zwiększa liczby wpisów. Zmiana jego wartości przy tym samym kluczu wywołuje konflikt. Stałość identyfikatora obiektu i zmiany jego historii należy testować osobno.

![Pamięć po usunięciu duplikatu](charts/memory.png)

## Eksperyment z historią Git

![Trafienia na 20 próbach](charts/results.png)

Wykres korzysta z [danych źródłowych](../A127_A140/history.csv). Uproszczona reguła rytmu osiągnęła 7/20, tak samo jak powtórzenie poprzedniego wyniku. Stała prognoza jednego pliku dała 9/20. [Protokół](../A127_A140/MECHANIZMY.md) wyjaśnia dobór prób. Odtworzenie wykresów wymaga Pythona 3.10+ i Matplotlib.

## Powtórzenie kontroli

```sh
python3 restore.py
python3 code/SI_Lambda_V69_reference.py
python3 -m unittest discover -s code -p 'test_*.py'
python3 ../A127_A140/lambda_demo.py
python3 charts/plot.py
```

W przebiegu kontrolnym zaliczono 9 kontroli V69 oraz 45 testów (10 A104–106, 16 A107, 7 A113–114 i 12 A115–126). Archiwalne pliki wynikowe pozostają niezmienione. Różne wersje Matplotlib mogą wygenerować inne bajty PNG. Weryfikuj sumy przed ponownym rysowaniem.

## Galeria i katalog V69

[10 zrzutów rozmów](gallery/README.md) · [210 pozycji z opisami](../KATALOG_210.md) · [JSON](../KATALOG_210.json)

Numeracja 001–210 została sprawdzona w tomie IV. Kompletność katalogu nie oznacza wdrożenia wszystkich funkcji.
