# 18. Kõik palved

> Osa raamatust: Admini käsiraamat v1.0

## Mille jaoks see leht on

See on kogudusteülene palvete nimekiri. See vastab küsimusele "mis on platvormil avaldatud ja mis vajab ülevaatamist". Palve kirjutamine käib täpselt nagu peatükis 06; see leht muudab ainult ulatust.

## Kes seda kasutada saab

| Roll                    | Mida saab teha                                          |
| ----------------------- | ------------------------------------------------------- |
| Superadministraator     | Lugeda ja hallata iga palvet                            |
| Keskuse töötaja         | Sama, oma ulatuse piires                                |
| Koguduse administraator | Loeb ainult koguduse nimekirja (peatükk 06), mitte seda |

## Enne alustamist

- Minge **Central → Prayers**.
- Teadke erinevust: koguduse palvete leht töötab ühe koguduse sees; see leht kogub kõik kokku ja lisab veeru **Church**.

## Samm-sammult

### Samm 1 — Avage nimekiri

![Kõigi palvete nimekiri koguduse veeru, olekufiltriga ja kümne reaga](../assets/18-central-prayers/01-all-prayers.png)

1. Alapealkiri kirjeldab eesmärki: _"Palved igast kogudusest. Avage palve, et seda üle vaadata, avaldada või selle heli hallata."_
2. Veerud: **No., Title, Church, Status, Published at, Actions**.
3. Filtreerige valikutega **All Church** ja **All Status**.
4. Jalus näitab kõigi ridade arvu: _"Showing 1 - 10 of 10 prayers"_ demobaasis.

### Samm 2 — Võrrelge koguduse nimekirjaga

| Koguduse palvete nimekiri (peatükk 06) | See leht                          |
| -------------------------------------- | --------------------------------- |
| Ainult üks kogudus                     | Kõik kogudused teie ulatuses      |
| Vahelehed praeguste ja arhiivi jaoks   | Olekufilter `Published` / mustand |
| Koguduse veerg puudub (kaudne)         | **Church** veerg on selgesõnaline |
| Avatakse koguduse menüüst              | Avatakse jaotisest **Central**    |

### Samm 3 — Vaadake palve üle

Vajutage rea toimingut, et palve avada. Redaktor on sama mis peatükis 06:

1. **Text** vaheleht — lugege ja parandage teksti.
2. **Audio & Publication** vaheleht — kontrollige ülevaatamise olekut, genereerige või kinnitage heli, seejärel avaldage või ajastage avaldamine.

### Samm 4 — Hoidke järjekord tühi

Loendur **Prayers to review** keskuse ülevaates (peatükk 15) loeb, mis siin ootab. Palve ootab, kui:

| Mida oodatakse                      | Parandus                                 |
| ----------------------------------- | ---------------------------------------- |
| Teksti ülevaatamine pole kinnitatud | Avage palve, **Review text → Approved**  |
| Heli veel pole                      | Genereerige heli (hääl peab olema READY) |
| Heli pole kinnitatud                | Kuulake ja seejärel kinnitage            |
| Avaldamise kuupäev on tulevikus     | Midagi teha pole; oodake kuupäeva        |

## Väljade selgitus

| Veerg        | Mida see tähendab                        |
| ------------ | ---------------------------------------- |
| No.          | Rea number praegusel lehel               |
| Title        | Palve pealkiri                           |
| Church       | Kogudus, kellele palve kuulub            |
| Status       | `Published` või mustand                  |
| Published at | Avaldamise kuupäev päeva, kuu ja aastana |
| Actions      | Avab palve redaktori                     |

## Mis muutub veebilehel

Samad reeglid nagu peatükis 06, rakendatuna kõikidele kogudustele:

| Toiming siin                    | Avalik tulemus                                                              |
| ------------------------------- | --------------------------------------------------------------------------- |
| Palve avaldamine                | Kuvatakse selle koguduse lehel, lehel `/prayers` ja lehel `/prayers/<slug>` |
| Heli kinnitamine                | Avaliku lehe pleier esitab kinnitatud heli                                  |
| Avaldatud palve teksti muutmine | Avalikult ei muutu midagi enne, kui uus versioon avaldatakse                |
| Palve jätmine mustandiks        | Midagi avalikku                                                             |

## Tavalised probleemid

| Sümptom                                               | Põhjus                                                   | Parandus                                                               |
| ----------------------------------------------------- | -------------------------------------------------------- | ---------------------------------------------------------------------- |
| Palve ei ilmu siin                                    | See kuulub kogudusele väljaspool teie ulatust            | Filtreerige koguduse järgi; kui seda pole, on teie rolli ulatus kitsam |
| Veerg Church näitab ootamatut kogudust                | Palve loodi teise koguduse kontekstis                    | Avage see ja kontrollige navigeerimisteed                              |
| Nupp Publish puudub                                   | Teie rollil pole avaldamise õigust                       | Peatükk 13 selgitab seda õigust                                        |
| Loendur näitab "to review", aga nimekiri tundub puhas | Loendur hõlmab ka heli ülevaatamist, mitte ainult teksti | Avage palved, mille heli pole kinnitatud                               |

Järgmine: [19. Hääleprofiilid](19-central-voice-profiles.md)
