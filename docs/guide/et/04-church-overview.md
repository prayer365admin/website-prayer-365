# 04. Koguduse ülevaade

> Osa raamatust: Admini käsiraamat v1.0

## Mille jaoks see leht on

Koguduse ülevaade on ühe koguduse avaleht. See vastab ühe pilguga neljale küsimusele: kui palju inimesi meid jälgib, milline on tänane palve, millal on järgmine jumalateenistus ja mida me sel nädalal inimestele ütleme.

## Kes seda kasutada saab

| Roll                                      | Kas saab avada                   |
| ----------------------------------------- | -------------------------------- |
| Koguduse administraator                   | Jah, oma koguduste puhul         |
| Pastor                                    | Jah, ainult lugemiseks           |
| Piirkonna / keskuse / superadministraator | Jah, kõiki kogudusi oma ulatuses |

## Enne alustamist

- Avage kogudus jaotisest **Churches → My Churches** (peatükk 03).
- Loendurid loevad andmeid reaalajas andmebaasist; täiesti uus kogudus näitab nulle, mitte vigu.

## Samm-sammult

### Samm 1 — Lugege loendureid

![Koguduse ülevaade tänase palve, järgmiste jumalateenistuste, sündmuste ja teadaannetega](../assets/04-church-overview/01-overview.png)

| Loendur             | Mida see loeb                                                                      |
| ------------------- | ---------------------------------------------------------------------------------- |
| Followers           | Inimesed, kes määrasid selle koguduse oma kodukoguduseks veebilehel või rakenduses |
| Prayer reads        | Korrad, mil selle koguduse avaldatud palve on avatud                               |
| Confirmed donations | Raha, mille makseteenuse pakkuja on selle koguduse jaoks kinnitanud                |

Kriips (`—`) tähendab, et number ei ole valitud perioodi kohta veel saadaval, mitte et kogudusega on midagi valesti.

### Samm 2 — Kontrollige tänast palvet

Plokk **Today's Prayer** näitab palvet, mis on täna avaldatud, selle all pastori nimi ja roll. Vajutage **Open prayer**, et seda muuta (peatükk 06).

### Samm 3 — Kontrollige jumalateenistuste ajakava

Plokk **Next Service** loetleb järgmised jumalateenistuste ajad koos päeva, kellaaja ja teenistuse nimega. Vajutage **View schedule**, et muuta profiilis tervet nädalaajakava (peatükk 05, vaheleht Service Times).

### Samm 4 — Kontrollige tulevasi sündmusi ja teadaandeid

Mõlemad plokid näitavad paari järgmist kirjet koos kuupäevadega.

1. Vajutage **View events**, et avada sündmuste leht (peatükk 07).
2. Vajutage teadaannete plokis **View schedule**, et avada teadaannete leht (peatükk 08).

### Samm 5 — Muutke profiili

Vajutage lehe ülaosas **Edit profile**, et liikuda koguduse profiilile (peatükk 05).

## Väljade selgitus

| Plokk               | Kust andmed tulevad                                                        |
| ------------------- | -------------------------------------------------------------------------- |
| Followers           | Kliendikontod, mis valisid selle koguduse kodukoguduseks                   |
| Prayer reads        | Veebilehe ja rakenduse registreeritud palve vaatamised                     |
| Confirmed donations | Maksekanded, mille pakkuja olek on kinnitatud                              |
| Today's Prayer      | Palve, mille avaldamise kuupäev on täna                                    |
| Next Service        | Profiili jumalateenistuste ajad, järjestatud nädalapäeva ja kellaaja järgi |
| Upcoming events     | Sündmused, mille alguskuupäev on tulevikus                                 |
| Announcements       | Selle koguduse avaldatud teadaanded                                        |

## Mis muutub veebilehel

Ülevaade on kokkuvõte, seega ei avalda see ise midagi. See peegeldab kuut avalikku plokki lehel `/churches/<slug>`:

| Ülevaate plokk             | Avalik plokk koguduse lehel                                                                                            |
| -------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| Koguduse nimi ja kaanepilt | Lehe pealkiri ja hero-pilt                                                                                             |
| Today's Prayer             | Jaotis Prayer Lists                                                                                                    |
| Next Service               | Jaotis Worship Services & Regular Liturgies                                                                            |
| Followers                  | Avalikult ei näidata                                                                                                   |
| Confirmed donations        | Avalikult ei näidata                                                                                                   |
| Events, announcements      | Näidatakse mobiilirakenduses; avalik koguduse leht ei kuva neid plokke selles versioonis (vt peatükk 07 ja peatükk 08) |

## Tavalised probleemid

| Sümptom                                 | Põhjus                                          | Lahendus                                      |
| --------------------------------------- | ----------------------------------------------- | --------------------------------------------- |
| "No prayers published yet."             | Ühelgi palvel ei ole tänast avaldamiskuupäeva   | Avaldage palve (peatükk 06)                   |
| "No service times scheduled."           | Profiilis ei ole jumalateenistuste ridu         | Lisage need profiilis, vaheleht Service Times |
| Loendurid jäävad nulli                  | Uuel kogudusel ei ole veel külastajate tegevust | Uue koguduse puhul ootuspärane                |
| "You don't have access to that church." | Konto ei ole selle kogudusega seotud            | Kontrollige pädevuspiirkonda peatükis 12      |

Järgmine: [05. Koguduse profiil](05-church-profile.md)
