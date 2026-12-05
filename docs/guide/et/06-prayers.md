# 06. Palved, My Prayers ja heli

> Osa raamatust: Admini käsiraamat v1.0

## Mille jaoks see leht on

Palve on toote põhisisu: pealkiri, tekst ja helisalvestis pastori enda hääles. See peatükk viib ühe palve uuesti avaldatud olekuni, sealhulgas ülevaatamise ja heli kinnitamise sammud, mis peavad toimuma enne, kui palvet saab kuulata. Samuti käsitleb see **My Prayers** vaadet, kus pastor haldab ainult oma palveid, ja kustutamise toimingut.

## Kes seda kasutada saab

| Roll                  | Mida saab teha                                                                      |
| --------------------- | ----------------------------------------------------------------------------------- |
| Church admin          | Palveid luua, muuta ja kustutada, heli tellida, kinnitada, avaldada                 |
| Pastor                | Ainult My Prayers: oma palveid luua, muuta ja kustutada, heli luua; ei saa avaldada |
| Central / super admin | Samad tegevused oma ulatuses, lisaks kõiki kogudusi hõlmav loend (peatükk 18)       |

## Enne alustamist

- Kogudusel peab olema pastor, kellel on **READY** hääleprofiil. Ilma selleta ei saa heli loomise sammu teha (peatükk 19).
- Avage kogudus ja seejärel koguduse menüüs **Prayers**. Pastor alustab hoopis **My Prayers** lehelt (samm 1).
- Hoidke palve lõplik tekst käepärast. Tekst vaadatakse üle enne heli loomist.

## Samm-sammult

### Samm 1 — Pastorid: avage My Prayers

Pastor ei ava koguduste loendit. Külgmenüü kirje **My Prayers** näitab ainult selle pastori kirjutatud palveid koguduses, millega ta on seotud.

1. Vajutage külgmenüüs **My Prayers**.
2. Tabelil on samad veerud nagu koguduse palvete loendil: **No., Title, Publication information, Action**.
3. Uue palve kirjutamiseks vajutage **New Prayer**. Kogudus määratakse teie konto järgi; eraldi koguduse valikut ei ole.
4. Kui kontol ei ole koguduse määratlust, on leht tühi. Paluge adminil pastor kõigepealt kogudusega siduda (peatükk 12).
5. Pastor ei näe siin teiste pastorite palveid ega saa avaldada. Admin vaatab palve üle ja avaldab selle koguduse loendist.

### Samm 2 — Palvete loendi avamine

![Palvete loend nupuga New Prayer ja kahe vahekaardiga](../assets/06-prayers/01-prayer-list.png)

1. **Current / Upcoming** sisaldab palveid, mis on täna avaldatud või hilisemaks ajastatud.
2. **Published archive** sisaldab palveid, mille avaldamise kuupäev on möödunud.
3. Uue palve alustamiseks vajutage **New Prayer**.

### Samm 3 — Palve loomine

![Uue palve leht pealkirja, teksti ja heli vahekaartidega](../assets/06-prayers/02-new-prayer.png)

1. Täitke **Title**.
2. Soovi korral laadige üles **Featured image**.
3. Kirjutage **Introduction** — üks või kaks rida, mis kuvatakse palve kohal.
4. Valige **Pastor**, kes palve ette loeb.
5. Valige **Content language**.
6. Kirjutage või kleepige **Full prayer text**. Redaktor säilitab vorminduse; väli on enne salvestamist kohustuslik.
7. Vajutage **Save text**.

### Samm 4 — Palve uuesti leidmine

![Avaldatud arhiivi vahekaart nelja avaldatud palvega](../assets/06-prayers/03-published-archive.png)

1. Avaldatud palved liiguvad pärast kuupäeva möödumist **Published archive** alla.
2. Iga rida näitab numbrit, pealkirja, avaldamise infot ja tegevust **Open**.
3. Muutmiseks vajutage **Open**.

### Samm 5 — Teksti ülevaatamine ja parandamine

![Palve teksti vahekaart pealkirja, pastori, keele ja palvetekstiga](../assets/06-prayers/04-prayer-text.png)

1. Lugege tekst veel kord läbi; kirjavea loeks häälemudel valjusti ette.
2. Muutke, mida vaja, ja vajutage seejärel **Save text**.

### Samm 6 — Heli loomine ja kinnitamine

Avage vahekaart **Audio & Publication**.

![Heli ja avaldamise vahekaart genereerimise, heli ülevaatamise ja avaldamise plokkidega](../assets/06-prayers/05-audio-publication.png)

1. **Audio generation → Review text** peab näitama **Approved**. Kui ei näita, vajutage **View reviewed text** ja kinnitage tekst kõigepealt.
2. **Pastor voice** peab näitama **Verified**.
3. Vajutage **Generate audio** ja oodake, kuni **Audio Review → Generated prayer audio** alla ilmub pleier.
4. Kuulake korra. Kinnitage heli.
5. Valige **Publication** all **Publication date** ja **Time**, kontrollige **Time zone** ning vajutage seejärel **Schedule publication** või **Publish now**.

### Samm 7 — Avaldatud oleku mõistmine

Kui palve on avalik, näitab vahekaart järgmist:

| Silt                                                                       | Tähendus                                                             |
| -------------------------------------------------------------------------- | -------------------------------------------------------------------- |
| State: Published                                                           | Palve on külastajatele nähtav                                        |
| Audio approved.                                                            | Kuulajale esitatakse just seda kinnitatud heli                       |
| Published 24 Oct 2026 08:10                                                | Millal see avalikuks läks, koguduse ajavööndis                       |
| This version is already published. Edit the text to publish a new version. | Avaldatud versioon on lukustatud; teksti muutmine loob uue versiooni |

### Samm 8 — Palve kustutamine

Palvete tabelis on nüüd **Open** kõrval ka **Delete**. See kuvatakse ainult siis, kui teie roll lubab palveid kustutada.

1. Vajutage real **Delete**.
2. Lugege kinnitust. Avaldatud palve puhul selgitab see, et palve eemaldatakse kõigepealt avalikult lehelt; mustandi puhul öeldakse, et toimingut ei saa tagasi võtta.
3. Kinnitamiseks vajutage uuesti **Delete**, säilitamiseks **Cancel**.

Kustutamine eemaldab palve, selle versioonid ja helilingi. Seda ei saa tagasi võtta. Koguduse admin saab kustutada kõiki koguduse palveid; pastor ainult palvet, mille ta ise kirjutas.

## Väljade selgitus

| Väli                              | Tähendus                                | Kohustuslik      |
| --------------------------------- | --------------------------------------- | ---------------- |
| Title                             | Palve avalik pealkiri                   | Jah              |
| Featured image                    | Kaardi pilt palvete loendites           | Ei               |
| Introduction                      | Lühike alapealkiri palve kohal          | Ei               |
| Pastor                            | Hääl, mis palve ette loeb               | Jah heli jaoks   |
| Content language                  | Teksti ja heli keel                     | Jah              |
| Full prayer text                  | Palve ise; toetab rikkalikku vormindust | Jah              |
| Review text / Approved            | Töötajate ülevaatamise värav enne heli  | Jah heli jaoks   |
| Pastor voice / Verified           | Hääleprofiili olek                      | Jah heli jaoks   |
| Publication date, Time, Time zone | Millal palve avalikuks läheb            | Jah avaldamiseks |
| Schedule publication              | Salvestab tulevase avaldamise hetke     | Ei               |
| Publish now                       | Avaldab kohe                            | Ei               |

## Mis muutub veebilehel

| Tegevus                           | Avalik tulemus                                                                                                          |
| --------------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| Palve avaldatud                   | Kuvatakse **Prayer Lists** loendis aadressil `/churches/<slug>`, lehel `/prayers` ja palve enda lehel `/prayers/<slug>` |
| Heli kinnitatud                   | Lehel `/prayers/<slug>` olev pleier mängib pastori hääles                                                               |
| Ajastatud palve                   | Kuvatakse siis, kui ajastatud hetk saabub, mitte varem                                                                  |
| Teksti muutmine pärast avaldamist | Loob uue versiooni; avalik leht esitab edasi avaldatud versiooni, kuni uus versioon avaldatakse                         |
| Avaldamata mustand                | Midagi avalikku                                                                                                         |
| Palve kustutatud                  | Leht ja heli lõpetatakse teenindamast; palve kaob avalikest loenditest                                                  |

Demobaasil kontrollitud: avalik palve leht näitab helipleierit ligipääsetava helifailiga ja koguduse leht loetleb samad neli palvet.

## Tavalised probleemid

| Sümptom                                              | Põhjus                                                | Lahendus                                                    |
| ---------------------------------------------------- | ----------------------------------------------------- | ----------------------------------------------------------- |
| **Generate audio** ei tee midagi                     | Hääleprofiil ei ole READY või tekst ei ole kinnitatud | Lõpetage hääle jaoks peatükk 19; kinnitage tekst kõigepealt |
| Helipleier jääb 0:00 peale                           | Heli ei ole veel kinnitatud või on veel loomisel      | Oodake, kuni pleier laadib, ja kinnitage seejärel heli      |
| "Full prayer text is required."                      | Teksti väli on tühi                                   | Kleepige tekst ja vajutage **Save text**                    |
| Palve puudub veebilehelt                             | Ei ole avaldatud (mustand või ajastatud)              | Avaldage see või kontrollige ajastatud kuupäeva             |
| Avaldatud palve muutmine ei muutnud avalikult midagi | Avaldatud versioon on lukustatud                      | Salvestage uus tekst ja avaldage seejärel uus versioon      |
| Real puudub **Delete** toiming                       | Teie roll ei saa palveid kustutada                    | Paluge koguduse adminil või palve kirjutanud pastoril       |
| My Prayers lehel puudub **New Prayer**               | Kontol ei ole koguduse määratlust                     | Siduge pastor kogudusega (peatükk 12)                       |

Järgmine: [07. Sündmused](07-events.md)
