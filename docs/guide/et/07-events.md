# 07. Sündmused

> Osa raamatust: Admini käsiraamat v1.0

## Mille jaoks see leht on

Sündmused on kuupäevaga koguduse tegevused: jumalateenistused, kontserdid, piibliuurimise rühmad, vabatahtlike kohtumised. See peatükk näitab, kuidas sündmust luua, kuidas registreerimise link ja nupu tekst töötavad ning kus sündmus nähtav on.

## Kes seda kasutada saab

| Roll                  | Mida saab teha                               |
| --------------------- | -------------------------------------------- |
| Church admin          | Koguduse sündmusi luua, muuta ja kustutada   |
| Pastor                | Lugeda                                       |
| Central / super admin | Lugeda kõigi koguduste sündmusi oma ulatuses |

## Enne alustamist

- Avage kogudus ja seejärel **Church → Events**.
- Otsustage kuupäev, kellaaeg ja koht. Ajad kuvatakse koguduse ajavööndis, mis on näha vormi ülaosas.
- Kui inimesed peavad registreeruma mujal, valmistage ette registreerimise URL ja nupu tekst.

## Samm-sammult

### Samm 1 — Sündmuste loendi avamine

![Sündmuste loend loomise nupu, kategooria filtriga ja sündmuste tabeliga](../assets/07-events/01-events-list.png)

1. Alapealkiri selgitab eesmärki: _"Manage services and church activities shown in the mobile app."_
2. **Filter category** kitsendab loendit sündmuse tüübi järgi.
3. **Registration link** näitab, millistel sündmustel on väline registreerimine.
4. Tabeli veerud on **Category, Title, Starts, Timezone, Location, Language, Registration, Button Label, Actions**.

### Samm 2 — Sündmuse loomine

Vajutage **Create event**.

![Sündmuse redaktori sahtel kategooria, pealkirja, kirjelduse, kuupäeva, asukoha ja registreerimise väljadega](../assets/07-events/02-event-editor.png)

1. Valige **Category** (näiteks Service, Community, Special, Volunteer Care).
2. Sisestage **Title**.
3. Kirjutage **Description**. Loendur näitab piirangut (`0 / 8000`).
4. Määrake **Date and time**. Vorm näitab koguduse ajavööndit, näiteks `Europe/Tallinn`.
5. Täitke **Location**.
6. Kleepige **Registration link**, kui inimesed peavad registreeruma väljaspool platvormi.
7. Täitke **Action button label (CTA)** — nupu tekst avalikul koguduse profiilil. Näited: `RSVP Fellowship`, `Submit Memorial Name`, `Volunteer Care`. Tühi väli tähendab `Join Service`.
8. Valige **Language** või jätke **No specific language**.
9. Vajutage **Create event**.

### Samm 3 — Tulemuse kontrollimine loendis

1. Uus rida näitab kategooria silti, pealkirja, alguskuupäeva suhtelise vihjega (`In 5 days`, `Past`), ajavööndit, asukohta ja keelt.
2. Vajutage **Open link**, et kontrollida registreerimise URL-i toimimist.
3. Kasutage **Actions**, et sündmust muuta või kustutada.

## Väljade selgitus

| Väli                      | Tähendus                                          | Kohustuslik |
| ------------------------- | ------------------------------------------------- | ----------- |
| Category                  | Rühmitab sündmuse loendites ja filtrites          | Jah         |
| Title                     | Sündmuse nimi                                     | Jah         |
| Description               | Pikk tekst, kuni 8000 tähemärki                   | Ei          |
| Date and time             | Sündmuse algus koguduse ajavööndis                | Jah         |
| Location                  | Kus see toimub                                    | Ei          |
| Registration link         | Väline registreerimise URL                        | Ei          |
| Action button label (CTA) | Registreerimise lingi juures kasutatav nupu tekst | Ei          |
| Language                  | Sündmuse sisu keel                                | Ei          |
| Timezone                  | Ainult lugemiseks, koguduse profiilist            | —           |

## Mis muutub veebilehel

See on ainus peatükk, kus avalik käitumine vajab täpset sõnastust:

| Tegevus                                 | Kus see praegu nähtav on                                                                                                                               |
| --------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Sündmus loodud                          | Selle koguduse sündmuste loend mobiilirakenduses                                                                                                       |
| Registreerimise link + nupu tekst       | Tegevusnupp mobiilirakenduse sündmuse kaardil                                                                                                          |
| Avalik koguduse leht `/churches/<slug>` | **Selles versioonis ei kuvata** — demobaasil kontrollitud: leht näitab ainult jumalateenistusi, palveid, galeriid, asukohta, hingehoidu ja majandamist |

Vormi CTA abitekst räägib endiselt "public church profile", sest see on välja päritolu. Praeguses versioonis käsitlege sündmusi rakenduse sisuna ja soovitage kogudusel rakendust vaadata.

## Tavalised probleemid

| Sümptom                   | Põhjus                                                 | Lahendus                                                 |
| ------------------------- | ------------------------------------------------------ | -------------------------------------------------------- |
| Sündmus puudub rakenduses | Alguskuupäev on minevikus või keelefilter peidab selle | Kontrollige kuupäeva ja keelt                            |
| CTA nupp ei kuvata        | Registreerimise link on tühi                           | Kleepige URL ja määrake sildi tekst                      |
| Vale kellaaeg             | Aeg sisestati vales ajavööndis                         | Sisestage aeg vormil näidatud koguduse ajavööndis        |
| Sündmust ei saa kustutada | Teie roll on sündmuste osas ainult lugemiseks          | Küsige koguduse administraatorilt, kellel on sisuõigused |

Järgmine: [08. Teadaanded](08-announcements.md)
