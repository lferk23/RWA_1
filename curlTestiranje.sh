#!/usr/bin/env bash
# HOST i PORT se mogu zadati:
# HOST=spider.foi.hr PORT=12222 ./curlTestiranje.sh
# Ako nisu zadani, koristi se HOST=localhost, PORT=12222.

HOST=${HOST:-localhost}
PORT=${PORT:-12222}
BASE="http://${HOST}:${PORT}"



info "TEST 1: Registracija s praznim korisnickim imenom (ocekuje se greska)"
curl -i -X POST "$BASE/api/korisnici" \
  -H "Content-Type: application/json" \
  -d '{"korime":"","lozinka":"Loz123!","email":"bb@gmail.com","ime":"Guest","prezime":"Tester"}'


info "TEST 2: Prijava admina (ispravna lozinka)"
curl -i -c cookies.txt \
  -X POST "$BASE/api/korisnici/admin/prijava" \
  -H "Content-Type: application/json" \
  -d '{"lozinka":"rwa"}'

info "TEST 2B: Prijava admina s krivom lozinkom (ocekuje se greska)"
curl -i -X POST "$BASE/api/korisnici/admin/prijava" \
  -H "Content-Type: application/json" \
  -d '{"lozinka":"KRIVO"}'

info "TEST 2C: Prijava nepostojeceg korisnika (ocekuje se greska)"
curl -i -X POST "$BASE/api/korisnici/nepostoji/prijava" \
  -H "Content-Type: application/json" \
  -d '{"lozinka":"Loz123!"}'

info "TEST 2D: Odjava"
curl -i -b cookies.txt -X POST "$BASE/api/korisnici/odjava"


info "TEST 3: Dohvat javnih kolekcija"
curl -i -X GET "$BASE/api/kolekcije/javne"


info "TEST 4: Dohvat sadrzaja kolekcije ID=1"
curl -i -X GET "$BASE/api/kolekcije/1/sadrzaj"

info "TEST 4B: Dohvat sadrzaja nepostojece kolekcije (ID=9999)"
curl -i -X GET "$BASE/api/kolekcije/9999/sadrzaj"


info "TEST 5: TMDB — pretraga filmova (zahtijeva cookies.txt)"
curl -i -b cookies.txt "$BASE/api/tmdb/filmovi?stranica=1&trazi=matrix"

