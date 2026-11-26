# Podaci za „Otkrij“ — `discover.json`

Ovaj fajl je **jedini izvor** mesta, događaja, kategorija, tagova i objava u aplikaciji.
Isti oblik će kasnije vraćati Django API (`GET /api/discover/`), pa se ekrani tada ne menjaju.

- Čita ga `source.ts` → proverava `validate.ts` → koriste ekrani u `features/discover/`.
- U ovoj fazi se ništa ne unosi u aplikaciji — sve se piše ovde.
- Greške u JSON-u se vide na vrhu ekrana „Otkrij“ (žuti okvir) sa tačnim mestom greške.
  Zapis sa ozbiljnom greškom se preskače, ostali rade.

## Kako da testiraš izmene

| Kako pokrećeš | Šta uradiš posle izmene JSON-a |
|---|---|
| `npm start` (Expo Go / dev build) | sačuvaj fajl — aplikacija se sama osveži |
| APK | nov build **ili** stavi JSON na internet i upiši adresu u `discoverConfig.ts → remoteUrl` (npr. „raw“ link sa GitHub Gist-a), pa u aplikaciji „Učitaj podatke ponovo“ |

## Pravila koja važe svuda

- `id` — kratak, jedinstven, bez razmaka: `"atelje-krug"`. Kasnije ga zamenjuje UUID sa servera.
- Tekst na dva jezika: `{ "sr": "Kultura", "en": "Culture" }`. Ako je isti na oba (ime), dovoljno je `"Atelje Krug"`.
- Datum i vreme: `"2026-11-28T17:00:00+01:00"` (zimi `+01:00`, leti `+02:00`).
- Slika: ključ iz `images.ts` (`"demo/mala-polica"`) **ili** pun link `"https://…/slika.jpg"`.
  Novu lokalnu sliku stavi u `assets/demo/` i dodaj jedan red u `images.ts`.
- Polja za API (nisu obavezna): `"origin": "local"`, `"updated_at": "…"`, `"sync_state": "new"`.

## `categories` — kategorije i podkategorije

```json
{ "id": "culture", "parent_id": null, "name": { "sr": "Kultura", "en": "Culture" }, "icon": "library-outline", "color": "#7C3AED", "order": 1 },
{ "id": "culture-museum", "parent_id": "culture", "name": { "sr": "Muzej", "en": "Museum" }, "order": 2 }
```

| Polje | Obavezno | Značenje |
|---|---|---|
| `parent_id` | da | `null` = glavna kategorija; inače `id` glavne → ovo je podkategorija |
| `icon` | samo glavne | ime Ionicons ikonice. Na mapi rade samo one iz `scripts/generate-map-assets.js` (dodaj ime pa `npm run generate:map`) |
| `color` | samo glavne | `#RRGGBB` — boja markera i pločica |
| `order` | ne | redosled prikaza |

Mesto ima **tačno jednu** glavnu kategoriju (+ najviše jednu podkategoriju).

## `tags` — slobodne oznake

```json
{ "id": "besplatno", "name": { "sr": "besplatno", "en": "free" } }
```

Mesto i događaj imaju **koliko hoćeš** tagova (`tag_ids`). U filterima se prikazuju samo tagovi
koji postoje kod mesta/događaja u izabranoj kategoriji/podkategoriji, sa brojem rezultata.

## `places` — mesta

| Polje | Obavezno | Primer / značenje |
|---|---|---|
| `id`, `name` | da | |
| `category_id` | da | glavna kategorija (`"culture"`) |
| `subcategory_id` | ne | podkategorija te glavne (`"culture-studio"`) |
| `tag_ids` | ne | `["umetnost", "radionice"]` |
| `address`, `area`, `city` | adresa da | `"Njegoševa 38"`, `"Vračar"`, `"Beograd"` |
| `latitude`, `longitude` | da | brojevi: `44.8049`, `20.4742` (Google Maps → desni klik → kopiraj koordinate) |
| `description` | ne | tekst na dva jezika |
| `thumbnail`, `cover` | ne | slika u listi / velika slika na profilu |
| `opening_hours` | ne | `{ "mon": "10:00-20:00", "sat": "10:00-14:00,17:00-20:00" }` — dan koji fali = zatvoreno; `null` = nepoznato |
| `website`, `phone` | ne | |
| `followers` | ne | broj pratilaca (za prikaz) |
| `highlights`, `story` | ne | krugovi ispod naslova i slajdovi „storija“ (vidi postojeća mesta) |

Dani: `mon tue wed thu fri sat sun`.

## `events` — događaji

| Polje | Obavezno | Primer / značenje |
|---|---|---|
| `id`, `place_id` | da | događaj je uvek vezan za mesto |
| `title` | da | |
| `summary` | ne | kratak opis |
| `starts_at` | da | `"2026-11-28T17:00:00+01:00"` |
| `ends_at` | ne | kraj |
| `repeat` | ne | `"none"` (podrazumevano), `"weekly"`, `"monthly"` — ponavlja se od `starts_at` |
| `repeat_until` | ne | poslednji dan ponavljanja |
| `category_id`, `subcategory_id` | ne | ako fale, uzimaju se od mesta |
| `tag_ids`, `price`, `link`, `image` | ne | `image` ako fali → slika mesta |

Prošli događaji se ne prikazuju. Događaji koji počinju **u narednih 72 h** (`discoverConfig.ts → soonHours`)
dobijaju oznaku Sada / Danas / Sutra / Uskoro i idu na vrh („Ne propusti“).

## `posts` — objave mesta (ekran „Pratim“ i profil mesta)

| Polje | Obavezno | |
|---|---|---|
| `id`, `place_id`, `published_at` | da | |
| `title`, `text` | da | |
| `image`, `likes`, `is_example` | ne | |
