# 20. Organisatsiooni hierarhia

> Osa raamatust: Admini käsiraamat v1.0

## Mille jaoks see leht on

Hierarhia on platvormi skelett: iga kogudus asub praostkonnas, praostkond piiskopkonnas, piiskopkond riigis, üleilmse juure all. Töötajate jurisdiktsioonid, piirkondlik aruandlus ja koguduste paigutus tulevad kõik sellest puust.

## Kes seda kasutada saab

| Roll                                              | Mida saab teha                                        |
| ------------------------------------------------- | ----------------------------------------------------- |
| Superadministraator                               | Luua ja ümber korraldada mis tahes sõlme              |
| Riigi / piiskopkonna / praostkonna administraator | Lugeda puud; muudatused jäävad superadministraatorile |
| Koguduse töötaja                                  | Ainult lugeda; tema koguduse sõlm on fikseeritud      |

## Enne alustamist

- Mõistke enne millelegi puutumist viit tasandit: **Global → Country → Diocese → Deanery → Church**.
- Koguduse paigutus määratakse loomisel (peatükk 16) ja seda muudetakse siin, mitte koguduse profiilis.

## Samm-sammult

### Samm 1 — Lugege puud

Minge **Central → Hierarchy**.

![Organisatsioonipuu üleilmse juure, riigi, piiskopkondade, praostkondade ja koguduste sõlmedega](../assets/20-organization-hierarchy/01-tree.png)

1. Alapealkiri selgitab eesmärki: _"Arrange countries, dioceses, deaneries and churches in the agreed hierarchy."_
2. Iga kaart näitab sõlme nime ja tüüpi: `Global`, `Country`, `Diocese`, `Deanery`, `Church`.
3. Taandamine näitab ülemastet. Demobaasi puu on `PRAYER Global Root → Estonia Country → Estonia Diocese → Estonia Deanery / Tallinn Deanery → church nodes`.

### Samm 2 — Avage sõlm

1. Vajutage sõlme kaardile, et näha selle üksikasju.
2. Üksikasjad näitavad sõlme tüüpi, selle ülemastet ja sellele kinnitatud alamsõlmi.

### Samm 3 — Lisage või liigutage sõlme

1. Lisage alamsõlm õige ülemasõlme alla.
2. Sisestage nimi täpselt nii, nagu organisatsioon seda kirjutab; see kuvatakse töölaual kõikides valijates.
3. Koguduse teise praostkonda viimiseks liigutage selle koguduse sõlme, mitte koguduse profiili.

### Samm 4 — Hoidke puu ausana

| Reegel                                                          | Miks                                          |
| --------------------------------------------------------------- | --------------------------------------------- |
| Üks sõlm iga tegeliku organisatsiooniüksuse kohta               | Duplikaadid kuvatakse igas valijas kaks korda |
| Ärge kunagi kustutage sõlme, millel on kogudused                | Kogudused kaotavad oma paigutuse              |
| Ärge nimetage sõlme ümber, et parandada koguduse nime kirjaviga | Koguduse nimi asub peatükis 16 ja 05          |

## Väljade selgitus

| Väli     | Mida see tähendab                                     |
| -------- | ----------------------------------------------------- |
| Name     | Organisatsiooniüksuse nimi, mida näidatakse valijates |
| Type     | Global, Country, Diocese, Deanery või Church          |
| Parent   | Sõlm selle kohal                                      |
| Children | Sõlmed selle all (praostkonna puhul kogudused)        |

## Mis muutub veebilehel

Hierarhia ise ei ole avalik, kuid see määrab, kes saab avaldada:

| Muudatus                               | Avalik mõju                                                            |
| -------------------------------------- | ---------------------------------------------------------------------- |
| Kogudus viiakse teise praostkonda      | Nähtavat muutust pole; koguduse leht jääb samaks                       |
| Riik või piiskopkond nimetatakse ümber | Selles versioonis nähtavat muutust pole                                |
| Koguduse sõlm eemaldatakse             | Kogudus kaotab paigutuse ja võib muutuda haldamatuks                   |
| Töötaja jurisdiktsioon muutub          | Muutub, mida see inimene saab avaldada, mis ajapikku muudab veebilehte |

## Tavalised probleemid

| Sümptom                                   | Põhjus                                        | Parandus                                          |
| ----------------------------------------- | --------------------------------------------- | ------------------------------------------------- |
| Koguduse loomise vormil puudub praostkond | Sõlme ei ole selle piiskopkonna all olemas    | Looge see esmalt siin                             |
| Kogudus ilmub vale piiskopkonna alla      | Paigutus määrati loomisel                     | Liigutage koguduse sõlm õigesse praostkonda       |
| Sõlme ei saa kustutada                    | Sellel on kinnitatud alamsõlmed või kogudused | Liigutage või arhiveerige esmalt alamsõlmed       |
| Kaks samanimelist sõlme                   | Varem loodud duplikaat                        | Jätke see, millel on kogudused; arhiveerige teine |

Järgmine: [21. Riigid ja keeled](21-countries-and-languages.md)
