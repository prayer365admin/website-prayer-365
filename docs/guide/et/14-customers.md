# 14. Kliendid

> Osa raamatust: Admini käsiraamat v1.0

## Mille jaoks see leht on

Kliendid on inimesed, kes registreerusid veebilehel või mobiilirakenduses. See leht näitab, kes nad on, kuidas nad sisse logivad ja kas nende konto on kinnitatud. See on lugemise ja kontrollimise vaade: kliendid ei ole töötajad.

## Kes seda kasutada saab

| Roll                | Mida saab teha             |
| ------------------- | -------------------------- |
| Superadministraator | Lugeda klientide nimekirja |
| Keskuse töötaja     | Lugeda oma ulatuses        |
| Koguduse töötaja    | Juurdepääs puudub          |

## Enne alustamist

- Logige sisse superadministraatorina.
- Hoidke kaks nimekirja lahus: **Users** (peatükk 12) on töötajad, **Customers** on avalikkus.

## Samm-sammult

### Samm 1 — Avage klientide nimekiri

Avage **User Management → Customers**.

![Klientide nimekiri olekufiltri ja nelja kliendi reaga](../assets/14-customers/01-customer-list.png)

1. Päis selgitab ulatust: _"View registered mobile and web app users, login activity, and account status."_
2. Kasutage filtreerimiseks **All Statuses**, näiteks ainult kinnitatud kontod.
3. Veerud: **Customer, Type, Login with, Status, Registered, Last Active**.
4. Jalus loendab ridu.

### Samm 2 — Lugege rida

| Veerg                    | Mida see ütleb                                                                |
| ------------------------ | ----------------------------------------------------------------------------- |
| Customer                 | Kuvatav nimi ja e-post                                                        |
| Type                     | `Customer` avalike kontode puhul                                              |
| Login with               | Sisselogimise meetod, `—` sotsiaalmeedia või paroolita registreerimise korral |
| Status                   | `Verified`, kui e-post on kinnitatud                                          |
| Registered / Last Active | Registreerimise ja viimase seansi kuupäevad                                   |

### Samm 3 — Kasutage nimekirja toe jaoks

1. Leidke inimene e-posti järgi.
2. Kontrollige **Status**: kinnitamata konto ei saa teatud teavitusi.
3. Kontrollige **Last Active**, et näha, kas inimene tegelikult kontot kasutab.

## Väljade selgitus

| Väli        | Mida see tähendab                          |
| ----------- | ------------------------------------------ |
| Customer    | Avaliku konto nimi ja e-post               |
| Type        | Konto tüüp; `Customer` avaliku konto puhul |
| Login with  | Kontole salvestatud sisselogimise pakkuja  |
| Status      | Verified või ootab e-posti kinnitust       |
| Registered  | Registreerimise kuupäev                    |
| Last Active | Viimane õnnestunud seanss                  |

## Mis muutub veebilehel

Kliendid luuakse veebilehel, mitte siin. See leht ainult loeb neid.

| Avalik leht     | Mida külastaja teeb                                        |
| --------------- | ---------------------------------------------------------- |
| `/register`     | Loob konto, mis ilmub sellesse nimekirja                   |
| `/verify-email` | Kinnitab aadressi, mis seab **Status** väärtuseks Verified |
| `/login`        | Liikme sisselogimine (peatükk 01)                          |
| `/customer`     | Liikme enda profiiliala                                    |

Kliendi muutmine või kustutamine ei kuulu selles väljaandes selle lehe juurde. Deaktiveerige või parandage konto platvormi administreerimise protsessi kaudu, mitte ridu muutes.

## Tavalised probleemid

| Sümptom                                             | Põhjus                                        | Lahendus                                                                            |
| --------------------------------------------------- | --------------------------------------------- | ----------------------------------------------------------------------------------- |
| Inimene ütleb "registreerusin, aga te ei leia mind" | Erinev e-post või registreerimine jäi pooleli | Otsige täpse aadressi järgi ja kontrollige seejärel `/register` lõpetamist          |
| Olek jääb kinnitamata                               | Kinnituskiri jäi avamata                      | Paluge inimesel kasutada kirjas olevat linki; saatke see uuesti toote toe voo kaudu |
| Kliendinimekirjas on töötaja                        | Kaks kontot sama aadressiga                   | Hoidke need lahus: töötajate kontod luuakse peatükis 12                             |

Järgmine: [15. Keskuse ülevaade](15-central-overview.md)
