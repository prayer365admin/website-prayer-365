# 02. Rollid ja see, mida näete

> Osa raamatust: Admini käsiraamat v1.0

## Mille jaoks see leht on

Igal töötaja kontol on üks roll. Roll otsustab, millist organisatsiooni osa saate avada, milliseid andmeid lugeda ja millised nupud töötavad. See peatükk näitab kümmet rolli, mis platvormiga kaasas on, ja reeglit menüüde taga: **külgmenüü näitab ainult seda, mida teie roll saab kasutada, ja andmed selle sees on samamoodi piiratud.**

## Kes seda kasutada saab

| Roll                | Kasutab seda peatükki, et                              |
| ------------------- | ------------------------------------------------------ |
| Kõik töötajad       | Mõista, miks mõni menüükirje või nupp puudub           |
| Superadministraator | Otsustada, millise rolli anda töötajale (peatükk 12)   |
| Piirkonna admin     | Kontrollida, milliseid rolle tohib oma piirkonnas luua |

## Enne alustamist

- Logige esmalt sisse (peatükk 01).
- Teadke oma rolli. See on näidatud päises teie nime kõrval, näiteks `Church Admin` või `Administrator`.
- Roll on alati seotud organisatsiooni sõlmega: kogudus, praostkond, piiskopkond, riik või globaalne juur.

## Samm-sammult

### Samm 1 — Mõistke kolme ulatuse taset

| Tase                   | Mida see tähendab                                            | Näidisrollid                                      |
| ---------------------- | ------------------------------------------------------------ | ------------------------------------------------- |
| Enda töö               | Näete ainult kirjeid, mille te ise lõite või esitasite       | Pastor                                            |
| Üks kogudus            | Haldate kõiki funktsioone koguduses, millega konto on seotud | Koguduse administraator                           |
| Piirkond või globaalne | Haldate kõike oma sõlmes või kogu platvormil                 | Praostkonna, piiskopkonna, riigi, globaalne admin |

Taset kontrollitakse serveris, mitte ainult menüü peitmisega. Kui sisestate väljapoole oma taset jääva kirje aadressi, vastab süsteem "not found" või "no access".

### Samm 2 — Võrrelge põhirolle

| Roll (süsteemi nimi)                                             | Mida inimene saab teha                                                                                                                                                                                                                                                  |
| ---------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Klient (`prayer_user`)                                           | Kasutada mobiilirakendust ja avalikku veebilehte. Töölauale juurdepääs puudub.                                                                                                                                                                                          |
| Pastor (`prayer_pastor`)                                         | My Prayers: luua, muuta ja kustutada ainult oma palveid. My Voice: esitada ja jälgida oma häälenäidiseid. Luua heli oma palvele. Lugeda pastori nimekirja, mida palvevorm vajab.                                                                                        |
| Koguduse admin (`prayer_church_admin`)                           | Kõik ühes koguduses: profiil, pastorid, palved (sh kustutamine), teksti ülevaatus, heli loomine, avaldamine, sündmused, teadaanded, teenistusajad, pöördumised, annetused, arvud, meedia. Töötajate kontosid, koguduse loomist/kustutamist ja platvormi seadeid ei ole. |
| Praostkonna admin (`prayer_deanery_admin`)                       | Koguduse admini töö kõigis praostkonna kogudustes, lisaks töötajate kontod alla oma taseme ja koguduse elutsükkel. Ei saa anda rolli, mis on kõrgem kui tema enda oma.                                                                                                  |
| Piiskopkonna admin (`prayer_diocese_admin`)                      | Sama töö kõigis piiskopkonna kogudustes.                                                                                                                                                                                                                                |
| Riigi admin (`prayer_country_admin`)                             | Sama töö kõigis riigi kogudustes.                                                                                                                                                                                                                                       |
| Globaalne admin (`prayer_global_admin`)                          | Kogu platvorm: iga sõlm, iga kogudus, iga töötaja konto ja platvormi seaded.                                                                                                                                                                                            |
| Superadministraator (`administrator`)                            | Kõik, mida globaalne admin saab, pluss rollide ja õiguste määratlused.                                                                                                                                                                                                  |
| Pöördumiste lugeja (`prayer_request_reader`)                     | Lugeda tavalisi palvesoove seotud koguduses.                                                                                                                                                                                                                            |
| Privaatsete pöördumiste lugeja (`prayer_private_request_reader`) | Lugeda tavalisi ja privaatseid palvesoove seotud koguduses.                                                                                                                                                                                                             |

### Samm 3 — Teadke, mis jääb ainult superadministraatorile

Need toimingud ei ole kunagi koguduse ega piirkonna admini jaoks saadaval:

| Valdkond                    | Näited                                                          |
| --------------------------- | --------------------------------------------------------------- |
| Rollide määratlused         | Kohandatud rolli loomine, süsteemse rolli muutmine              |
| Organisatsiooni hierarhia   | Riikide, piiskopkondade, praostkondade loomine või liigutamine  |
| Platvormi seaded            | Riigid ja keeled, üldpalved, teavituste reeglid                 |
| Süsteemsete rollide õigused | Kümme kaasasolevat rolli on ainult lugemiseks; allikaks on seed |

Piirkonna adminid saavad hierarhiat ja rollide nimekirja lugeda, et töötaja vorm saaks näidata sõlme- ja rollivalijat. Neid muuta ei saa.

### Samm 4 — Lugege tühja tabelit õigesti

| Mida näete                              | Mida see tähendab                                                           |
| --------------------------------------- | --------------------------------------------------------------------------- |
| Menüü avaneb, tabel ütleb "No data"     | Teie ulatuses ei ole kirjeid või teil ei ole nendele andmetele õigust       |
| Menüükirje puudub                       | Teie rollil ei ole sellele lehele luba                                      |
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

| Sümptom                                  | Põhjus                                                                | Lahendus                                                                |
| ---------------------------------------- | --------------------------------------------------------------------- | ----------------------------------------------------------------------- |
| "You don't have access to that church."  | Teie roll ei ole selle kogudusega seotud                              | Paluge superadministraatoril või piirkonna adminil haldusala muuta      |
| Pastor näeb teiste palveid               | Kontol on veel vana roll                                              | Paluge adminil pastori roll uuesti rakendada ja logige uuesti sisse     |
| Privaatsed palvesoovid puuduvad loendist | Teie roll loeb ainult tavalisi palvesoove                             | Superadministraator peab andma privaatse rolli või privaatse õiguse     |
| Keskuse lehed näitavad tühje loendureid  | Teie kontol ei ole selle sõlme ulatust                                | Koguduse tasandi rollide puhul tavaline                                 |
| Näete menüüd, mida te ei peaks kasutama  | Külgmenüü on ühine; õigusi kontrollitakse iga lehe ja tegevuse juures | Jätke see tähelepanuta; tegevus lükatakse tagasi või loend jääb tühjaks |

Järgmine: [03. Minu kogudused](03-my-churches.md)
