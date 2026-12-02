# 15. Keskuse ülevaade

> Osa raamatust: Admini käsiraamat v1.0

## Mille jaoks see leht on

Keskuse ülevaade on keskuse töötajate platvormiülene avaleht. See näitab, kui palju kogudusi on olemas, millised kinnitused ootavad, kui palju hääli ootab ülevaatamist ja kui palju palveid ootab avaldamist.

## Kes seda kasutada saab

| Roll                                                          | Saab avada                                   |
| ------------------------------------------------------------- | -------------------------------------------- |
| Superadministraator                                           | Jah                                          |
| Globaalne / riigi / piiskopkonna / praostkonna administraator | Jah, oma tasandi ulatuses                    |
| Koguduse töötaja                                              | Leht avaneb, kuid platvormi andmeid ei näita |

## Enne alustamist

- Minge jaotisse **Central → Overview**.
- Mõistke, et need loendurid on platvormiülesed, mitte ühe koguduse omad. Ühe koguduse puhul kasutage koguduse ülevaadet (peatükk 04).

## Samm-sammult

### Samm 1 — Lugege loendureid

![Keskuse ülevaade koguduste, kinnituste, häälte ja palvete loenduritega](../assets/15-central-overview/01-central-overview.png)

| Loendur                  | Mida see loeb                               | Kus töö toimub |
| ------------------------ | ------------------------------------------- | -------------- |
| Churches                 | Kõik kogudused teie ulatuses                | Peatükk 16     |
| Awaiting Church approval | Loodud, kuid kinnitamata kogudused          | Peatükk 16     |
| Voice review Pending     | Ülevaatajat ootavad häälesitised            | Peatükk 19     |
| Prayers to review        | Teksti- või heliülevaatamist ootavad palved | Peatükk 18     |

### Samm 2 — Kasutage otseteid

Jaotis **Navigate to** viitab neljale kohale, mida keskuse töötajad kõige rohkem kasutavad:

| Otsetee        | Avab                                       |
| -------------- | ------------------------------------------ |
| My Church      | Kogudusepõhine töölaud (peatükk 04)        |
| All Prayers    | Kogudusteülene palvete loend (peatükk 18)  |
| Voice Profiles | Häälte ülevaatamise järjekord (peatükk 19) |
| Staff Accounts | Töötajate loend (peatükk 12)               |

### Samm 3 — Otsustage tänane järjekord

Praktiline tööjärjekord:

1. **Awaiting Church approval** kõigepealt — ootel kogudus on avalikkusele nähtamatu (peatükk 16).
2. **Voice review Pending** järgmisena — palve ei saa heli enne, kui hääl on READY (peatükk 19).
3. **Prayers to review** viimasena — nende hilinemine lükkab edasi ainult avaldamist (peatükk 18).

## Väljade selgitus

| Element                  | Mida see tähendab                                                       |
| ------------------------ | ----------------------------------------------------------------------- |
| Churches                 | Koguduste koguarv teie ulatuses                                         |
| Awaiting Church approval | Kogudused olekus Pending                                                |
| Voice review Pending     | Esitatud hääleprofiilid, mida ei ole veel kinnitatud ega tagasi lükatud |
| Prayers to review        | Palved, mille teksti- või helisamm on veel tegemata                     |
| View all                 | Avab loenduri taga oleva täisloendi                                     |
| Navigate to              | Otselinkide plokk, mitte loendurid                                      |

## Mis muutub veebilehel

Sellelt lehelt ei avaldata midagi. See on juhtimisvaade: iga loendur viib lehele, mis _avaldab_.

| Loendur                            | Avalik mõju, kui te sellega tegutsate                               |
| ---------------------------------- | ------------------------------------------------------------------- |
| Awaiting Church approval → approve | Kogudus muutub aadressil `/churches` nähtavaks ja saab avaliku lehe |
| Voice review Pending → approve     | Uusi palveid saab selles hääles genereerida                         |
| Prayers to review → publish        | Palve ilmub avalikesse palvete loenditesse                          |
| Churches                           | Otsest mõju ei ole; see loeb seda, mis juba olemas on               |

## Tavalised probleemid

| Sümptom                                     | Põhjus                                           | Lahendus                                                          |
| ------------------------------------------- | ------------------------------------------------ | ----------------------------------------------------------------- |
| Loendurid näitavad `—`                      | Ulatus puudub või andmed laadivad veel           | Laadige uuesti; kui nii jääb, ei ole teie rollil platvormiulatust |
| Loendur ja loend ei klapi                   | Loend on filtreeritud või lehekülgedeks jaotatud | Tühjendage loendilehe filtrid                                     |
| "Select a church assigned to your account." | Teie rollis on see vaade kogudusepõhine          | Avage koguduse töölaua asemel **Central → Overview**              |

Järgmine: [16. Keskuse kogudused](16-central-churches.md)
