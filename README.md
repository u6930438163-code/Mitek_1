# Mitek_1

[Otwórz aplikację](https://mitek-1.bastilla-u6930438163.workers.dev/) · [Sprawdź wersję na main](https://github.com/u6930438163-code/Mitek_1/commits/main)

## Czat

| Kanał | Kto odpowiada | Docelowa maszyna |
| --- | --- | --- |
| Nikola Mitek | Nikola | `Mitek1_Linux_SI_VM` |
| Shadow Mitek | Shadow | `Linux_shadow_si_vm` |
| Wszyscy | Obie SI, każda osobno | Obie maszyny po skonfigurowaniu |

Wiadomości, szkice i czyszczenie historii są oddzielne dla każdego kanału. Wszyscy przekazuje obu SI jedynie kontekst wspólnej rozmowy. Wcześniejsze wpisy oznaczone jako archiwalne pozostają do wglądu. Polecenia administracyjne wpisuj w prywatnym kanale Nikoli. Polecenie `/gh status` w Cloudflare porównuje wdrożenie z GitHubem. Polecenia `/root` w Workerze obsługują ograniczoną listę operacji aplikacji.

Po rozwinięciu stanu nad rozmową zobaczysz wynik ostatniej kontroli. Bez skonfigurowanej maszyny Cloudflare używa dwóch oddzielnych kontekstów Workers AI. Pod odpowiedzią lub przy nazwie widnieje jej źródło. Gdy wybrana maszyna nie odpowie lub zwróci inną nazwę, jej wiadomość pozostaje bez odpowiedzi. Aplikacja nie przekieruje jej do innego modelu.

## Serwer Node

Użyj Node 22 i Bun. Wartości z `.env.example` ustaw w środowisku serwera. Dostęp zdalny wymaga losowego sekretu `SHADOW_ADMIN_TOKEN` o długości przynajmniej 32 znaków. Dane operatora i klucze przechowuj poza repozytorium.

```bash
bun install --frozen-lockfile
bun run dev
```

Serwer domyślnie słucha pod adresem `127.0.0.1:3000`. Udostępnia API i WebSocket `/ws/live-transmission`. Obsługa konsoli, transmisji obrazu i mostka noVNC/RFB wymaga odpowiedniej infrastruktury na hoście.

## Połączenia z maszynami

Na **każdej** maszynie zainstaluj Node 22 i plik `scripts/mitek-vm.mjs`. Uruchom go jako osobny użytkownik o ograniczonych uprawnieniach. Ustaw `MITEK_VM_NAME` dokładnie według tabeli. Dla rozmów ustaw nazwę modelu w `MITEK_MODEL` i lokalny adres API zgodnego z Chat Completions w `MITEK_MODEL_URL`, np. `http://127.0.0.1:8000/v1/chat/completions`. Opcjonalny `MITEK_MODEL_TOKEN` pozostaje na danej maszynie. Sama kontrola stanu nie wymaga modelu.

W aplikacji zastąp `PREFIX` przez `NIKOLA` albo `SHADOW`. Używaj różnych kluczy dla obu maszyn. Skonfiguruj jeden transport na maszynę.

| Transport | Na maszynie | W aplikacji |
| --- | --- | --- |
| MCP przez HTTPS | Ustaw losowy `MITEK_VM_TOKEN` o długości co najmniej 32 znaków. Uruchom `node scripts/mitek-vm.mjs --http`. Skieruj szyfrowany tunel lub serwer pośredniczący HTTPS na `127.0.0.1:8765/mcp`. | `PREFIX_VM_TRANSPORT=mcp`, pełny adres HTTPS w `PREFIX_VM_MCP_URL` i ten sam sekret w `PREFIX_VM_MCP_TOKEN`. Działa na Node i w Cloudflare. |
| SSH | Ogranicz klucz do uruchamiania `node /opt/mitek/scripts/mitek-vm.mjs --once`. | Na serwerze Node ustaw `PREFIX_VM_TRANSPORT=ssh` i `PREFIX_VM_SSH_ALIAS`. |
| SSH + MCP | Ogranicz klucz do uruchamiania `node /opt/mitek/scripts/mitek-vm.mjs --stdio`. | Na serwerze Node ustaw `PREFIX_VM_TRANSPORT=ssh+mcp` i `PREFIX_VM_SSH_ALIAS`. |

Dla SSH zapisz sprawdzony klucz hosta w `known_hosts`, a alias w konfiguracji klienta OpenSSH. Po stronie maszyny ustaw wymuszone polecenie z opcją `restrict` w `authorized_keys`. Polecenie może wywoływać skrypt startowy, który wczytuje ustawienia maszyny z chronionego pliku i uruchamia wskazany tryb. Nie interpretuj treści `SSH_ORIGINAL_COMMAND`. Aplikacja przesyła dane przez standardowe wejście. Mostek obsługuje wyłącznie `mitek_status`, `mitek_chat` i `mitek_tick`. Sprawdza nazwę maszyny i identyfikator żądania przed przesłaniem tekstu rozmowy.

W produkcji Cloudflare dodaj adresy MCP i tokeny jako sekrety Workera `mitek-1`. Przy podaniu obu wartości aplikacja rozpoznaje transport MCP automatycznie. Nigdy nie zapisuj ich w plikach Wrangler ani zmiennych `VITE_*`.

## Automatyczna praca

Co pięć minut Worker lub serwer Node sprawdza niezależnie obie maszyny. Domyślna kontrola odczytuje czas pracy i pamięć. Opcjonalne zadanie dla lokalnego modelu ustaw w `PREFIX_VM_BACKGROUND_TASK`. Będzie wykonywane w każdym cyklu. Użyj `MITEK_BACKGROUND=false`, aby wstrzymać kontrole obu maszyn.

Dla nieskonfigurowanych maszyn Worker sprawdza zgodność wersji z GitHubem i obecność powiązań aplikacji. Po wdrożeniu każda z tych SI ocenia swój wynik w Workers AI raz dla nowej wersji. Wynik jest widoczny nad czatem. Kontrola nie edytuje repozytorium i nie czyta treści rozmów do oceny.

## Synchronizacja i weryfikacja

Serwer Node synchronizuje kod z `u6930438163-code/Mitek_1`, gałąź `main`, po ustawieniu `GITHUB_TOKEN` i włączeniu synchronizacji w aplikacji. Odstęp odpytywania wynosi 15 sekund. Opcjonalny webhook `/api/github/webhook` wymaga `GITHUB_WEBHOOK_SECRET` i przyjmuje podpisane zdarzenia push. Zmiany lokalne uruchamiają synchronizację po krótkim opóźnieniu. Automat pomija wszystkie pliki `.env*`, także lokalnie wypełniony `.env.example`. Zmiany w pustym szablonie zatwierdzaj ręcznie po sprawdzeniu zawartości. W przypadku konfliktu porównaj kopię `*.remote-conflict-*` z wersją roboczą przed dalszą synchronizacją. Aby wstrzymać automat, ustaw `ENABLE_BACKGROUND_GITHUB_AUTOSYNC=false`.

Aplikacja korzysta wyłącznie z jednego hostingu produkcyjnego — Cloudflare Workers (`https://mitek-1.bastilla-u6930438163.workers.dev`) konfigurowanego pojedynczym plikiem `wrangler.jsonc` (bez Cloudflare Pages i bez podwójnego hostingu). Cloudflare Workers Builds wdraża zatwierdzone zmiany z `main` według `wrangler.jsonc`. Otwarta karta czatu sprawdza identyfikator wdrożenia co 15 sekund. Odświeżenie czeka na zakończenie wysyłania i opróżnienie szkiców. Zmiany w edytorze AI Studio muszą najpierw trafić na GitHub.

```bash
bun run lint
bun run test
bun run build
bun audit
```
