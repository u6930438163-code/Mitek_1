# Lambda SI • plan weryfikacji 100 właściwości

Nazwy i numeracja pochodzą z rozmowy z 21 grudnia 2026. Kryteria to nowe propozycje operacyjne. [JSON](WLASCIWOSCI_100.json) zachowuje identyfikatory, działy i nazwy. Numeracja jest odrębna od [katalogu 210 funkcji](KATALOG_210.md).

39 pozycji ma odnośnik do testu przykładu lub kontrprzykładu. Jeden test może ilustrować kilka pozycji. 61 pozycji pozostaje bez przypisanego testu w czterech sprawdzonych zestawach. Wynik testu dotyczy wyłącznie warunków zapisanych w jego kodzie. Nie świadczy o wdrożeniu danej funkcji w działającej SI.

Uruchom w tym katalogu `python3 -m unittest discover -s attachments/code -p "test_*.py"`. W sprawdzonym przebiegu przeszło 45 testów. [Zakres A108–A126](ZRODLA_A108_A126.md).

## Fundament matematyczny

| Nr | Właściwość | Proponowana kontrola | Przykład |
|---|---|---|---|
| 1 | Jedność sferyczna | Sprawdź, czy równe udziały 1/n sumują się do jedności. | [test_uniform](attachments/code/test_A113_A114.py#L10) |
| 2 | Komplementarność | Odtwórz x z y = 1 − x. | [test_complement](attachments/code/test_A113_A114.py#L5) |
| 3 | Równowaga idealna | Sprawdź, kiedy x = 1 − x na siatce wymiernej. | [test_complement](attachments/code/test_A113_A114.py#L5) |
| 4 | Niezmiennik globalny | Przesuń udziały o przeciwne wartości i sprawdź zachowanie sumy. | [test_A115](attachments/code/test_A115_A126.py#L6) |
| 5 | Dokładna arytmetyka | Porównaj sumę ułamków z dokładną jednością bez tolerancji. | [test_partition](attachments/code/test_A113_A114.py#L12) |
| 6 | Algebra 97 | Sprawdź x + (97 − x) dla x od 0 do 97. | [test_exact](attachments/code/test_A104_A106.py#L10) |
| 7 | Uniwersalizacja algebry | Powtórz podział dla różnych dodatnich podstaw N. | Do opracowania |
| 8 | Minimalna asymetria | Dla nieparzystego N porównaj dwa najbliższe podziały całkowite. | Do opracowania |
| 9 | Normalizacja | Podziel trzy nieujemne składniki przez ich dodatnią sumę. | [test_partition](attachments/code/test_A113_A114.py#L12) |
| 10 | Deterministyczność | Porównaj przebiegi sprzężenia o tym samym stanie początkowym. | [test_coupling_repeatability](attachments/code/test_A107_extended.py#L42) |
| 11 | Niezależność od wag wyuczonych | Uruchom operator bez parametrów pochodzących z treningu. | Do opracowania |
| 12 | Weryfikowalność | Zapisz dziedzinę, założenia i dowód albo kontrprzykład. | Do opracowania |

## Wszechsferyczność

| Nr | Właściwość | Proponowana kontrola | Przykład |
|---|---|---|---|
| 13 | Sfera dwuelementowa | Sprawdź sumę pary (x, 1−x) dla x z przedziału jednostkowego. | [test_complement](attachments/code/test_A113_A114.py#L5) |
| 14 | Uniwersalny podział | Porównaj liczebności podzbioru i dopełnienia w skończonym zbiorze. | [test_subsets](attachments/code/test_A113_A114.py#L20) |
| 15 | Sfera wewnątrz sfery | Rozdziel oba udziały ponownie i sprawdź sumę czterech liści. | [test_hierarchy](attachments/code/test_A113_A114.py#L16) |
| 16 | Wszechsferyczność w górę | Zsumuj dzieci i odzyskaj udział rodzica. | [test_A117](attachments/code/test_A115_A126.py#L14) |
| 17 | Wszechsferyczność w dół | Podziel udział x według parametru p. | [test_A117](attachments/code/test_A115_A126.py#L14) |
| 18 | Nieskończoność hierarchiczna | Zdefiniuj krok indukcyjny dla dowolnej głębokości i osobny limit wykonania. | Do opracowania |
| 19 | Jedność wielopoziomowa | Sprawdź sumę liści po kolejnych podziałach. | [test_A126](attachments/code/test_A115_A126.py#L41) |
| 20 | Skalowalność strukturalna | Zmierz czas i pamięć dla rosnącej głębokości drzewa. | Do opracowania |
| 21 | Lokalność relacyjna | Zmień relację lokalną i sprawdź, które węzły się zmieniły. | Do opracowania |
| 22 | Globalność relacyjna | Porównaj wynik globalny z agregacją wyników lokalnych. | Do opracowania |
| 23 | Samopodobieństwo | Powtarzaj regułę połowienia na kolejnych poziomach. | [test_A126](attachments/code/test_A115_A126.py#L41) |
| 24 | Uniwersalny operator Lambda | Sprawdź zachowanie sumy po podziale jednego z dwóch udziałów. | [test_A125](attachments/code/test_A115_A126.py#L38) |

## Transformacja i rytmika

| Nr | Właściwość | Proponowana kontrola | Przykład |
|---|---|---|---|
| 25 | Transformacja sferyczna | Przenieś masę między elementami bez zmiany ich sumy. | [test_A115](attachments/code/test_A115_A126.py#L6) |
| 26 | Odwracalność | Odwróć zmianę przy zachowaniu jej parametru. | [test_A116](attachments/code/test_A115_A126.py#L10) |
| 27 | Rytm dwustanowy | Zbadaj okres przejść x ↔ 1−x z wyjątkiem punktu stałego. | Do opracowania |
| 28 | Inwolucja | Zastosuj dopełnienie dwukrotnie i porównaj ze stanem wejściowym. | [test_A120](attachments/code/test_A115_A126.py#L22) |
| 29 | Samodopasowanie | Porównaj błąd względem różnych celów po ustalonej liczbie kroków. | Do opracowania |
| 30 | Samorównoważenie | Sprawdź, czy odległość od 1/2 maleje poza punktem stałym. | [test_A121](attachments/code/test_A115_A126.py#L25) |
| 31 | Kontrakcja | Sprawdź dwukrotną redukcję odchylenia w jednym kroku. | [test_A121](attachments/code/test_A115_A126.py#L25) |
| 32 | Stabilność | Sprawdź przypadek wzrostu wartości mimo sprzężenia zwrotnego. | [test_feedback_not_stability](attachments/code/test_A107_extended.py#L46) |
| 33 | Rytm deterministyczny | Porównaj dwie sekwencje faz z tym samym ziarnem i parametrami. | Do opracowania |
| 34 | Kontrola ewolucji | Odrzuć zmianę naruszającą kryteria jakości i odtwórz wersję bazową. | Do opracowania |

## Logika i rewizja wiedzy

| Nr | Właściwość | Proponowana kontrola | Przykład |
|---|---|---|---|
| 35 | Separacja aksjomatów | Oddziel wpisy dla tego samego zdania w dwóch kontekstach. | [test_scope](attachments/code/test_A104_A106.py#L3) |
| 36 | Wielomodelowość | Sprawdź, czy modele zachowują różne wartości tego samego zdania. | Do opracowania |
| 37 | Detekcja sprzeczności | Porównaj dwie oceny logiczne i oznacz niezgodność. | [test_conflict](attachments/code/test_A104_A106.py#L6) |
| 38 | Rewizja wiedzy | Sprawdź warunek wyzwalający rewizję w modelowym przebiegu. | [test_revision](attachments/code/test_A107_extended.py#L16) |
| 39 | Autokorekta | Oceń poprawkę na niezależnym przykładzie przed jej zatwierdzeniem. | Do opracowania |
| 40 | Ochrona aksjomatów | Sprawdź, czy rewizja pozostawia chronione założenia bez zmian. | Do opracowania |
| 41 | Analiza kontrprzykładów | Porównaj dwa różne podziały o tej samej sumie. | [test_counterexamples](attachments/code/test_A113_A114.py#L26) |
| 42 | Izolacja błędów | Zmień wpis w jednym zakresie i sprawdź drugi. | [test_scope_isolation](attachments/code/test_A107_extended.py#L14) |
| 43 | Logika przyczynowa | Sprawdź skutek kontrolowanej zmiany jednej przyczyny. | Do opracowania |
| 44 | Kontrola niesprzeczności | Zablokuj jednoczesne potwierdzenie i wykluczenie tego samego faktu. | Do opracowania |
| 45 | Weryfikacja hipotez | Zapisz przewidywanie przed niezależnym pomiarem. | Do opracowania |
| 46 | Kontrolowana zmiana wiedzy | Dla każdej rewizji zapisz poprzednią wartość i uzasadnienie. | Do opracowania |

## Metapoznanie A105

| Nr | Właściwość | Proponowana kontrola | Przykład |
|---|---|---|---|
| 47 | Autoanaliza | Porównaj opis działania z dziennikiem rzeczywistych operacji. | Do opracowania |
| 48 | Autopredykcja | Przed próbą zapisz oczekiwany wynik własnego działania. | Do opracowania |
| 49 | Samodiagnostyka | Wprowadź znany błąd w danych testowych i sprawdź diagnozę. | Do opracowania |
| 50 | Ocena własnych wyników | Porównaj samoocenę z niezależnym wynikiem. | Do opracowania |
| 51 | Metapamięć | Odtwórz źródło i czas zapisu wybranej informacji. | Do opracowania |
| 52 | Samokontrola | Przerwij próbę po przekroczeniu budżetu kroków. | Do opracowania |
| 53 | Sprzężenie zwrotne | Porównaj przebieg z informacją zwrotną i bez niej. | Do opracowania |
| 54 | Adaptacja strategii | Zmień strategię po błędzie i zmierz wynik na nowych danych. | Do opracowania |
| 55 | Analiza własnych ograniczeń | Sprawdź wstrzymanie odpowiedzi przy braku danych. | Do opracowania |
| 56 | Niezależność metapoznania | Porównaj ocenę modułu kontrolnego z niezależną oceną zewnętrzną. | Do opracowania |

## Tożsamość dynamiczna A106

| Nr | Właściwość | Proponowana kontrola | Przykład |
|---|---|---|---|
| 57 | Tożsamość relacyjna | Rozróżnij dwie instancje według ścieżek ich pochodzenia. | [test_fork](attachments/code/test_A104_A106.py#L14) |
| 58 | Ciągłość identyfikatora | Sprawdź, czy zmiana stanu zachowuje identyfikator korzenia. | Do opracowania |
| 59 | Niezależność od nazwy | Zmień nazwę i ponownie odczytaj identyfikator. | Do opracowania |
| 60 | Niezależność od awatara | Zmień grafikę profilu bez zmiany klucza instancji. | Do opracowania |
| 61 | Przenośność tożsamości | Porównaj historię i identyfikator przed migracją i po niej. | Do opracowania |
| 62 | Historia przyczynowa | Sprawdź przechodniość relacji przodka w drzewie historii. | [test_ancestry](attachments/code/test_A107_extended.py#L19) |
| 63 | Rozpoznawanie rozwidleń | Rozpoznaj odrębne gałęzie o wspólnym przodku. | [test_fork_counterexample](attachments/code/test_A107_extended.py#L23) |
| 64 | Integralność kryptograficzna | Sprawdź odrzucenie zmienionej wiadomości w przykładzie HMAC. | [test_hmac_mutation](attachments/code/test_A107_extended.py#L26) |
| 65 | Ochrona przed podszywaniem | Sprawdź odrzucenie znacznika utworzonego z innym kluczem. | [test_hmac](attachments/code/test_A104_A106.py#L22) |
| 66 | Ochrona przed powtórzeniami | Odrzuć powtórzenie przyjętego numeru w jednej sesji. | [test_replay_guard](attachments/code/test_A107_extended.py#L33) |
| 67 | Rozdzielenie stanu i tożsamości | Porównaj zmienny stan i stały identyfikator po restarcie. | Do opracowania |
| 68 | Sprzężenie Ω–Ψ | Zmień jeden składnik i sprawdź reakcję drugiego w modelu sprzężenia. | [test_coupling_sensitivity](attachments/code/test_A107_extended.py#L39) |

## Pamięć i informacja

| Nr | Właściwość | Proponowana kontrola | Przykład |
|---|---|---|---|
| 69 | Ekspansja pamięci | Sprawdź przykład, w którym wzrost liczby wpisów obniża trafność. | [test_memory_growth_not_accuracy](attachments/code/test_A107_extended.py#L50) |
| 70 | Kontrolowana ekspansja | Odrzuć wpis bez źródła i zachowaj powód odrzucenia. | Do opracowania |
| 71 | Pamięć hierarchiczna | Odtwórz szczegół na podstawie ścieżki w hierarchii. | Do opracowania |
| 72 | Pamięć relacyjna | Wyszukaj wpis według relacji z innym wpisem. | Do opracowania |
| 73 | Pamięć autobiograficzna | Odtwórz kolejność działań jednej instancji. | Do opracowania |
| 74 | Rekonstrukcja stanu | Porównaj stan po odtworzeniu dziennika z migawką. | Do opracowania |
| 75 | Kodowanie binarne | Sprawdź kodowanie ciągów z zerami wiodącymi. | [test_A122](attachments/code/test_A115_A126.py#L30) |
| 76 | Agregacja informacji | Porównaj agregat z sumą elementów wejściowych. | Do opracowania |
| 77 | Dekompozycja informacji | Odtwórz części z zapisu zachowującego granice elementów. | Do opracowania |
| 78 | Kompresja relacyjna | Porównaj rozmiar danych i reguły z rozmiarem pierwotnego zapisu. | Do opracowania |

## Bezpozycyjność i topologia

| Nr | Właściwość | Proponowana kontrola | Przykład |
|---|---|---|---|
| 79 | Punkt 0D | Oddziel pojedynczy punkt od zbioru dwóch punktów. | [test_point](attachments/code/test_A104_A106.py#L12) |
| 80 | Wszechobecność logiczna | Sprawdź koszt jawnego przypisania wspólnego odniesienia do n węzłów. | [test_global_reference_not_zero_cost](attachments/code/test_A107_extended.py#L52) |
| 81 | Bezpozycyjność | Zmień kolejność węzłów bez zmiany relacji. | Do opracowania |
| 82 | Wspólny punkt odniesienia | Sprawdź, czy węzły rozpoznają ten sam identyfikator odniesienia. | Do opracowania |
| 83 | Niejawna topologia | Porównaj sąsiadów wyznaczonych regułą z jawną listą. | Do opracowania |
| 84 | Redukcja redundancji | Zlicz duplikaty przed i po scaleniu identycznych relacji. | Do opracowania |
| 85 | Redukcja kosztu reprezentacji | Zmierz liczbę bajtów reguły i jawnej macierzy. | Do opracowania |
| 86 | Niezależność od geometrii | Zmień współrzędne przy stałym grafie i porównaj odpowiedzi. | Do opracowania |
| 87 | Wirtualna sieć relacyjna | Sprawdź liczbę nieuporządkowanych par w modelu pełnej sieci. | [test_A124](attachments/code/test_A115_A126.py#L36) |
| 88 | Uniwersalny dostęp logiczny | Sprawdź dostęp do wspólnego punktu dla każdego uprawnionego węzła. | Do opracowania |

## Architektura Lambda SI

| Nr | Właściwość | Proponowana kontrola | Przykład |
|---|---|---|---|
| 89 | Modularność | Wymień moduł bez zmiany kontraktu wyjścia. | Do opracowania |
| 90 | Komplementarność modułów | Porównaj wynik łączny i wyniki oddzielnych modułów. | Do opracowania |
| 91 | Analiza ablacyjna | Wyłącz pojedynczy moduł i zmierz zmianę na tej samej próbie. | Do opracowania |
| 92 | Rozszerzalność | Dodaj operator i powtórz poprzednie testy regresji. | Do opracowania |
| 93 | Reprodukowalność | Odtwórz wynik w drugim środowisku ze spisu wersji. | Do opracowania |
| 94 | Audytowalność | Powiąż wynik z wersją kodu, danymi i czasem próby. | Do opracowania |
| 95 | Formalizacja ewolucji | Zapisz zmianę każdej składowej wektora jakości MVE. | Do opracowania |
| 96 | Architektura neuro-symboliczna | Porównaj wynik modelu językowego z regułą formalną. | Do opracowania |
| 97 | Autonomia funkcjonalna | Zmierz ukończenie zadania bez interwencji w ustalonym zakresie. | Do opracowania |
| 98 | Kontrola integralności | Porównaj sumę pliku z manifestem przed importem. | Do opracowania |
| 99 | Uniwersalny stan Lambda | Odtwórz stan z wersjonowanej reprezentacji i porównaj pola. | Do opracowania |
| 100 | Uniwersalny formalizm relacyjny | Sprawdź tę samą operację relacyjną w dwóch odrębnych dziedzinach. | Do opracowania |
