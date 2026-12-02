# 02. Rollid ja see, mida näete

> Osa raamatust: Admini käsiraamat v1.0

## Mille jaoks see leht on

Igal töötaja kontol on üks roll. Roll otsustab, milliseid kogudusi saate avada, milliseid andmeid lugeda ja millised nupud töötavad. See peatükk näitab kümmet rolli, mis platvormiga kaasas on, ja ausat reeglit tühjade tabelite taga: **külgmenüü näeb kõigile ühesugune välja, selle sees olevad andmed mitte.**

## Kes seda kasutada saab

| Roll                | Kasutab seda peatükki, et                                  |
| ------------------- | ---------------------------------------------------------- |
| Kõik töötajad       | Mõista, miks menüü on nähtav, kuid tühi                    |
| Superadministraator | Otsustada, millise rolli anda uuele töötajale (peatükk 12) |

## Enne alustamist

- Logige esmalt sisse (peatükk 01).
- Teadke oma rolli. See on näidatud päises teie nime kõrval, näiteks `Church Admin` või `Administrator`.

## Samm-sammult

### Samm 1 — Võrrelge koguduse administraatorit superadministraatoriga

Koguduse administraator näeb samu külgmenüü gruppe, kuid koguduste loendis on ainult üks kogudus ja teistele kogudustele vastatakse _"You don't have access to that church."_

![Koguduse administraatori külgmenüü ja töölaud](../assets/02-roles/01-sidebar-church-admin.png)

1. Pange tähele külgmenüüd: Dashboard, My Voice, Churches, User Management, Central.
2. Pange tähele päist: teie konto nimi ja teie roll.
3. Loendurid kuuluvad nendele kogudustele, millega teie roll on seotud.

### Samm 2 — Võrrelge soovide lugejaga

Soovide lugeja saab avada lehe Requests, kuid näeb samas koguduses vähem ridu kui administraator.

![Soovide lugeja avatud leht Requests ühe reaga](../assets/02-roles/02-sidebar-request-reader.png)

1. Sama leht, sama kogudus, vähem ridu: privaatne palvesoov on välja filtreeritud.
2. Jalus selgitab seda: _"Only requests allowed by your church and sensitive-data permissions are visible."_

### Samm 3 — Võrrelge pastoriga

Pastor kasutab peamiselt **My Voice**; koguduse sisulehed on sõltuvalt õigustest ainult lugemiseks või blokeeritud.

![Pastori konto töölaua külgmenüü](../assets/02-roles/03-sidebar-pastor.png)

### Samm 4 — Tundke kümmet rolli

| Roll (süsteemi nimi)            | Mille jaoks see on                                                                     |
| ------------------------------- | -------------------------------------------------------------------------------------- |
| `prayer_user`                   | Baasroll, administratiivset tööd ei ole                                                |
| `prayer_request_reader`         | Ühe koguduse tavaliste palvesoovide lugemine                                           |
| `prayer_private_request_reader` | Tavaliste **ja** privaatsete palvesoovide lugemine                                     |
| `prayer_pastor`                 | Pastori konto: My Voice, koguduse sisu lugemine                                        |
| `prayer_church_admin`           | Ühe koguduse haldamine: profiil, palved, sündmused, teadaanded, pöördumised, annetused |
| `prayer_deanery_admin`          | Praostkonna koondvaade                                                                 |
| `prayer_diocese_admin`          | Piiskopkonna koondvaade                                                                |
| `prayer_country_admin`          | Riigi koondvaade                                                                       |
| `prayer_global_admin`           | Globaalne koondvaade                                                                   |
| `administrator`                 | Superadministraator: kõik platvormil                                                   |

### Samm 5 — Lugege tühja tabelit õigesti

| Mida näete                              | Mida see tähendab                                                           |
| --------------------------------------- | --------------------------------------------------------------------------- |
| Menüü avaneb, tabel ütleb "No data"     | Teie ulatuses ei ole kirjeid või teil ei ole nendele andmetele õigust       |
| "You don't have access to that church." | Kogudus on olemas, kuid teie roll ei ole sellega seotud                     |
| Nupp on puudu                           | Teie rollil ei ole selleks tegevuseks luba                                  |
| Leht näitab ainult loendureid `—`-ga    | Kogudus ei ole veel valitud; avage üks jaotisest **Churches → My Churches** |

## Väljade selgitus

| Väli                   | Mida see tähendab                                                                                         | Kohustuslik                |
| ---------------------- | --------------------------------------------------------------------------------------------------------- | -------------------------- |
| Roll                   | Ainus roll, mis on töötaja kontole määratud                                                               | Jah                        |
| Haldusala              | Organisatsiooni sõlm, millega töötaja konto on seotud (kogudus, praostkond, piiskopkond, riik, globaalne) | Jah                        |
| Lubatud moodulid       | Konto põhised lülitid rolli peal (peatükk 12)                                                             | Ei                         |
| Tundlike andmete õigus | Lisaluba, mida on vaja privaatsete palvesoovide lugemiseks                                                | Ainult soovide töötajatele |

## Mis muutub veebilehel

Mitte midagi. Rollid muudavad ainult seda, mida näevad **töötajad**. Külastaja näeb alati samu avalikke lehti.

Üks kaudne mõju tasub teada: kui rollil ei ole avaldamise õigust, ei jõua veebilehele midagi ka siis, kui kirje salvestatakse mustandina. Avaldamine on alati eraldi tegevus (peatükid 06 ja 08).

## Tavalised probleemid

| Sümptom                                  | Põhjus                                                                    | Lahendus                                                                |
| ---------------------------------------- | ------------------------------------------------------------------------- | ----------------------------------------------------------------------- |
| "You don't have access to that church."  | Teie roll ei ole selle kogudusega seotud                                  | Paluge superadministraatoril teie haldusala peatükis 12 muuta           |
| Privaatsed palvesoovid puuduvad loendist | Teie roll loeb ainult tavalisi palvesoove                                 | Superadministraator peab andma privaatse rolli või privaatse õiguse     |
| Keskuse lehed näitavad tühje loendureid  | Teie kontol ei ole kogu platvormiulatust                                  | Koguduse tasandi rollide puhul tavaline                                 |
| Näete menüüd, mida te ei peaks kasutama  | Külgmenüü on ühine; õigusi kontrollitakse iga lehe ja iga tegevuse juures | Jätke see tähelepanuta; tegevus lükatakse tagasi või loend jääb tühjaks |

Järgmine: [03. Minu kogudused](03-my-churches.md)
