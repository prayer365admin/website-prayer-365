# 03. Minu kogudused

> Osa raamatust: Admini käsiraamat v1.0

## Mille jaoks see leht on

Koguduste nimekiri on uks kõige muu juurde. Koguduse administraator näeb kogudust või kogudusi, mis on talle määratud; superadministraator näeb kõiki platvormi kogudusi. Siit avate koguduse ja töötate selle sees.

## Kes seda kasutada saab

| Roll                                      | Mida nimekiri näitab                                              |
| ----------------------------------------- | ----------------------------------------------------------------- |
| Koguduse administraator                   | Ainult kontoga seotud kogudused                                   |
| Pastor                                    | Määratud kogudus, enamiku tegevuste puhul ainult lugemine         |
| Piirkonna / keskuse / superadministraator | Kõik kogudused oma ulatuses koos riigi ja organisatsiooni sõlmega |

## Enne alustamist

- Logige sisse (peatükk 01).
- Kui ootate rohkem kogudusi, kui näete, on teie pädevuspiirkond kitsam, kui arvate (peatükk 02).

## Samm-sammult

### Samm 1 — Avage koguduste nimekiri

Minge jaotisse **Churches → My Churches**.

![Koguduste nimekiri lehe pealkirja, koguduse rea ja märgitud Open-toiminguga](../assets/03-my-churches/01-church-list.png)

1. Lugege veergu **Church**, et leida kogudus.
2. Veerg **Location** näitab linna, kui kogudusel on aadress.
3. Veerg **Status** näitab koguduse elutsükli olekut (`Approved` demobaasis).
4. Veerg **Access** näitab, mida teie konto selle kogudusega teha saab (`administrator` superadministraatori puhul).

### Samm 2 — Filtreerige nimekiri

1. Kasutage **All Location**, et piirata nimekirja koha järgi.
2. Kasutage **All status**, et näidata ainult kinnitatud, ootel, peatatud või arhiveeritud kogudusi.
3. Jalus loeb kokku selle, mida parasjagu näete: _"Showing 1 - 5 of 5 churches"_.

### Samm 3 — Avage kogudus

Vajutage real **Open**. Jõuate koguduse ülevaatele (peatükk 04).

## Väljade selgitus

| Veerg          | Mida see tähendab                                                   |
| -------------- | ------------------------------------------------------------------- |
| Church         | Koguduse nimi, mis on võetud koguduse profiilist                    |
| Location       | Linn, mis on täidetud profiili vahelehelt Location & Contact        |
| Status         | Elutsükli olek: Pending, Approved, Suspended, Archived (peatükk 16) |
| Access         | Teie õiguste tase selle koguduse jaoks                              |
| Actions → Open | Avab koguduse tööruumi                                              |

## Mis muutub veebilehel

See leht on töötajate nimekiri, seega ei avaldata siit midagi. Kaks veergu on avalike andmete peegeldused:

| Töölaua veerg                                         | Avalik leht, mis seda näitab                                           |
| ----------------------------------------------------- | ---------------------------------------------------------------------- |
| Koguduse nimi                                         | Kaardi pealkiri lehel `/churches` ja pealkiri lehel `/churches/<slug>` |
| Location                                              | Linnarea koguduse nime all avalikus profiilis                          |
| Kaanepilt (koguduse kaardil kogudusepõhisel töölaual) | Kaardi pilt lehel `/churches`                                          |

Kogudust, mille olek **ei ole** Approved, ei ole avalikus nimekirjas üldse — külastaja ei näe selle kohta ei kaarti ega lehte.

## Tavalised probleemid

| Sümptom                                    | Põhjus                                                                        | Lahendus                                                |
| ------------------------------------------ | ----------------------------------------------------------------------------- | ------------------------------------------------------- |
| Nimekiri näitab vähem kogudusi, kui ootate | Rolli pädevuspiirkond on kogu platvormist kitsam                              | Paluge superadministraatoril pädevuspiirkonda laiendada |
| "No data"                                  | Kontoga ei ole ühtegi kogudust seotud                                         | Looge konto või siduge see peatükis 12                  |
| **Open** ei tee midagi                     | Koguduse rida kuulub teise organisatsiooni ja teie roll ei saa sinna siseneda | Kasutage kontot, millel on see pädevuspiirkond          |

Järgmine: [04. Koguduse ülevaade](04-church-overview.md)
