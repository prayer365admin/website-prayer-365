# 16. Keskuse kogudused

> Osa raamatust: Admini käsiraamat v1.0

## Mille jaoks see leht on

Siin luuakse kogudusi ja juhitakse nende elutsüklit. Kogudus luuakse olekus **Pending** ja jääb avalikkusele nähtamatuks, kuni see kinnitatakse. Hiljem saab selle peatada või arhiveerida.

## Kes seda kasutada saab

| Roll                                              | Mida saab teha                                             |
| ------------------------------------------------- | ---------------------------------------------------------- |
| Superadministraator                               | Luua, kinnitada, peatada ja arhiveerida mis tahes kogudust |
| Riigi / piiskopkonna / praostkonna administraator | Hallata kogudusi oma ulatuses                              |
| Koguduse töötaja                                  | Näha koguduste loendist ainult oma kogudust (peatükk 03)   |

## Enne alustamist

- Organisatsioonipuus peavad juba olema riik, piiskopkond ja praostkond (peatükk 20).
- Varuge koguduse nimi, linn ja ajavöönd.
- **Hoiatus:** **Archive** ja **purge** on pöördumatud. Arhiveerimine võtab koguduselt avaliku juurdepääsu; purge kustutab kirjed. Mõlemad on liideses tähistatud; lugege kinnitus enne vajutamist läbi.

## Samm-sammult

### Samm 1 — Avage koguduste haldamise loend

Minge jaotisse **Central → Churches**.

![Koguduste haldamise loend loomisnupu ning koguduse, riigi, organisatsiooni ja oleku veergudega](../assets/16-central-churches/01-church-list.png)

1. Alapealkiri ütleb reegli: _"A new church stays invisible to the public app until it is approved."_
2. Veerud: **Church, Country, Organization, Status, Actions**.
3. **All Location** filtreerib riigi järgi.
4. Jalus loeb ridu: _"Showing 1 - 5 of 5 churches"_.

### Samm 2 — Looge kogudus

Vajutage **New Church**.

![Koguduse seadistamise vorm nime, paigutuse, ajavööndi, konfessiooni ja asukohaga](../assets/16-central-churches/02-create-church.png)

1. Sisestage **Church name**. Sellest saab avalik nimi, seega kirjutage see nii, nagu kogudus ise seda kirjutab.
2. Määrake **Placement**: **Country**, **Diocese**, **Deanery**.
3. Kontrollige **Timezone**. Vorm võtab brauseri vaikeväärtuse — muutke see koguduse enda vööndiks (näiteks `Europe/Tallinn`). Jumalateenistuste ja sündmuste ajad kuvatakse selles vööndis.
4. Täitke **Denomination** ja **Worship style**.
5. Kirjutage **Profile basics** (kuni 2000 tähemärki).
6. Määrake **Church location** kaardil.
7. Vajutage **Save setup**. Kogudus luuakse olekus **Pending**.

### Samm 3 — Kinnitage kogudus

1. Avage kogudus loendist.
2. Kontrollige, et andmed on õiged.
3. Viige olek üle olekusse **Approved**. Alles siis ilmub kogudus avalikult.

### Samm 4 — Töötage koguduse sees

![Koguduse detailvaade olekumärgise, elutsükli nuppude ja seadistusvormiga](../assets/16-central-churches/03-church-detail.png)

| Juhtelement               | Mida see teeb                                                        |
| ------------------------- | -------------------------------------------------------------------- |
| Open full church profile  | Viib koguduse profiili redaktorisse (peatükk 05)                     |
| Manage assigned pastors   | Viib pastorite kirjete juurde (peatükk 17)                           |
| Status badge (`Approved`) | Praegune elutsükli olek                                              |
| **Suspend**               | Võtab koguduse avalikust vaatest välja andmeid kustutamata           |
| **Archive**               | Eemaldab koguduse avalikust juurdepääsust ja hoiab kõik kirjed alles |
| **Save setup**            | Salvestab seadistuse väljad                                          |

Lugege nuppude all olevat märkust: _"Archiving removes the church from public access while preserving all records."_

### Samm 5 — Tundke elutsükli olekuid

| Olek      | Avalikult nähtav | Tavaline põhjus                 |
| --------- | ---------------- | ------------------------------- |
| Pending   | Ei               | Äsja loodud, ootab kinnitamist  |
| Approved  | Jah              | Tavaline, töötav kogudus        |
| Suspended | Ei               | Ajutine peatamine, andmed alles |
| Archived  | Ei               | Suletud kogudus, kirjed alles   |

## Väljade selgitus

| Väli                        | Mida see tähendab                     | Kohustuslik |
| --------------------------- | ------------------------------------- | ----------- |
| Church name                 | Koguduse avalik nimi                  | Jah         |
| Country / Diocese / Deanery | Paigutus organisatsioonipuus          | Jah         |
| Timezone                    | Koguduse enda ajavöönd                | Jah         |
| Denomination                | Näiteks luterlik (EELK)               | Ei          |
| Worship style               | Näiteks kaasaegne oikumeeniline       | Ei          |
| Profile basics              | Avalik kirjeldus, kuni 2000 tähemärki | Ei          |
| Church location             | Kaardimärk ja aadress                 | Ei          |

## Mis muutub veebilehel

| Tegevus                       | Avalik tulemus                                                 |
| ----------------------------- | -------------------------------------------------------------- |
| Kogudus loodud (Pending)      | Ei midagi. Ei kaarti, ei lehte                                 |
| Kogudus kinnitatud            | Kaart aadressil `/churches`, leht aadressil `/churches/<slug>` |
| Seadistuse väljad salvestatud | Nimi, linn, konfessioon ja kirjeldus uuenevad avalikul lehel   |
| Kogudus peatatud              | Kaart ja leht kaovad avalikust saidist                         |
| Kogudus arhiveeritud          | Kaart ja leht kaovad; kirjed jäävad töölauale                  |

See on platvormi kõige tähtsam reegel: koguduse puhul on **kinnitamine avaldamine**.

## Tavalised probleemid

| Sümptom                                        | Põhjus                                         | Lahendus                                                                      |
| ---------------------------------------------- | ---------------------------------------------- | ----------------------------------------------------------------------------- |
| Kogudus ei ole pärast loomist avalikult nähtav | See on veel olekus Pending                     | Kinnitage see                                                                 |
| Jumalateenistustel on vale ajavöönd            | Vorm jättis brauseri vaikeväärtuse             | Muutke ajavööndit ja salvestage, seejärel kontrollige teenistuste ajad uuesti |
| Praostkonda ei saa valida                      | Organisatsioonipuus puudub see sõlm            | Looge see esmalt peatükis 20                                                  |
| "Save setup" ei tee midagi                     | Mõni kohustuslik väli on tühi (nimi, paigutus) | Täitke nimi ja kõik kolm paigutuse valikut                                    |

Järgmine: [17. Pastorid](17-central-pastors.md)
