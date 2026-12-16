# Igra života (Game of Life): arhitektura

Web igra. Igrač sam odabere šansu da preživi i riskira. Ako preživi, iznos mu raste. Ako umre, više ne može igrati i ostaje mu ljestvica. Iznos se prikazuje u eurima zbog priče, ali pravog novca nema.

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

1. `POST /api/play` prima `{ "odds": 0.5 }`, broj od 0,000000000001 do 1. Slider ide do 0,001, manje se upisuje. Sve drugo vraća 400.
2. Šansa se pretvara u cijeli broj: `units = odds * 1000000000000`.
3. Izvlači se broj od 0 do 999999999999. Igrač preživi ako je `roll < units`.
4. Preživljavanje množi iznos s `1 / odds`. Početni iznos je 100. Smrt ne mijenja iznos.
5. Ako runda nije upisana, odgovor je `unknown`, `dead` ili `too_fast` (manje od 1 sekunde od prošle).

Zbog množenja je šansa da se dosegne neki iznos podjednaka za oprezne i za hrabre igrače.

## Jedan uređaj, jedan život

- Kolačić s nasumičnom oznakom: `HttpOnly`, `SameSite=Lax`, 400 dana, `Secure` preko HTTPS-a.
- Otisak: `HMAC-SHA256(mreža + podaci o uređaju, DEVICE_SECRET)`. IPv6 se skraćuje na /64 blok.
- Ako kolačića nema, a s tim otiskom je netko umro, server vraća tog mrtvog igrača.
- Živi igrač nikad se ne vraća po otisku. Dva neznanca mogu imati isti otisak (isti mobitel, isti operater), pa bi jedan mogao ubiti igrača drugoga.
- Najviše 10 novih igrača u minuti s jedne mreže (`JOIN_LIMIT`).

## API

- `POST /api/state` `{ device }`: igrač i obje ljestvice (10 živih, 10 mrtvih)
- `POST /api/join` `{ nickname, device }`: novi igrač, ili postojeći po kolačiću, ili mrtvi po otisku. Prostote se prije spremanja zamjenjuju zvjezdicama (`src/filter.ts`). Zauzeto ime dobiva broj: Bruno, Bruno 2, Bruno 3
- `POST /api/play` `{ odds }`: runda

## Pokretanje

1. `npm install`
2. Datoteka `.dev.vars` s redom `DEVICE_SECRET=<dug nasumični niz>`. Ne smije u git.
3. `npm run dev` za igru, `npm test` za testove

Ako se `DEVICE_SECRET` promijeni, igra zaboravlja sve otiske uređaja.

## Prikazi

- **Uvod:** gumb "Uđi u noć". Preglednici ne puštaju zvuk prije prvog klika.
- **Priča:** prvo što vidi svaki živi ili novi igrač pri otvaranju igre. Dodir prikazuje cijeli tekst odjednom.
- **Ime, igra, otkrivanje, ljestvica.** Mrtvi igrač odmah vidi ljestvicu.
- **Zvuk:** snimke su u `public/audio/`, s izvorima u `izvori.txt`. Raspored i glasnoća su u `public/sound.js`. Gumb gore lijevo gasi zvuk.
- **Lažni restart:** ikona uz ljestvicu mrtvima samo odgovori porugom. Ne pokreće novu igru.
- **Dijeljenje:** gumb na ljestvici kopira poveznicu na igru.
- **Jezik:** prekidač HR/EN gore desno, početno hrvatski. Tekstovi su u `public/i18n.js`, a primjeri u `public/examples.js`.

## Testni način

Varijabla `TEST_KEY` uključuje testni način. Tko jednom otvori `/api/tester?key=<TEST_KEY>`, u tom pregledniku nakon smrti dobije gumb za novu igru. Stari testni igrač pritom se briše s ljestvice. Bez varijable je isključeno. Na produkciji mora biti dug i nasumičan.

## Objava

Igra je na https://the-game-of-life.foxdox.workers.dev

1. Nova migracija, ako postoji: `npx wrangler d1 migrations apply DB --remote`
2. `npx wrangler deploy`

Push na GitHub ne objavljuje igru. `DEVICE_SECRET` i `TEST_KEY` su tajne na Cloudflareu i mijenjaju se s `npx wrangler secret put`.

Posjećenost: Cloudflare → Web Analytics.

## Poznata ograničenja

- Promjena mreže uz brisanje kolačića, drugi preglednik ili lažirani podaci o uređaju mogu dati novi život. Sljedeći korak bila bi prijava računom.
- Smrt na jednom mobitelu može blokirati jednak mobitel na istoj mreži, i kod mobilnog operatera.
- Tko prije smrti otvori više privatnih prozora, može pripremiti više života.
- Ograničenje od 10 igrača u minuti usporava skripte, ali ih ne zaustavlja.
- Kontakt za privatnost je GitHub Issues: javan je i traži GitHub račun.
- Prepoznavanje uređaja možda traži privolu prema pravilima EU-a. Provjeriti prije većeg oglašavanja.
- Filter prostota ne hvata sve. Ostale neprimjerene nadimke treba ukloniti u Cloudflare sučelju.
- Besplatni plan ima dnevna ograničenja.
