# 05. Koguduse profiil

> Osa raamatust: Admini käsiraamat v1.0

## Mille jaoks see leht on

Koguduse profiil on koguduse avalik identiteet. Kõik, mida külastaja koguduse kohta loeb — kirjeldus, aadress, telefon, jumalateenistuste ajad, hingehoidlik personal ja fotogalerii —, on muudetav siin ja ilmub veebilehe koguduse lehele.

## Kes seda kasutada saab

| Roll                                      | Kas saab muuta                   |
| ----------------------------------------- | -------------------------------- |
| Koguduse administraator                   | Jah, oma koguduste puhul         |
| Pastor                                    | Ainult lugemine                  |
| Piirkonna / keskuse / superadministraator | Jah, kõiki kogudusi oma ulatuses |

## Enne alustamist

- Avage kogudus (peatükk 03) ja vajutage **Edit profile**, või minge **Churches → My Churches → Open → Edit profile**.
- Ühte välja ei saa siin muuta: **Placement** (riik, piiskopkond, praostkond). See määratakse koguduse loomisel ja seda muudetakse jaotises **Central → Hierarchy** (peatükk 20).
- Pildid: JPG, PNG või WEBP.

## Samm-sammult

### Samm 1 — Muutke üldandmeid

Avage vaheleht **Details**.

![Koguduse profiili vaheleht Details koguduse nime, profiili põhiandmete, keelte ja Save-iga](../assets/05-church-profile/01-details.png)

1. Kontrollige **Church Name**. Seda kasutatakse kõikjal: töölaua nimekirjades, veebilehe kaardil, palve lehtedel.
2. Täitke **Profile basics** — lühike sissejuhatus, mida näidatakse avalikul lehel. Loendur näitab piirangut (nt `544 / 2000`).
3. Valige **Languages**, mida kogudus teenib: `EN`, `ET`, `FI`, `SV`. Lisage keel rippmenüüst, eemaldage `×`-ga.
4. Laadige üles **Cover Image** ja **Hero Image**.
5. Vajutage **Save**.

### Samm 2 — Muutke asukohta ja kontaktandmeid

Avage vaheleht **Location & Contact**.

![Asukoha ja kontaktandmete vaheleht aadressiploki ja sotsiaalmeedia linkidega](../assets/05-church-profile/02-location.png)

1. Sisestage **Address** ja **City** täpselt nii, nagu need peaksid avalikult ilmuma.
2. Lisage **Email address**, **Phone number** ja **Website**.
3. Lisage sotsiaalmeedia lingid: **Facebook**, **YouTube** või **Add social link** muu võrgustiku jaoks.
4. Kaardikinnitus võtab vastu koordinaate (demokogudus näitab `59.434300, 24.745300`). Vajutage **Clear**, et see eemaldada.
5. Vajutage **Save**.

### Samm 3 — Haldake hingehoidlikku personali

Avage vaheleht **Pastors**.

![Pastorite vaheleht kolme pastori, rolli ja sissejuhatusega](../assets/05-church-profile/03-pastors.png)

1. Iga rida on üks pastor: nimi, roll ja üherealine sissejuhatus.
2. Vajutage real **Edit**, et muuta rolli või sissejuhatust.
3. Pärast muudatusi vajutage **Save**.

### Samm 4 — Haldake nädalast jumalateenistuste ajakava

Avage vaheleht **Service Times**.

![Jumalateenistuste aegade vaheleht nädalapäeva, kellaaja ja teenistuse nime ridadega](../assets/05-church-profile/04-service-times.png)

1. Lugege veerge: **Day**, **Time**, **Service**, **Action**.
2. Vajutage **Add service time**, et lisada rida; vajutage **Edit**, et rida muuta; vajutage **Delete**, et rida eemaldada.
3. Vajutage **Save**. Ajakava ilmub ülevaatesse ja avalikule lehele.

### Samm 5 — Haldake galeriid

Avage vaheleht **Gallery**.

![Galerii vaheleht pildikohtade, pealdiseväljade ja üleslaadimisalaga](../assets/05-church-profile/05-gallery.png)

1. Klõpsake üleslaadimisalale või lohistage pildid sinna. Toetatud: JPG, PNG, WEBP.
2. Andke igale pildile **Caption** — pealdis loetakse ette pildi kirjeldusena ega kuvata enam pildi peal.
3. Vajutage **Save**.

## Väljade selgitus

| Väli                                        | Mida see tähendab                                           | Kohustuslik     |
| ------------------------------------------- | ----------------------------------------------------------- | --------------- |
| Church Name                                 | Koguduse avalik nimi                                        | Jah             |
| Placement                                   | Riik / piiskopkond / praostkond; pärast loomist fikseeritud | Ainult lugemine |
| Timezone                                    | Koguduse enda kell jumalateenistuste ja sündmuste jaoks     | Jah             |
| Denomination                                | nt Lutheran (EELK); näidatakse avalikul lehel sildina       | Ei              |
| Worship style                               | nt Contemporary Ecumenical                                  | Ei              |
| Profile basics                              | Avalik kirjeldus, kuni 2000 tähemärki                       | Ei              |
| Languages                                   | Keeled, mida kogudus teenib                                 | Ei              |
| Cover Image / Hero Image                    | Kaartide ja lehe päise pildid                               | Ei              |
| Address, City                               | Avalik aadressiplokk                                        | Ei              |
| Email, Phone, Website                       | Avalik kontaktplokk                                         | Ei              |
| Social links                                | Facebook, YouTube ja muud võrgustikud                       | Ei              |
| Pastori read                                | Avalikud töötajate kaardid                                  | Ei              |
| Jumalateenistuste read (Day, Time, Service) | Avalik jumalateenistuste ajakava                            | Ei              |
| Galerii pildid + pealdised                  | Avalik fotogalerii                                          | Ei              |

## Mis muutub veebilehel

Kõik selles peatükis kirjeldatu avaldatakse koguduse lehel `/churches/<slug>` pärast **Save** ja lehe värskendamist.

| Profiili väli                       | Avalik plokk                               |
| ----------------------------------- | ------------------------------------------ |
| Church Name                         | Lehe pealkiri ja koguduse kaardi pealkiri  |
| Profile basics                      | Sissejuhatus pealkirja all                 |
| Denomination, Worship style         | Sildid koguduse nime kõrval                |
| Address + map pin                   | Jaotis **Location**                        |
| Email, Phone, Website, social links | **Pastoral Care Office** ja jaluse lingid  |
| Pastors                             | **Pastoral Care Office** töötajate kaardid |
| Service Times                       | **Worship Services**                       |
| Gallery                             | **Church Gallery**                         |
| Cover / Hero image                  | Hero-pilt lehe ülaosas                     |

Profiilil ei ole avaldamisnuppu: salvestamine ongi avaldamine. Muudatus peaks olema nähtav pärast värskendamist.

## Tavalised probleemid

| Sümptom                                          | Põhjus                                       | Lahendus                                                         |
| ------------------------------------------------ | -------------------------------------------- | ---------------------------------------------------------------- |
| Piiskopkonda ei saa muuta                        | Placement on loomisel fikseeritud            | Liigutage kogudust jaotises **Central → Hierarchy** (peatükk 20) |
| Üleslaadimine ebaõnnestub                        | Fail on liiga suur või vale tüüp             | Kasutage JPG, PNG või WEBP alla dialoogis näidatud piiri         |
| Galerii pilt salvestub, kuid pealkirja ei ole    | Caption-väli jäi tühjaks                     | Sisestage pealkiri enne **Save** vajutamist                      |
| Avalik leht näitab endiselt vana teksti          | Brauseri vahemälu                            | Värskendage lehte; seejärel tehke sundvärskendus                 |
| Veateated stiilis "Full prayer text is required" | Mõne teise vahelehe kohustuslik väli on tühi | Täitke väli ja salvestage uuesti                                 |

Järgmine: [06. Palved ja heli](06-prayers.md)
