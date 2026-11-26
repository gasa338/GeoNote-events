/**
 * Texts of the **Terms of use** and **Privacy policy** (English and Serbian).
 *
 * Kept outside `i18n/` because they are long documents, not UI labels.
 * Company name, e-mail and date come from `appInfo.ts`.
 *
 * ⚠️ Draft — have it checked by a lawyer before publishing (see `APP_INFO.legalIsDraft`).
 *
 * @module features/about/legalTexts
 * @category Feature: About
 */
import type { Language } from '@/data/types';

import { APP_INFO } from './appInfo';

/** One titled part of a document. */
export interface LegalSection {
  title: string;
  paragraphs: string[];
}

export type LegalDocId = 'terms' | 'privacy';

const { name, publisher, supportEmail } = APP_INFO;

const EN: Record<LegalDocId, LegalSection[]> = {
  terms: [
    {
      title: '1. About these terms',
      paragraphs: [
        `These terms apply to the ${name} mobile app, published by ${publisher}. By using the app you accept them. If you do not agree, please do not use the app.`,
      ],
    },
    {
      title: '2. What the app does',
      paragraphs: [
        `${name} lets you draw zones on a map and get a notification or an alarm when you enter or leave them. It can also show places, posts and events. Until the online service exists, places and events are examples or content you add yourself.`,
      ],
    },
    {
      title: '3. Reminders are a help, not a guarantee',
      paragraphs: [
        'Reminders depend on your phone: location accuracy, GPS and network signal, battery saving, permissions and the operating system. The phone may delay a reminder or not show it at all.',
        `Do not rely on ${name} for anything where a missed reminder could cause harm — for example taking medicine, safety of people, or legal and work deadlines.`,
      ],
    },
    {
      title: '4. Your responsibilities',
      paragraphs: [
        'Use the app lawfully and safely. Do not look at the phone while driving. Respect private property and local rules when you visit places.',
        'Content you add (zones, notes, lists, places, events) is yours. You are responsible for it and for not breaking anyone else’s rights with it.',
      ],
    },
    {
      title: '5. Maps',
      paragraphs: [
        'Map data © OpenStreetMap contributors (ODbL). Map images may come from OpenStreetMap or CARTO. Map data can be outdated or wrong — check the real situation on the spot.',
      ],
    },
    {
      title: '6. Availability and changes',
      paragraphs: [
        `${publisher} may change, pause or end the app or parts of it, and may update these terms. Important changes will be shown in the app. Using the app after a change means you accept the new terms.`,
      ],
    },
    {
      title: '7. Limitation of liability',
      paragraphs: [
        `The app is provided “as is”. To the extent the law allows, ${publisher} is not liable for damage caused by a missed, late or wrong reminder, by wrong map data, or by losing data stored on your phone. Nothing in these terms limits rights you have as a consumer under the law.`,
      ],
    },
    {
      title: '8. Law and contact',
      paragraphs: [
        'These terms are governed by the laws of the Republic of Serbia.',
        `Questions: ${supportEmail}`,
      ],
    },
  ],
  privacy: [
    {
      title: '1. Short version',
      paragraphs: [
        `${name} works without an account. Your zones, notes, lists and settings are stored only on your phone. Your location is used on the phone to check your zones and is not sent to ${publisher}.`,
      ],
    },
    {
      title: '2. Who is responsible',
      paragraphs: [`The data controller is ${publisher}. Contact: ${supportEmail}.`],
    },
    {
      title: '3. Data on your phone',
      paragraphs: [
        'Zones (name, address, position, radius), notes and lists, settings, the activity log, the app health and battery log, places you follow or save.',
        'This data stays on your phone. You can export it or delete it at any time: Settings → Data & privacy.',
      ],
    },
    {
      title: '4. Location',
      paragraphs: [
        '“While using the app” — to show you on the map and check zones while the app is open.',
        '“All the time” — so reminders also work when the app is closed. In reliable mode (Android) a permanent notification shows that the app is watching your zones.',
        `Positions are compared with your zones on the phone. They are not stored on a server and not sent to ${publisher}.`,
      ],
    },
    {
      title: '5. Services the app contacts',
      paragraphs: [
        'Map images: the app downloads map tiles from OpenStreetMap or CARTO. Like any website, they receive your IP address and the map area being shown.',
        'Address search: turning an address into a position (and back) uses your phone’s built-in location service (Google on Android, Apple on iPhone).',
        'Notifications are created on the phone; no notification server is used.',
      ],
    },
    {
      title: '6. What we do not do',
      paragraphs: ['No advertising, no tracking or analytics tools, no selling of data, no profiles.'],
    },
    {
      title: '7. Your rights',
      paragraphs: [
        'Under the Serbian Law on Personal Data Protection (and the GDPR where it applies) you have the right to access, correct, delete and move your data, and to complain to the Commissioner for Information of Public Importance and Personal Data Protection. Since the data is only on your phone, you can do most of this yourself in the app.',
      ],
    },
    {
      title: '8. Changes',
      paragraphs: [
        'When accounts and the online service are added, this policy will be updated before any data leaves your phone, and the app will tell you.',
      ],
    },
  ],
};

const SR: Record<LegalDocId, LegalSection[]> = {
  terms: [
    {
      title: '1. O ovim uslovima',
      paragraphs: [
        `Ovi uslovi važe za mobilnu aplikaciju ${name}, koju objavljuje ${publisher}. Korišćenjem aplikacije prihvataš ih. Ako se ne slažeš, nemoj koristiti aplikaciju.`,
      ],
    },
    {
      title: '2. Šta aplikacija radi',
      paragraphs: [
        `${name} ti omogućava da na mapi nacrtaš zone i dobiješ obaveštenje ili alarm kad uđeš u njih ili izađeš. Može da prikazuje i mesta, objave i događaje. Dok onlajn servis ne postoji, mesta i događaji su primeri ili sadržaj koji sam dodaš.`,
      ],
    },
    {
      title: '3. Podsetnici su pomoć, a ne garancija',
      paragraphs: [
        'Podsetnici zavise od telefona: tačnosti lokacije, GPS i mrežnog signala, štednje baterije, dozvola i operativnog sistema. Telefon može da odloži podsetnik ili da ga uopšte ne prikaže.',
        `Ne oslanjaj se na ${name} za stvari gde propušten podsetnik može da napravi štetu — na primer uzimanje lekova, bezbednost ljudi ili pravni i poslovni rokovi.`,
      ],
    },
    {
      title: '4. Tvoje obaveze',
      paragraphs: [
        'Koristi aplikaciju zakonito i bezbedno. Ne gledaj u telefon dok voziš. Poštuj privatni posed i lokalna pravila kad posećuješ mesta.',
        'Sadržaj koji dodaš (zone, beleške, liste, mesta, događaji) je tvoj. Ti si odgovoran za njega i za to da njime ne kršiš tuđa prava.',
      ],
    },
    {
      title: '5. Mape',
      paragraphs: [
        'Podaci mape © OpenStreetMap saradnici (ODbL). Slike mape mogu dolaziti od OpenStreetMap-a ili CARTO-a. Podaci mape mogu biti zastareli ili netačni — proveri stvarno stanje na licu mesta.',
      ],
    },
    {
      title: '6. Dostupnost i izmene',
      paragraphs: [
        `${publisher} može da menja, pauzira ili ukine aplikaciju ili njene delove, i da menja ove uslove. Važne izmene biće prikazane u aplikaciji. Korišćenje aplikacije posle izmene znači da prihvataš nove uslove.`,
      ],
    },
    {
      title: '7. Ograničenje odgovornosti',
      paragraphs: [
        `Aplikacija se pruža „takva kakva jeste“. U meri u kojoj zakon dozvoljava, ${publisher} ne odgovara za štetu nastalu zbog propuštenog, zakasnelog ili pogrešnog podsetnika, netačnih podataka mape ili gubitka podataka sačuvanih na telefonu. Ništa u ovim uslovima ne ograničava prava koja imaš kao potrošač po zakonu.`,
      ],
    },
    {
      title: '8. Merodavno pravo i kontakt',
      paragraphs: ['Na ove uslove primenjuje se pravo Republike Srbije.', `Pitanja: ${supportEmail}`],
    },
  ],
  privacy: [
    {
      title: '1. Ukratko',
      paragraphs: [
        `${name} radi bez naloga. Tvoje zone, beleške, liste i podešavanja čuvaju se samo na tvom telefonu. Lokacija se koristi na telefonu za proveru zona i ne šalje se kompaniji ${publisher}.`,
      ],
    },
    {
      title: '2. Ko je odgovoran',
      paragraphs: [`Rukovalac podacima je ${publisher}. Kontakt: ${supportEmail}.`],
    },
    {
      title: '3. Podaci na telefonu',
      paragraphs: [
        'Zone (naziv, adresa, položaj, radijus), beleške i liste, podešavanja, dnevnik aktivnosti, dnevnik stanja aplikacije i baterije, mesta koja pratiš ili čuvaš.',
        'Ti podaci ostaju na telefonu. Možeš ih izvesti ili obrisati bilo kada: Podešavanja → Podaci i privatnost.',
      ],
    },
    {
      title: '4. Lokacija',
      paragraphs: [
        '„Dok se aplikacija koristi“ — da te prikaže na mapi i proverava zone dok je aplikacija otvorena.',
        '„Uvek“ — da podsetnici rade i kad je aplikacija zatvorena. U pouzdanom režimu (Android) stalno obaveštenje pokazuje da aplikacija prati tvoje zone.',
        `Pozicije se porede sa zonama na telefonu. Ne čuvaju se na serveru i ne šalju se kompaniji ${publisher}.`,
      ],
    },
    {
      title: '5. Servisi kojima se aplikacija obraća',
      paragraphs: [
        'Slike mape: aplikacija preuzima delove mape sa OpenStreetMap-a ili CARTO-a. Kao i svaki sajt, oni vide tvoju IP adresu i deo mape koji se prikazuje.',
        'Pretraga adrese: pretvaranje adrese u položaj (i nazad) koristi ugrađeni servis lokacije telefona (Google na Androidu, Apple na iPhone-u).',
        'Obaveštenja se prave na telefonu; ne koristi se server za obaveštenja.',
      ],
    },
    {
      title: '6. Šta ne radimo',
      paragraphs: ['Nema reklama, nema alata za praćenje ili analitiku, ne prodajemo podatke, ne pravimo profile.'],
    },
    {
      title: '7. Tvoja prava',
      paragraphs: [
        'Po Zakonu o zaštiti podataka o ličnosti (i GDPR-u gde se primenjuje) imaš pravo na pristup, ispravku, brisanje i prenos podataka, i pravo na pritužbu Povereniku za informacije od javnog značaja i zaštitu podataka o ličnosti. Pošto su podaci samo na tvom telefonu, većinu toga možeš sam u aplikaciji.',
      ],
    },
    {
      title: '8. Izmene',
      paragraphs: [
        'Kad budu dodati nalozi i onlajn servis, ova politika biće izmenjena pre nego što bilo koji podatak napusti telefon, i aplikacija će te o tome obavestiti.',
      ],
    },
  ],
};

/** The sections of one document in the given language. */
export function getLegalDoc(doc: LegalDocId, language: Language): LegalSection[] {
  return (language === 'sr' ? SR : EN)[doc];
}
