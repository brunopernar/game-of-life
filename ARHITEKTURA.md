# Game of Life: arhitektura

Web igra. Igrač sliderom odabere šansu za pobjedu i igra rundu. Ako pobijedi, smije igrati ponovo. Ako izgubi, njegova IP adresa je trajno banirana. Nema pravog novca.

## Tehnologije

- Next.js (App Router, TypeScript) na Vercelu
- Supabase (Postgres)

## Pravila koja se ne smiju prekršiti

1. O ishodu odlučuje samo server. Preglednik šalje jedino odabranu šansu.
2. Preglednik nikad ne pristupa Supabaseu i ne dobiva nijedan ključ.
3. Provjera bana, upis runde i upis bana događaju se u jednoj transakciji.
4. Rezultat se vraća igraču tek nakon upisa u bazu.
5. Ako baza ne radi, igra se ne može igrati.
6. Sirova IP adresa se nigdje ne sprema i ne ispisuje u logove.

## Tijek runde

1. `POST /api/play` prima `{ "winChance": 50 }`. Dopušten je cijeli broj od 1 do 99; sve drugo vraća 400.
2. Server čita IP iz zaglavlja `x-forwarded-for`, koje postavlja Vercel.
3. IPv6 adresa se prije hashiranja skraćuje na /64 blok.
4. Računa se `ip_hash = HMAC-SHA256(IP, IP_HASH_SECRET)`.
5. Izvlači se `roll = crypto.randomInt(10000)`, dakle broj od 0 do 9999.
6. Poziva se SQL funkcija `play(ip_hash, win_chance, roll)`, koja redom:
   - zaključa taj `ip_hash` (`pg_advisory_xact_lock`)
   - ako ban postoji, vraća `banned` i ne upisuje ništa
   - ako je prošla runda bila prije manje od 1 sekunde, vraća `too_fast`
   - računa pobjedu: `roll < win_chance * 100`
   - upisuje rundu u `plays`
   - kod poraza upisuje i red u `bans`

## Baza

### `plays`

| Stupac | Tip | Napomena |
|---|---|---|
| `id` | bigint, identity | primarni ključ |
| `ip_hash` | text | indeks zajedno s `created_at` |
| `win_chance` | smallint | 1 do 99 |
| `roll` | smallint | 0 do 9999 |
| `won` | boolean | |
| `created_at` | timestamptz | zadano `now()` |

### `bans`

| Stupac | Tip | Napomena |
|---|---|---|
| `ip_hash` | text | primarni ključ |
| `play_id` | bigint | runda kojom je izgubio |
| `created_at` | timestamptz | zadano `now()` |

RLS je uključen na obje tablice, bez ijedne politike. Funkciju `play` smije izvršiti samo `service_role`; pravo izvršavanja oduzima se ulogama `public`, `anon` i `authenticated`.

## Ekrani

- **Igra:** slider, gumb, broj uzastopnih pobjeda
- **Ban:** poruka da je s ove mreže netko izgubio. Server ga prikazuje odmah pri učitavanju ako ban postoji.
- **Privatnost:** kratka obavijest da se sprema hash IP adrese i zašto

## Varijable okoline

- `SUPABASE_URL`
- `SUPABASE_SECRET_KEY` (novi ključ `sb_secret_...`, samo na serveru)
- `IP_HASH_SECRET` (dug nasumični niz; ako se promijeni, svi postojeći banovi prestaju vrijediti)

Prave vrijednosti idu u `.env.local`, koji ne smije u git, i u postavke projekta na Vercelu.

## Testiranje

- Lokalno se koristi zasebna baza, ne produkcijska.
- Lokalno se IP uzima iz varijable `DEV_FAKE_IP`, koja u produkciji nema učinka.
- Obavezni testovi:
  - `roll` točno na granici (npr. 4999 i 5000 uz šansu 50)
  - banirani IP ne može igrati
  - od 20 istodobnih zahtjeva nijedna runda ne prolazi nakon prvog poraza
  - neispravna šansa (0, 100, 50.5, tekst) vraća 400

## Još nije odlučeno

Ne ugrađivati bez potvrde.

- **Kolačić uz IP ban:** prati isti preglednik kad promijeni mrežu.
- **Bodovi:** kod pobjede se množe sa `100 / šansa`, da se isplati riskirati.
