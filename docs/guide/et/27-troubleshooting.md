# 27. Probleemide lahendamine

> Osa raamatust: Admini käsiraamat v1.0

## Mille jaoks see leht on

Päris teated, mida töölaual kohtate, mida igaüks neist tähendab ja mida esimesena teha. Kõik siinsed teated on kopeeritud töötavast tootest, nii et saate neid sõna-sõnalt võrrelda.

## Kes seda kasutada saab

| Lugeja        | Kasutus                                         |
| ------------- | ----------------------------------------------- |
| Kõik töötajad | Sobitage ekraanil olev teade põhjusega          |
| Tugi          | Vastake teatatud probleemile ilma koodi avamata |

## Enne alustamist

- Pange kirja teate täpne sõnastus ja lehe aadress. Põhjuse leidmiseks on vaja mõlemat.
- Kontrollige kõigepealt ilmset: kas kirje on avaldatud, kas kogudus on kinnitatud, kas konto roll on õige.

## Samm-sammult

### Samm 1 — Sisselogimise probleemid

| Teade                                                  | Põhjus                                              | Esimene samm                                                                     |
| ------------------------------------------------------ | --------------------------------------------------- | -------------------------------------------------------------------------------- |
| `Please check your email and password, and try again.` | Valed kasutajaandmed või konto ei ole töötaja konto | Sisestage parool uuesti; kui see ikka ei õnnestu, kontrollige kontot peatükis 12 |
| `Reset link is invalid`                                | Lähtestuslink on aegunud või seda on juba kasutatud | Vajutage **Request new link** ja kasutage uusimat e-kirja                        |

### Samm 2 — Juurdepääsu probleemid

| Teade                                                                              | Põhjus                                                | Esimene samm                                                         |
| ---------------------------------------------------------------------------------- | ----------------------------------------------------- | -------------------------------------------------------------------- |
| `You don't have access to that church.`                                            | Teie roll ei ole selle kogudusega seotud              | Paluge superadministraatoril oma pädevuspiirkonda muuta (peatükk 12) |
| `Select a church assigned to your account.`                                        | Kogudus ei ole veel valitud                           | Avage **Churches → My Churches** ja vajutage **Open** (peatükk 03)   |
| `Only requests allowed by your church and sensitive-data permissions are visible.` | Informatiivne: nimekiri on õiguste järgi filtreeritud | Kui mõni pöördumine puudub, paluge privaatset õigust (peatükk 09)    |
| Menüü avaneb, kuid tabelis on `No data`                                            | Teie ulatuses ei ole kirjeid või puudub õigus         | Võrrelge peatükiga 02                                                |

### Samm 3 — Sisu probleemid

| Teade                                                                           | Põhjus                                         | Esimene samm                                               |
| ------------------------------------------------------------------------------- | ---------------------------------------------- | ---------------------------------------------------------- |
| `Full prayer text is required.`                                                 | Palve teksti väli on tühi                      | Kleepige tekst ja vajutage **Save text** (peatükk 06)      |
| `This version is already published. Edit the text to publish a new version.`    | Avaldatud versioon on lukustatud               | Salvestage uus tekst ja seejärel avaldage uus versioon     |
| `A new church stays invisible to the public app until it is approved.`          | Informatiivne teade koguduse haldamise lehel   | Kinnitage kogudus (peatükk 16)                             |
| `Archiving removes the church from public access while preserving all records.` | Hoiatus enne arhiveerimist                     | Kinnitage ainult siis, kui kogudus tõesti lõpetab tegevuse |
| `No evidence file attached` (voice review)                                      | Nõusolekudokumenti ei ole kunagi üles laaditud | Paluge pastoril see üles laadida (peatükk 11)              |

### Samm 4 — Veebilehe probleemid

| Sümptom                                    | Põhjus                                                | Esimene samm                                                         |
| ------------------------------------------ | ----------------------------------------------------- | -------------------------------------------------------------------- |
| Külastaja näeb vana teksti                 | Brauseri vahemälu                                     | Värskendage ja seejärel tehke kõva värskendus                        |
| Koguduse leht on kadunud                   | Kogudus on peatatud või arhiveeritud                  | Kontrollige olekut peatükis 16                                       |
| Palved ei esita heli                       | Heli ei ole kinnitatud või häält ei ole kunagi loodud | Avage palve, kontrollige vahekaarti Audio & Publication (peatükk 06) |
| Sündmused või teadaanded ei ole veebilehel | Selles versioonis on see nii kavandatud               | Öelge kasutajale, et ta kasutaks mobiilirakendust (peatükid 07, 08)  |
| Annetused näitavad `0.00`                  | Arvesse lähevad ainult pakkuja kinnitatud maksed      | Kontrollige makse olekut makseteenuse pakkuja juures (peatükk 10)    |

### Samm 5 — Teatage probleemist korralikult

Lisage need viis fakti:

1. Teate täpne tekst.
2. Lehe aadress.
3. Konto, mida kasutasite (e-post, mitte parool).
4. Kogudus, kus töötasite.
5. Kellaaeg koos ajavööndiga.

## Väljade selgitus

| Teadetes kasutatav termin | Mida see tähendab                                               |
| ------------------------- | --------------------------------------------------------------- |
| Scope                     | Platvormi osa, mida teie konto näeb                             |
| Jurisdiction              | Organisatsiooni sõlm, millega teie konto on seotud              |
| Permitted modules         | Lisalülitid üksikul töötaja kontol                              |
| Provider-confirmed        | Kinnitatud makse- või häälepakkuja poolt, mitte platvormi poolt |
| Approved                  | Olek, mis teeb koguduse avalikuks                               |
| Published                 | Olek, mis teeb sisu avalikuks                                   |

## Mis muutub veebilehel

Selles peatükis ei muutu midagi. See selgitab ainult teateid ja avalikke sümptomeid.

## Tavalised probleemid

| Olukord                                      | Parim järgmine samm                                     |
| -------------------------------------------- | ------------------------------------------------------- |
| Sama teade kordub pärast parandamist         | Muudatust ei salvestatud või hoiab vahemälu vana olekut | Laadige leht uuesti tühjendatud vahemäluga ja korrake tegevust üks kord |
| Leht kuvab ühte sõna (`Region`, `Analytics`) | Ajutine vaade                                           | Vt peatükk 25                                                           |
| Midagi selles raamatus ei sobi               | Koguge ülaltoodud viis fakti ja teatage need            | Ärge oletage tootmises                                                  |

Järgmine: [28. Sõnastik](28-glossary.md)
