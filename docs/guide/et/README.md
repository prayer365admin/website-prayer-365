# Prayer 365 — Admini käsiraamat

| Väli      | Väärtus                                                                      |
| --------- | ---------------------------------------------------------------------------- |
| Dokument  | Admini käsiraamat — iga töölaua funktsioon ja selle mõju veebilehele         |
| Versioon  | 1.0                                                                          |
| Kuupäev   | 5. detsember 2026                                                            |
| Autor     | Catatia engineering                                                          |
| Kinnitaja | [Täpsustamisel]                                                              |
| Lugejad   | Koguduse administraatorid, keskuse töötajad, superadministraatorid, pastorid |

## Mis see raamat on

Samm-sammuline käsiraamat Prayer 365 admini töölaua jaoks. Iga peatükk käsitleb ühte vaadet: mille jaoks see on, kes seda kasutada saab, nummerdatud sammud koos kommenteeritud ekraanipiltidega, mida iga väli tähendab, mis muutub avalikul veebilehel ja milliseid probleeme võite kohata.

Raamat kirjeldab toodet **nii, nagu see praegu töötab**. Kui vaade on ajutine või funktsioon ei ole veel ühendatud, ütleb raamat seda, selle asemel et samme välja mõelda (peatükk 25 ja peatükk 24 on need kaks juhtumit).

## Kuidas alustada

1. Lugege [00. Raamatu kaart](00-index.md) — täielik peatükkide loend ja ekraanipiltide legend.
2. Lugege [01. Alustamine](01-getting-started.md), kui te ei ole kunagi sisse loginud.
3. Lugege [02. Rollid ja see, mida näete](02-roles-and-what-you-can-see.md) — külgmenüü näitab ainult seda, mida teie roll saab kasutada, ja samamoodi on piiratud andmed selle sees.
4. Hoidke töötades lahti [26. Veebilehe mõju kaart](26-website-impact-map.md): see on ainus leht, mis vastab küsimusele "mida see külastajate jaoks muutis?".

## Mida raamat katab

| Osa                   | Peatükid | Ulatus                                                                                                                    |
| --------------------- | -------- | ------------------------------------------------------------------------------------------------------------------------- |
| Alustus               | 01–02    | Sisselogimine, rollid, navigeerimine                                                                                      |
| Koguduse töö          | 03–11    | Koguduste loend, ülevaade, profiil, palved, sündmused, teadaanded, pöördumised, annetused, My Voice                       |
| Juhtimine ja vastutus | 12–14    | Töötajate kontod, rollid ja õigused, kliendid                                                                             |
| Keskuse haldamine     | 15–24    | Ülevaade, kogudused, pastorid, kõik palved, hääleprofiilid, hierarhia, riigid, keeled, teadaanded, teavitused, põhiandmed |
| Viited                | 25–28    | Vaated, mis veel puuduvad, veebilehe mõju kaart, probleemide lahendamine, sõnastik                                        |

## Ekraanipiltidest

- 61 kommenteeritud ekraanipilti, mis on tehtud kohalikult töötava tootekoopia põhjal.
- Iga ekraanipilt pärineb **demobaasist**: valed kogudused, valed pastorid, valed annetused, tegelikke kliendiandmeid ei ole.
- Punased kastid märgivad elemendi, millele samm viitab; punane number näitab sammude järjekorda.
- Ühelgi pildil ei ole parooli, tokenit ega kliendi saladust.

## Selle väljaande teadaolevad piirid

| Piirang                                                                               | Kus seda selgitatakse |
| ------------------------------------------------------------------------------------- | --------------------- |
| Sündmused ja teadaanded jõuavad mobiilirakendusse, mitte koguduse avalikule lehele    | Peatükid 07, 08, 26   |
| Piirkonna töölaud ja koguduse analüütika on ajutised vaated                           | Peatükk 25            |
| Brändi- ja värviregistrid on tühjad; tegelik värvipalett on ehituse konfiguratsioonis | Peatükk 24            |
| Pöördumistele ei saa platvormi sees vastata                                           | Peatükk 09            |
| Annetuste summad loevad ainult makseteenuse pakkuja kinnitatud makseid                | Peatükk 10            |

## Raamatu konventsioonid

| Konventsioon                               | Tähendus                                                  |
| ------------------------------------------ | --------------------------------------------------------- |
| **Paks tekst**                             | Silt, mida näete ekraanil, täpselt nii nagu kirjas        |
| `Code style`                               | Väärtus, aadress või süsteemi nimi                        |
| Hoiatuskast                                | Tegevus, mida on raske tagasi võtta, või tundlikud andmed |
| `Refresh` / `Publish required` / `Rebuild` | Kui kiiresti muudatus veebilehele jõuab (peatükk 26)      |

## PDF-väljaanne

Selles kaustas olev `Prayer365-Admin-Guidebook-v1.0-ET.pdf` on sama raamat ühe A4-failina (135 lehekülge, klikitavad järjehoidjad, leheküljenumbrid). Pärast mis tahes peatüki muutmist ehitage see uuesti:

```bash
node .hermes/scripts/guide/build-guide-html.mjs docs/guide/et et   # markdown -> docs/guide/.build/guide-et.html
# then print that HTML to PDF with the print-to-PDF CDP call (see .hermes/scripts/guide/README.md)
```

Kokkuvõte: 29 dokumenti, 61 kommenteeritud ekraanipilti ja üks kontrollskript väravana.
