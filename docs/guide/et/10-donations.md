# 10. Annetused

> Osa raamatust: Admini käsiraamat v1.0

## Mille jaoks see leht on

Annetuste leht näitab raha, mille makseteenuse pakkuja on ühe koguduse jaoks kinnitanud: tehingud, korduvannetused ja kuu kokkuvõte. See on aruandlusvaade — raha siin ei muudeta.

## Kes seda kasutada saab

| Roll                                              | Mida saab teha                                                                                     |
| ------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| Koguduse administraator, kellel on finantsõigused | Lugeda koguduse annetusi                                                                           |
| Piirkonna / keskuse / superadministraator         | Lugeda oma ulatuse koguduste annetusi ja kõigi koguduste aruannet jaotises **CENTRAL → Donations** |
| Kõik teised                                       | Juurdepääs puudub                                                                                  |

## Enne alustamist

- Avage kogudus ja seejärel **Church → Donations**. Kõigi koguduste aruanne on **CENTRAL → Donations** — samad tabelid, kuid koguduse veeru ja tüübifiltriga.
- Enne numbrite lugemist teadke seda reeglit: **arvestatakse ainult pakkuja kinnitatud summasid**. Demobaasis ei ole seemendatud annetustel kinnitatud pakkuja olekut, seega on kogusummad `0.00`, kuigi read on andmebaasis olemas. See on õige käitumine, mitte viga.
- Filtrid asuvad aadressiribal. Lingi kopeerimine annab edasi sama vahekaardi, kuu, valuuta, oleku ja kuupäevavahemiku.

## Samm-sammult

### Samm 1 — Lugege päise näitajaid

![Annetuste leht valuutafiltri ning kinnitatud summa ja arvu kaartidega](../assets/10-donations/01-donations-empty.png)

1. **Filter by currency** — erinevates valuutades summasid ei liideta kunagi kokku.
2. **Confirmed amount** on valitud valuutas kinnitatud maksete summa.
3. **Donation count** on kinnitatud maksete arv.

### Samm 2 — Lugege tehingute vahekaarti

1. Vahekaart **Transactions** loetleb **Date, Reference, Amount, Donor, Payment Status** ja toimingunupu.
2. **Amount** näitab raha esimesel real ja valuutat väljakirjutatult selle all.
3. **Donor** näitab registreeritud annetaja nime ja e-posti; ilma kontota tehtud annetus näitab **Guest**.
4. **Payment Status** on pakkuja olek: Paid, Failed, Refunded või Pending.
5. Kasutage valuutafiltri kõrval **status filtrit**, et loendit kitsendada. Kaks tabeli kohal olevat näitajat loevad alati kinnitatud raha, seega ei muutu need koos filtriga.
6. Rida ilmub ainult siis, kui pakkuja selle kinnitab.
7. Jalus selgitab, kus asuvad tagasimaksed: _"refunds and subscription editing are managed in Stripe."_

### Samm 2b — Avage üks annetus

Klõpsake rea lõpus olevat silmanuppu.

1. Dialoog näitab summat, viidet, kes annetas, makse kuupäeva ja kellaaega (UTC) ning olekut.
2. **Copy invoice URL** kopeerib pakkuja kviitungi lingi; see on välja lülitatud, kui maksel pole veel kviitungit.
3. Sulgege X-iga ja miski ei muutu.

### Samm 3 — Lugege korduvannetusi

Avage vahekaart **Recurring**.

![Korduvannetuste vahekaart viite, summa, sageduse ja pakkuja olekuga](../assets/10-donations/02-recurring.png)

1. Veerud: **Reference, Amount, Frequency, Provider state** ja sama silmanupp.
2. `Active` tähendab, et tellimus töötab pakkuja juures.
3. Siin ei saa midagi muuta; muudatused tehakse pakkuja töölaual.
4. Kõigi koguduste aruandel eraldab filter **Type** koguduse annetused palveannetustest (annetused platvormile endale).

### Samm 4 — Lugege kuu kokkuvõtet

Avage vahekaart **Monthly summary**.

![Kuu kokkuvõtte vahekaart kuu, valuuta, bruto, tagastatud ja neto veergudega](../assets/10-donations/03-monthly-summary.png)

1. Veerud: **Month, Currency, Gross paid, Refunded, Net total**.
2. Üks rida kuu ja valuuta kohta.
3. Kasutage seda aruandluseks, mitte võrdlemiseks: pakkuja väljavõte on tõe allikas.

## Väljade selgitus

| Väli                              | Mida see tähendab                                |
| --------------------------------- | ------------------------------------------------ |
| Currency filter                   | Piirab kõik näitajad ühe valuutaga               |
| Status filter                     | Piirab loendi Paid, Failed või Refunded ridadele |
| Confirmed amount                  | Kinnitatud maksete summa                         |
| Donation count                    | Kinnitatud maksete arv                           |
| Payment state                     | Makse olek pakkuja juures                        |
| Donor                             | Registreeritud annetaja nimi ja e-post või Guest |
| Invoice URL                       | Pakkuja kviitungi link ühe makse kohta           |
| Frequency                         | Ühekordne või korduv intervall                   |
| Gross paid / Refunded / Net total | Kuu summad pakkujalt                             |

## Mis muutub veebilehel

Annetused tehakse **veebilehel**, neid ei avalda see leht. Suund on ühesuunaline:

| Kuhu                 | Mis juhtub                                    |
| -------------------- | --------------------------------------------- |
| `/donate` (avalik)   | Külastaja valib summa ja maksab pakkuja kaudu |
| Makseteenuse pakkuja | Kinnitab makse ja teavitab platvormi          |
| See leht             | Näitab kinnitatud tulemust                    |

Miski, mis siin sisestatakse või klõpsatakse, ei jõua külastajani. Avalikku annetajate loendit ega avalikku summat ei ole.

## Tavalised probleemid

| Sümptom                                           | Põhjus                                 | Parandus                                                                      |
| ------------------------------------------------- | -------------------------------------- | ----------------------------------------------------------------------------- |
| Kogusummad `0.00`, kuigi annetused on andmebaasis | Maksed ei ole pakkuja poolt kinnitatud | Testige päris testrežiimi maksega (peatükk 27 viitab platvormi dokumentidele) |
| Korduvannetuste vahekaart on tühi                 | Sellel kogudusel pole tellimust        | Oodatav kogudusel, kus on ainult ühekordsed annetused                         |
| Tagasimakse pole nähtav                           | Tagasimakseid haldab pakkuja           | Tehke tagasimakse Stripe'is ja oodake sünkroonimist                           |
| Valuuta vahetamine näitab teisi numbreid          | Valuutad hoitakse disaini järgi eraldi | Võrrelge valuuta kaupa, mitte valuutade vahel                                 |

Järgmine: [11. My Voice](11-my-voice.md)
