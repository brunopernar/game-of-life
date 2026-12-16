# Game of Life: arhitektura

Web igra. Igrač sam odabere šansu da preživi i potvrdi. Ako preživi, bodovi mu rastu. Ako umre, više ne može igrati i ostaje mu ljestvica. Nema novca, samo bodovi.

## Što se gdje događa

| Mjesto | Uloga |
|---|---|
| Računalo | Kod, testovi i cijela igra s lokalnom bazom |
| GitHub | Kod i povijest. Push ne objavljuje igru |
| Cloudflare Workers | Stranice, provjera unosa i uređaja, izvlačenje broja |
| Cloudflare D1 | Baza, dostupna samo kroz Worker |

## Pravila koja se ne smiju prekršiti

1. O ishodu odlučuje samo server. Preglednik šalje jedino odabranu šansu.
2. Provjera i upis runde su jedna SQL naredba, pa istodobni zahtjevi ne mogu zaobići smrt.
3. Rezultat se vraća tek nakon upisa, a animacija počinje tek nakon toga. Zatvaranje stranice ništa ne mijenja.
4. Ako baza ne radi, igra se ne može igrati.
5. Oznaka igrača i otisak uređaja nikad se ne šalju u odgovoru. Tko ima oznaku, može igrati kao taj igrač.
6. Sirova IP adresa i podaci o uređaju ne spremaju se i ne ispisuju u logove.
7. Sučelje nikad ne spominje način da se počne ispočetka.

## Runda

1. `POST /api/play` prima `{ "odds": 0.5 }`, broj od 0,00000001 do 1. Sve drugo vraća 400.
2. Šansa se pretvara u cijeli broj: `units = odds * 100000000`.
3. Izvlači se broj od 0 do 99999999. Igrač preživi ako je `roll < units`.
4. Preživljavanje množi bodove s `1 / odds`. Početni iznos je 100. Smrt ne mijenja bodove.
5. Ako runda nije upisana, odgovor je `unknown`, `dead` ili `too_fast` (manje od 1 sekunde od prošle).

Zbog množenja je šansa da se dosegne neki iznos podjednaka za oprezne i za hrabre igrače.

## Jedan uređaj, jedan život

- Kolačić s nasumičnom oznakom: `HttpOnly`, `SameSite=Lax`, 400 dana, `Secure` preko HTTPS-a.
- Otisak: `HMAC-SHA256(mreža + podaci o uređaju, DEVICE_SECRET)`. IPv6 se skraćuje na /64 blok.
- Ako kolačića nema, a otisak je poznat, server vraća istog igrača, živog ili mrtvog.

## API

- `POST /api/state` `{ device }`: igrač i obje ljestvice (10 živih, 10 mrtvih)
- `POST /api/join` `{ nickname, device }`: novi igrač, ili postojeći ako je uređaj poznat
- `POST /api/play` `{ odds }`: runda

## Pokretanje

1. `npm install`
2. Datoteka `.dev.vars` s redom `DEVICE_SECRET=<dug nasumični niz>`. Ne smije u git.
3. `npm run dev` za igru, `npm test` za testove

Ako se `DEVICE_SECRET` promijeni, igra zaboravlja sve otiske uređaja.

## Poznata ograničenja

- Promjena mreže uz brisanje kolačića, drugi preglednik ili lažirani podaci o uređaju mogu dati novi život. Sljedeći korak bila bi prijava računom.
- Dva jednaka mobitela na istoj mreži mogu biti prepoznata kao isti igrač.
- Prepoznavanje uređaja možda traži privolu prema pravilima EU-a. Provjeriti prije većeg oglašavanja.
- Nadimci se ne provjeravaju. Neprimjerene treba ukloniti u Cloudflare sučelju.
- Besplatni plan ima dnevna ograničenja.
