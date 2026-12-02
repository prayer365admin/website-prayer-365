# 09. Palve- ja hingehoidlikud pöördumised

> Osa raamatust: Admini käsiraamat v1.0

> **Tundlikud andmed.** Pöördumised võivad sisaldada isiklikke palveid ja kontaktandmeid. Lugege neid ainult siis, kui teie roll annab pöördumistele juurdepääsu, ja ärge kunagi kopeerige neid platvormilt välja.

## Mille jaoks see leht on

Külastajad saavad veebilehelt ja mobiilirakendusest saata kahte liiki pöördumisi: palvesoovi või hingehoidliku ehk kohtumispöördumise. Sellel lehel saavad volitatud töötajad neid lugeda ja võtta saatjaga ühendust andmete abil, mille inimene ise esitas.

## Kes seda kasutada saab

| Roll                                                        | Mis on nähtav                                               |
| ----------------------------------------------------------- | ----------------------------------------------------------- |
| `prayer_request_reader`                                     | Ainult tavalised pöördumised                                |
| `prayer_private_request_reader`                             | Tavalised **ja** privaatsed pöördumised                     |
| Koguduse administraator, kellel on pöördumistele juurdepääs | Sõltub õiguse andmisest                                     |
| Keskuse / piirkonna töötajad                                | Ainult koondinfo, privaatsed pöördumised vaikimisi puuduvad |

## Enne alustamist

- Avage kogudus ja seejärel **Church → Requests**.
- Kogudusel peavad olema pöördumised. Demobaasis on neid ainult Tallinn Demo Churchi kogudusel: üks tavaline ja üks privaatne.

## Samm-sammult

### Samm 1 — Avage loend

![Pöördumiste loend tüübi vahekaartide, liigituse filtriga ja nelja veeruga](../assets/09-requests/01-requests-list.png)

1. Valige vahekaart: **Prayer requests** või **Pastoral / Meeting requests**.
2. Kasutage **Filter classification**, et näidata **Standard** või **Private**.
3. Veerud on **Subject / type, Classification, Received, Actions**.
4. Lugege jalust: _"Only requests allowed by your church and sensitive-data permissions are visible."_

### Samm 2 — Mõistke, mida kaks liigitust tähendavad

| Ligitus  | Kes seda lugeda saab                                 |
| -------- | ---------------------------------------------------- |
| Standard | Soovide töötajad, kellel pole privaatset juurdepääsu |
| Private  | Ainult kontod, kellel on privaatne õigus             |

Tõestus demobaasist: sama kogudus näitab administraatorile kahte rida ja soovide lugejale ühte rida.

### Samm 3 — Avage pöördumine

Vajutage rea toimingut, et avada detailvaade.

![Pöördumise detailvaade liigituse märgise, sõnumi ja kontaktieelistustega](../assets/09-requests/02-request-detail-private.png)

1. Päis kordab pealkirja ja liigituse märgist (**Private** selles näites).
2. **Submitted message** on see, mida inimene kirjutas.
3. **Contact preferences** loetleb viisi ja andmed: e-post, telefon (või _Not supplied_), kättesaadavus.
4. Vajutage **Use supplied email**, et võtta inimesega ühendust tema antud andmete kaudu.

### Samm 4 — Arvestage selle versiooni piirangutega

Leht ütleb piirangud selgelt: _"No in-app reply, status assignment or confirmed meeting booking."_

1. Siin ei ole vastamiskasti ega staatust, mida määrata.
2. Ühenduse võtmine toimub väljaspool platvormi — e-posti või telefoniga.
3. Miski, mida te sellel lehel teete, ei muuda külastaja jaoks midagi.

## Väljade selgitus

| Väli              | Mida see tähendab                                        |
| ----------------- | -------------------------------------------------------- |
| Subject / type    | Lühikokkuvõte ja pöördumise liik (palve, hingehoid)      |
| Classification    | Standard või Private                                     |
| Received          | Millal pöördumine saabus                                 |
| Submitted message | Inimese kirjutatud tekst                                 |
| Preferred method  | E-post, telefon või rakendusesisene eelistus             |
| Email / Phone     | Kontaktandmed nii, nagu need esitati, või _Not supplied_ |
| Availability      | Ajavahemik, mille inimene esitas                         |

## Mis muutub veebilehel

Mitte miski. Pöördumised liiguvad **veebilehelt** ja rakendusest **töölauda**; miski, mis siin kirjutatakse, ei lähe tagasi avalikele lehtedele. Avalikku pöördumiste loendit ei ole.

| Suund                            | Käitumine                              |
| -------------------------------- | -------------------------------------- |
| Külastaja esitab pöördumise      | Rida ilmub siia sama sessiooni jooksul |
| Töötaja loeb pöördumist          | Külastajale nähtav muutus puudub       |
| Töötaja võtab inimesega ühendust | Väljaspool platvormi                   |
| Pöördumine kustutatakse          | Avalikku mõju ei ole                   |

## Tavalised probleemid

| Sümptom                            | Põhjus                                                                   | Lahendus                                                                              |
| ---------------------------------- | ------------------------------------------------------------------------ | ------------------------------------------------------------------------------------- |
| Privaatset pöördumist pole loendis | Teie rollil puudub privaatne õigus                                       | Superadministraator peab määrama `prayer_private_request_reader` või andma õiguse     |
| "No data"                          | Kogudusel pole pöördumisi või teie rollil pole pöördumistele juurdepääsu | Kontrollige demokogudust andmete osas või taotlege juurdepääsu                        |
| E-post puudub                      | Inimene valis ainult telefoni                                            | Kasutage telefoninumbrit; detailvaade näitab _Phone: Not supplied_, kui number puudub |
| Te ei saa siit vastata             | See ei kuulu selle versiooni juurde                                      | Kasutage **Use supplied email** ja vastake oma postkastist                            |

Järgmine: [10. Annetused](10-donations.md)
