# Lambda SI • inwentarz 63 dokumentów źródłowych

Zestaw liczy 752 strony i 291 452 158 bajtów. Wszystkie 63 pozycje z tabeli „Inwentarz aktualnie dostępnych źródeł” w [dokumencie V69](../pdfs/SI_Lambda_Master_V69_Dokumentacja.pdf) zostały dopasowane według SHA-256. Numer z pierwszej kolumny oznacza pozycję w inwentarzu. Numer w nawiasach pochodzi z tytułu projektu. Przykładowo 06 to [112] Dziedzina rytmiki. To odrębna numeracja od A112 i od [katalogu 210 funkcji](../../KATALOG_210.md).

[Mapa 20 metod z tomu II](METODY.md) · [A102 po polsku](../pdfs/A102_PL.pdf) · [A102 po angielsku](../pdfs/A102_EN.pdf)

[A102 v2](../code/A102_v2.zip) · [Porównanie wersji A102](../code/A102_porownanie.zip). Oba archiwa są również dostępne w postaci rozpakowanych materiałów w pakiecie zbiorczym A97–A103.

## Jak korzystać

Otwórz odnośnik PDF w tabeli albo odtwórz cały zestaw z lokalnego klonu. W katalogu tego indeksu uruchom:

```sh
python3 restore_inventory.py --check
python3 restore_inventory.py
```

Pierwsze polecenie sprawdza wszystkie źródła bez zapisu. Drugie tworzy katalog `recovered` z 63 dokumentami pod nazwami z inwentarza. Skrypt nie nadpisuje zmienionych plików. Numery w ostatniej kolumnie wskazują części do automatycznego połączenia. [Manifest JSON](manifest.json) zawiera kolejność, rozmiary i sumy kontrolne. Siedem pozycji odwołuje się do wcześniejszych załączników. Pozycja 60 odpowiada jednej z dwóch wersji Blindspot, wybranej według sumy z V69.

To archiwum materiałów autora. Zgodność bajtów nie potwierdza tez naukowych ani wdrożenia opisanych funkcji. Plan 97 projektów pozostaje osobnym celem.

| Lp. | Tytuł w V69 | PDF lub części |
|---|---|---|
| <a name="id-01"></a>01 | \[0\] \[IMPORTANT\] OS Pitagoras, aplikacja, koncepcja_261123_205802.pdf | [PDF](01.pdf) |
| <a name="id-02"></a>02 | \[104\] Sprzedawane aplikacje_260323_161857.pdf | [PDF](02.pdf) |
| <a name="id-03"></a>03 | \[106\] Zegarlicznik precyzyjny _260322_154029.pdf | [PDF](03.pdf) |
| <a name="id-04"></a>04 | \[107\] System komputerowy czasu rzeczywistego _260323_161038.pdf | [PDF](04.pdf) |
| <a name="id-05"></a>05 | \[10\] Poprawki zgodnie z ISOOSI_260126_211928.pdf | [PDF](05.pdf) |
| <a name="id-06"></a>06 | \[112\] Dziedzina rytmiki - nowe programowanie_261018_145208.pdf | [1](06.pdf.part00) · [2](06.pdf.part01) |
| <a name="id-07"></a>07 | \[119\] Równowaga matematyczna, Relacje - 8_260330_042313.pdf | [1](07.pdf.part00) · [2](07.pdf.part01) · [3](07.pdf.part02) · [4](07.pdf.part03) · [5](07.pdf.part04) · [6](07.pdf.part05) · [7](07.pdf.part06) · [8](07.pdf.part07) · [9](07.pdf.part08) |
| <a name="id-08"></a>08 | \[11\] Metodologia rozwiązywania równania_261119_151616.pdf | [PDF](08.pdf) |
| <a name="id-09"></a>09 | \[122\] Geometria samodopasowywująca_260402_171152.pdf | [PDF](09.pdf) |
| <a name="id-10"></a>10 | \[123\] Równania Mitka - najkrótsze i najdłuższe_260408_171807.pdf | [PDF](10.pdf) |
| <a name="id-11"></a>11 | \[126\] Projekt Proces kroku zerowego_260413_173128.pdf | [1](11.pdf.part00) · [2](11.pdf.part01) · [3](11.pdf.part02) |
| <a name="id-12"></a>12 | \[131\] Teoria Wieloświat - Multiversum - TRUE_260418_220433.pdf | [PDF](12.pdf) |
| <a name="id-13"></a>13 | \[132\] Matematyka Rezonansowa (MR97)_260425_020536.pdf | [PDF](../pdfs/%5B132%5D%20Matematyka%20Rezonansowa%20%28MR97%29_260425_020536.pdf) |
| <a name="id-14"></a>14 | \[133\] Równanie jako scenariusz i odwrotnie_260421_075757.pdf | [PDF](14.pdf) |
| <a name="id-15"></a>15 | \[134\] Dynamiczny typ równań nieliniowych_260421_093822.pdf | [1](15.pdf.part00) · [2](15.pdf.part01) |
| <a name="id-16"></a>16 | \[135\] Dynamiczna Semantyka_260528_174133.pdf | [PDF](16.pdf) |
| <a name="id-17"></a>17 | \[136\] Algorytm Bridge równaniascenariusze_260428_150017.pdf | [PDF](17.pdf) |
| <a name="id-18"></a>18 | \[137\] A97 cz 3_260504_221448.pdf | [PDF](../pdfs/%5B137%5D%20A97%20cz%203_260504_221448.pdf) |
| <a name="id-19"></a>19 | \[139\] Czujnik lambda_260425_093124.pdf | [PDF](19.pdf) |
| <a name="id-20"></a>20 | \[13\] \[Lucky\] Kombinatoryka - bezbłędny komputer_260424_193158.pdf | [PDF](../pdfs/%5B13%5D%20%5BLucky%5D%20Kombinatoryka%20-%20%20bezb%C5%82%C4%99dny%20komputer_260424_193158.pdf) |
| <a name="id-21"></a>21 | \[13\] \[NEW\] KOMBINATORYKA_LOGIKA - bez błędów syst__260315_224437.pdf | [PDF](21.pdf) |
| <a name="id-22"></a>22 | \[143\] Aksjomaty ekspansji pola - algebra_260503_014458.pdf | [PDF](../pdfs/%5B143%5D%20Aksjomaty%20ekspansji%20pola%20-%20algebra_260503_014458%281%29.pdf) |
| <a name="id-23"></a>23 | \[147\] Model ISO Secure sygnału cyfrowego_260504_191443.pdf | [PDF](23.pdf) |
| <a name="id-24"></a>24 | \[148\] A97 cz4_260828_132855.pdf | [PDF](../pdfs/%5B148%5D%20A97%20cz4_260828_132855%281%29.pdf) |
| <a name="id-25"></a>25 | \[153\] Statokinetyka_260506_173847.pdf | [PDF](25.pdf) |
| <a name="id-26"></a>26 | \[154\] Project REALITY-MONITOR_260506_214354.pdf | [PDF](26.pdf) |
| <a name="id-27"></a>27 | \[155\] Ścieżki nieskończoności Niewizualności_260519_120552.pdf | [PDF](27.pdf) |
| <a name="id-28"></a>28 | \[160\] Abstrakcyjna droga sieci neuronowej_260509_193241.pdf | [PDF](28.pdf) |
| <a name="id-29"></a>29 | \[167\] Projekt 38_260623_140739.pdf | [PDF](29.pdf) |
| <a name="id-30"></a>30 | \[168\] \[IMPORTANT\] SYSTEM OS _260731_174820.pdf | [PDF](30.pdf) |
| <a name="id-31"></a>31 | \[169\] PROJEKT ULTRA-DALENIE SIECIOWE_260718_194853.pdf | [PDF](31.pdf) |
| <a name="id-32"></a>32 | \[171\] Badanie logicznych aspektów sygnału cyfrowe_260719_112131.pdf | [PDF](32.pdf) |
| <a name="id-33"></a>33 | \[173\] Rozwiązywanie równań _260721_115517.pdf | [PDF](33.pdf) |
| <a name="id-34"></a>34 | \[174\] Wykrywa każdą metode rozwiązywania równania_260721_120713.pdf | [PDF](34.pdf) |
| <a name="id-35"></a>35 | \[175\] Tłumacz matematyki _260721_151255.pdf | [PDF](35.pdf) |
| <a name="id-36"></a>36 | \[176\] Wyszukiwanie całej reszty na zasadzie wzoru_261017_130514.pdf | [PDF](36.pdf) |
| <a name="id-37"></a>37 | \[177\] Projekt TDBM_260722_200109.pdf | [PDF](37.pdf) |
| <a name="id-38"></a>38 | \[178\] Rozwiązanie każdego problemu matematycznego _260728_171926.pdf | [PDF](38.pdf) |
| <a name="id-39"></a>39 | \[20\] Książka o systemach CERES_260202_223454.pdf | [PDF](39.pdf) |
| <a name="id-40"></a>40 | \[24\] Kod warstwowy_260216_175301.pdf | [PDF](40.pdf) |
| <a name="id-41"></a>41 | \[24\] Skan dźwiękowywibracjamidrganiami_260204_010320.pdf | [PDF](41.pdf) |
| <a name="id-42"></a>42 | \[25\] System Human_260204_010331.pdf | [PDF](42.pdf) |
| <a name="id-43"></a>43 | \[35\] Kreator pancerza uniwersalnego N8_260206_000830.pdf | [PDF](43.pdf) |
| <a name="id-44"></a>44 | \[47\] Badania kodu cyfrowego - testy,badania _260214_204026.pdf | [PDF](44.pdf) |
| <a name="id-45"></a>45 | \[49\] \[NEW\] Macierze - stworzenie systemu liczb_260217_223200.pdf | [PDF](45.pdf) |
| <a name="id-46"></a>46 | \[50\] Projekt systemu kryptowalutowego_260220_184107.pdf | [PDF](46.pdf) |
| <a name="id-47"></a>47 | \[57\] Projekt Blue Sky Typ I, II_260304_170247.pdf | [PDF](47.pdf) |
| <a name="id-48"></a>48 | \[61\] System matrix, pojedynczych macierzy_260301_175430.pdf | [PDF](48.pdf) |
| <a name="id-49"></a>49 | \[62\] Baza danych - Teleinformatyka, Logika_260301_194512.pdf | [PDF](49.pdf) |
| <a name="id-50"></a>50 | \[66\] Bezpozycyjny system liczbowy, matrix cz2_260303_203258.pdf | [PDF](50.pdf) |
| <a name="id-51"></a>51 | \[73\] Projekt sieci Dynamic_260323_222713.pdf | [PDF](51.pdf) |
| <a name="id-52"></a>52 | \[77\] Nowe wskazówki działania ALTERNATIVE_260306_184421.pdf | [PDF](52.pdf) |
| <a name="id-53"></a>53 | \[78\] Cardano kontrakt w przód_260306_231005.pdf | [PDF](53.pdf) |
| <a name="id-54"></a>54 | \[80\] Etyka pracy SOFTWARE i HARDWARE_260306_224524.pdf | [1](54.pdf.part00) · [2](54.pdf.part01) · [3](54.pdf.part02) · [4](54.pdf.part03) · [5](54.pdf.part04) |
| <a name="id-55"></a>55 | \[81\] Generator energii z dźwiękudrgań ADDA _260306_224144.pdf | [PDF](55.pdf) |
| <a name="id-56"></a>56 | \[90\] Regeneracja atmosfery planety sygnałem trans_260310_164702.pdf | [PDF](56.pdf) |
| <a name="id-57"></a>57 | \[92\] Zasada w obiegu systemu_260312_002148.pdf | [PDF](57.pdf) |
| <a name="id-58"></a>58 | \[95\] Teoria szeregów matematycznych_260724_104208.pdf | [1](58.pdf.part00) · [2](58.pdf.part01) · [3](58.pdf.part02) · [4](58.pdf.part03) · [5](58.pdf.part04) |
| <a name="id-59"></a>59 | \[96\] Prawdziwy dźwięk przestrzenny_260315_183444.pdf | [1](59.pdf.part00) · [2](59.pdf.part01) |
| <a name="id-60"></a>60 | \[97\] Wstęp do A97 cz1 - Project Blindspot_260713_132318.pdf | [1](../parts/%5B97%5D%20Wst%C4%99p%20do%20A97%20cz1%20-%20Project%20Blindspot_260713_132318%281%29.pdf.part00) · [2](../parts/%5B97%5D%20Wst%C4%99p%20do%20A97%20cz1%20-%20Project%20Blindspot_260713_132318%281%29.pdf.part01) · [3](../parts/%5B97%5D%20Wst%C4%99p%20do%20A97%20cz1%20-%20Project%20Blindspot_260713_132318%281%29.pdf.part02) · [4](../parts/%5B97%5D%20Wst%C4%99p%20do%20A97%20cz1%20-%20Project%20Blindspot_260713_132318%281%29.pdf.part03) · [5](../parts/%5B97%5D%20Wst%C4%99p%20do%20A97%20cz1%20-%20Project%20Blindspot_260713_132318%281%29.pdf.part04) · [6](../parts/%5B97%5D%20Wst%C4%99p%20do%20A97%20cz1%20-%20Project%20Blindspot_260713_132318%281%29.pdf.part05) · [7](../parts/%5B97%5D%20Wst%C4%99p%20do%20A97%20cz1%20-%20Project%20Blindspot_260713_132318%281%29.pdf.part06) · [8](../parts/%5B97%5D%20Wst%C4%99p%20do%20A97%20cz1%20-%20Project%20Blindspot_260713_132318%281%29.pdf.part07) · [9](../parts/%5B97%5D%20Wst%C4%99p%20do%20A97%20cz1%20-%20Project%20Blindspot_260713_132318%281%29.pdf.part08) |
| <a name="id-61"></a>61 | \[AISI\] Nowe samouczenie_260807_134106.pdf | [PDF](61.pdf) |
| <a name="id-62"></a>62 | \[New\] System operacyjny_260722_191241.pdf | [PDF](62.pdf) |
| <a name="id-63"></a>63 | \[SI\] SI - niesekwencyjna, poradnik wg mnie_260803_032525.pdf | [PDF](../pdfs/%5BSI%5D%20SI%20-%20niesekwencyjna%2C%20poradnik%20wg%20mnie_260803_032525%281%29.pdf) |
