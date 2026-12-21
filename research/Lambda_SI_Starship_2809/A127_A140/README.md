# Lambda SI • Starship 2809 • A127–A140

Koncepcja projektu i zasada „bit bitowi nierówny” — Mateusz Mitek. Opracowanie i prototyp eksperymentalny z pomocą ChatGPT, 21 grudnia 2026. Numery są roboczymi nazwami z rozmowy. Podstawowe tożsamości i twierdzenia matematyczne są znane niezależnie od projektu.

Uruchom w tym katalogu `python3 lambda_demo.py` (Python 3.10+, bez zależności i sieci). [Kod](lambda_demo.py) • [Dane](history.csv) • [Katalog mechanizmów](MECHANIZMY.md). Moduł badawczy działa oddzielnie od aplikacji, bez wdrażania modelu, dostępu do terminala użytkownika ani modyfikacji GUI.

## Bit bitowi nierówny — czas i tożsamość

Rozróżniamy wartość b ∈ {0,1}, wystąpienie e = (źródło, czas_ns, kolejność, b) i znaczenie w kontekście. Klucz zdarzenia to pierwsze trzy pola. Źródło powinno oznaczać konkretną sesję nadawcy, zwłaszcza po restarcie licznika. Czas jest parametrem eksperymentu. Nie zakładamy synchronizacji zegarów między maszynami.

| Źródło | Czas | Numer | Bit | Interpretacja |
|---|---:|---:|---:|---|
| Eira | 10 | 0 | 1 | pierwsze zdarzenie |
| Eira | 11 | 1 | 1 | ta sama wartość w nowej chwili |
| Eira | 11 | 2 | 1 | osobne zdarzenie w tej samej chwili |
| Eira | 11 | 2 | 1 | duplikat trzeciego |
| Eira | 11 | 2 | 0 | konflikt z trzecim, przerwij odczyt |

Funkcja snapshot przyjmuje wyłącznie zdarzenia z t ≤ T. Dla pierwszych czterech wierszy T=10 daje jeden wpis, T=11 daje trzy. Sortowanie po źródle rozstrzyga remis technicznie, nie dowodzi przyczynowości. Dla spóźnionych danych trzeba osobno zapisać czas otrzymania, aby odtworzyć wiedzę dostępną w danej chwili. Zdarzenia nie zmieniają praw algebry Boole’a.

## Od kropki do mechanizmów

| ID | Konstrukcja | Znaczenie i granica |
|---|---|---|
| A127 | Kropka i słowo | Bieguny (0,0,±1). Dla t∈[0,1], φ∈[0,2π) punkt to (sin(πt)cos φ, sin(πt)sin φ, cos(πt)). Oba parametry dostarczamy jawnie. |
| A128 | Sfera zasad | Równowaga a+b=1 i interpolacja (1−t)A+tB. Odcinek między biegunami przechodzi przez środek. Aby pokryć sferę, potrzebujemy parametryzacji A127. |
| A129 | Dwa identyczne mechanizmy | Start M₀={M}. Dodawaj G(a,b) dla par z bieżącego zbioru. G(M,M)=M oznacza zastój. Wspólny typ wejść i wyników jest konieczny do iteracji. |
| A130 | Transformacje | Rodzina Tₚ(M) indeksowana sferą. Różne położenia mogą opisywać identyczne działanie. |
| A131 | Selekcja | Porównaj oryginał i wariant na oddzielnych danych. MVE ocenia poprawność, koszt, pamięć, odkrywanie metod i stabilność. Zachowaj poprzednią wersję. |
| A132 | Samogenerowanie | Mₙ₊₁=G(Mₙ,Tₚ(Mₙ)). Ustal budżet iteracji, deduplikację i warunek zakończenia. To propozycja, bez autonomicznej zmiany kodu. |
| A133 | Generator logiki | Domknięcie NAND dla dwóch wejść osiąga 16 tabel. Dowód i przykład niżej. |
| A134 | Wiedza o regułach | Kₙ₊₁=Kₙ∪V(G(Kₙ,Kₙ)). V przepuszcza tylko zweryfikowane wnioski. Historia może rosnąć, błędne wnioski wymagają oznaczenia jako wycofane. |
| A135 | Możliwości cyfrowe | Każdy skończony zapis binarny ma indeks. Dostęp do indeksów nie rozstrzyga zachowania programów. |
| A136 | Antysfera | Antypoda −p ma tę samą normę, −S²=S². Dopełnienie logiczne Ω∖A jest inną operacją. Brak danych nie jest dowodem fałszu. |
| A137 | Równanie całości | Ω=A∪(Ω∖A), przecięcie części jest puste. Dla A=∅ odzyskujemy wcześniej określone Ω. select odrzuca kandydatów łamiących warunki. |
| A138 | Sfera przewidywań | Dwa wyniki jako końce średnicy. Test historyczny poniżej. |
| A139 | Punkt 0D | P₀(x,t)=1 dla każdego stanu i chwili jako konwencja. Stała nie różnicuje kandydatów. Zdarzenia mają własny czas. |
| A140 | Tłumaczenie | Rozpoznaj pojęcie w kontekście, następnie wybierz etykietę języka docelowego. Przy niepewności HOLD. |

## „Trik na wszystko w cyfrowym świecie”

1. Zapisz ciąg bitów b jako liczbę binarną z poprzedzającą jedynką i odejmij 1. Pusty ciąg ma numer 0, „0” ma 1, „1” ma 2, „00” ma 3. Odwrotność dodaje 1 i usuwa pierwszą jedynkę. Prefiks chroni zera wiodące.
2. Dla n≥0 weź p=((1−n²)/(1+n²), 2n/(1+n²), 0). Suma kwadratów wynosi 1, bo (1−n²)²+4n²=(1+n²)². Odzyskaj n=y/(1+x). Przykładowo „1” trafia w (−3/5,4/5,0). Ułamki są dokładne. Test obejmuje wszystkie 8191 ciągów do długości 12.
3. Kodowanie zajmuje przeliczalny fragment równika. Każdy skończony program da się zapisać, ale wiele ciągów nie jest poprawnymi programami. Długość reprezentacji i koszt obliczeń rosną. Nie wynika z tego kompresja do stałej liczby bitów, rozstrzygnięcie problemu stopu ani poznanie brakującej informacji.

## „Hakowanie” reguł i kontrola danych

W tym projekcie chodzi o znalezienie krótkiej konstrukcji wyjaśniającej zachowanie jawnego modelu. Przykład to odkrycie negacji przez podanie identycznych wejść na bramkę N(a,b)=¬(a∧b).

- NOT(x)=N(x,x). AND(x,y)=N(N(x,y),N(x,y)). OR(x,y)=N(N(x,x),N(y,y)).
- W kolejności 00,01,10,11 wejścia mają tabele 0011 oraz 0101. Kod łączy pary przez NAND, ogranicza wynik do czterech bitów i zapisuje po jednym wyrażeniu dla każdej nowej tabeli. Są najwyżej 2⁴=16 tabel. Znalezienie wszystkich 16 kończy dowód dla dwóch zmiennych.
- Uruchom `python3 -c "from lambda_demo import nand_closure; print(nand_closure()[6])"`, aby zobaczyć syntezę XOR (0110). Wyrażenie nie musi być najkrótsze. Sama selekcja A137 wymaga warunków, które odróżniają szukaną tabelę.
- Drugi przykład to kontrola integralności historii. Powtórzenie klucza z identycznym bitem jest idempotentne. Inny bit pod tym samym kluczem powoduje wyjątek. To wykrywa sprzeczność w otrzymanych danych, bez ustalania autentyczności nadawcy. Kod działa na lokalnych przykładach i nie uzyskuje dostępu do cudzych systemów.

## A138 i porównanie rytmu

[Stan bazowy main](https://github.com/u6930438163-code/Mitek_1/commit/46e6d5164665b1b88780d1eb677264df5388a06e). W history.csv offset k to k przejść do pierwszego rodzica. Kolumny added i removed zliczają linie zmian w dostępnych fragmentach diff. Puste pola oznaczają brak pełnych fragmentów, nie zero. Do testu rytmu wystarcza liczba plików.

Dwa początkowe typy „1 plik” były zgadywaniem. Obserwacje (f,a,d)=(1,13,0) oraz (1,12,0) posłużyły do dopasowania sfery 4(f−1)²+(2a−25)²+4d²=1. Dla liczb całkowitych jedynymi punktami są te dwa wyniki. Stąd brak możliwości przewidzenia innej liczby linii tą regułą.

| Próba | Trafienia |
|---|---:|
| Offsety 2–6, tylko liczba plików | 3/5 |
| Offsety 2–6, pełna sfera | 0/5 |
| Offsety 26 do 7, rytm | 7/20 |
| Te same próby, powtórzenie poprzedniej liczby | 7/20 |
| Te same próby, stale jeden plik | 9/20 |

W każdym kroku bierz osiem wcześniejszych commitów, od najnowszego. Dla przesunięć k=1…4 policz odsetek zgodnych par oddalonych o k. Wybierz najwyższy odsetek, przy remisie mniejsze k. Prognozą jest liczba plików sprzed k kroków. To uproszczona próba inspirowana rytmem, bez implementacji A97-Omega. Nie wykazała przewagi. Okna zachodzą na siebie. Prób nie należy traktować jako niezależnych.

Prognoza przyszła pozostała ustalona przed publikacją: 1 plik, 12 lub 13 dodanych linii i 0 usuniętych. Jeżeli pierwszy następca stanu bazowego zawiera niniejsze materiały, raportuj go zgodnie z protokołem i oznacz jako zależny od autora eksperymentu. Nie podmieniaj go na późniejszy commit. Kolejny niezależny test wymaga osobnego ustalenia próby.

## A140 w praktyce

[Słownik walijsko-angielski](https://www.kimkat.org/amryw/1_vortaroy/geiriadur_cymraeg_a_saesneg_BAEDD_e_1072e.htm) rozróżnia eira (śnieg) oraz Eira (imię). Dla pojęcia śniegu słownik WORDS zawiera 20 etykiet. Imię zostaje bez zmian. Bez wskazania sensu funkcja zwraca None. Test sprawdza spójność mapowania, nie jakość tłumaczenia tekstu. Następny krok to osobny zbiór zdań z ręcznie oznaczonym sensem i pomiar błędów oraz odsetka HOLD.

## Antysfera i „nigdzie”

[Brak dwóch punktów, dopełnienie i stan HOLD](ANTYSFERA.md) — cztery przypadki z kropką, słowem i punktem na równiku.
