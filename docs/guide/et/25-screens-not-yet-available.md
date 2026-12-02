# 25. Vaated, mis veel puuduvad

> Osa raamatust: Admini käsiraamat v1.0

## Mille jaoks see leht on

Navigatsioonis on kaks vaadet, mis on kättesaadavad, kuid selles väljaandes veel üles ehitamata. See peatükk nimetab need, näitab, mida need praegu kuvavad, ja selgitab, mida öelda kasutajale, kes neid küsib. Peatükk on selleks, et keegi ei peaks oletama, kas tühi leht on viga või puuduv funktsioon.

## Kes seda kasutada saab

| Lugeja        | Kasutus                                              |
| ------------- | ---------------------------------------------------- |
| Kõik töötajad | Tunnevad ära kaks ajutist vaadet                     |
| Koolitajad    | Vastavad õigesti küsimusele „miks see leht tühi on?“ |
| Klient        | Teavad, mis on kavas, mitte lubatud                  |

## Enne alustamist

- Mõlemad vaated on koguduse tööruumist kättesaadavad.
- Demobaasis on mõlema ala andmed olemas; lehed kuvavad siiski ainult üht sõna, sest vaated ise ei ole veel realiseeritud.

## Samm-sammult

### Samm 1 — Piirkonna töölaud

Avage `/dashboard/regions/<regionId>`, näiteks piirkondliku konto alt.

![Piirkonna ajutine vaade, mis kuvab ainult sõna Region](../assets/25-screens-not-yet-available/01-region-stub.png)

1. Leht kuvab ainult sõna **Region**.
2. Loendureid, filtreid ega tabeleid ei ole.
3. Siin ei saa midagi seadistada.

### Samm 2 — Koguduse analüütika

Avage kogudus ja valige **Analytics**.

![Analüütika ajutine vaade, mis kuvab ainult sõna Analytics](../assets/25-screens-not-yet-available/02-analytics-stub.png)

1. Leht kuvab ainult sõna **Analytics**.
2. Külastatavuse ja kaasatuse aruandlus ei ole veel saadaval.

### Samm 3 — Öelge kasutajale õige vastus

| Kasutaja küsib                  | Õige vastus                                                              |
| ------------------------------- | ------------------------------------------------------------------------ |
| „Miks see leht tühi on?“        | Vaade on selles väljaandes ajutine; see ei ole andmeprobleem             |
| „Kuidas ma külastatavust näen?“ | Veel ei ole saadaval; kasutage koguduse ülevaate loendureid (peatükk 04) |
| „Millal see tööle hakkab?“      | Küsige tooteomanikult; ärge lubage kuupäeva                              |

## Mis muutub veebilehel

Ei midagi. Kumbki vaade ei avalda midagi ja kummalgi ei ole avalikku vastet.

| Vaade               | Avalik vaste |
| ------------------- | ------------ |
| Piirkonna töölaud   | Puudub       |
| Koguduse analüütika | Puudub       |

## Tavalised probleemid

| Sümptom                              | Põhjus                                                                                | Lahendus                             |
| ------------------------------------ | ------------------------------------------------------------------------------------- | ------------------------------------ |
| Leht kuvab ainult sõna `Region`      | Piirkonna töölaud on ajutine vaade                                                    | Ootuspärane; midagi teha ei ole vaja |
| Leht kuvab ainult sõna `Analytics`   | Analüütika vaade on ajutine vaade                                                     | Ootuspärane; midagi teha ei ole vaja |
| Ka mõni teine menüüpunkt tundub tühi | Kontrollige seda peatükkide loendi vastu; kui sellel peatükki ei ole, teatage sellest | Teatage tooteomanikule koos URL-iga  |

Järgmine: [26. Veebilehe mõju kaart](26-website-impact-map.md)
