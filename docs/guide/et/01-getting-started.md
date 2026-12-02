# 01. Alustamine

> Osa raamatust: Admini käsiraamat v1.0

## Mille jaoks see leht on

See peatükk viib teid seisundist "mul on konto" seisundini "vaatan oma koguduse töölauda". Siin on juttu töötajate sisselogimise lehest, sellest, mida teha vale parooli korral, ja kahest erinevast sisselogimise lehest, mis platvormil on (üks töötajatele, teine avalikkusele).

## Kes seda kasutada saab

| Roll                                                       | Saab siin sisse logida                             |
| ---------------------------------------------------------- | -------------------------------------------------- |
| Superadministraator (`administrator`)                      | Jah                                                |
| Keskuse töötaja (globaalne, riik, piiskopkond, praostkond) | Jah                                                |
| Koguduse administraator                                    | Jah                                                |
| Pastor                                                     | Jah                                                |
| Soovide lugeja (tavaline või privaatne)                    | Jah                                                |
| Veebilehe / rakenduse klient                               | Ei — kliendid kasutavad liikme sisselogimise lehte |

## Enne alustamist

- Teie konto peab juba olemas olema. Töötajate kontod loob superadministraator (peatükk 12). Ise registreeruda ei saa.
- Kasutage lauaarvuti brauserit. Töölaud on mõeldud 1440 pikslise laiusega ekraanile.
- Hoidke käepärast töötajate portaali aadress, mille annab teie administraator. Selles demos on see `http://localhost:3000/admin/login`.

## Samm-sammult

### Samm 1 — Avage töötajate portaal

Minge aadressile `/admin/login`. See on töötajate sissepääs, mitte avalik.

![Töötajate sisselogimise leht, kus on märgitud e-posti väli, parool ja sisselogimise nupp](../assets/01-getting-started/01-staff-login.png)

1. Sisestage **Official Church / Staff Email**.
2. Sisestage **Password**. Tähemärgid on peidetud; silmaikoon näitab neid.
3. Vajutage **Sign In to Church Workspace**.
4. Märkige **Remember this workstation** ainult arvutis, mida kasutate üksi.

### Samm 2 — Kui parool on vale

Leht jääb vormile ja näitab nupu all punast teadet.

![Vale parooli teade sisselogimise nupu all](../assets/01-getting-started/02-login-error.png)

Teade on: _"Please check your email and password, and try again."_

1. Sisestage parool uuesti aeglaselt või kleepige see oma paroolihaldurist.
2. Kontrollige, et sisestasite töötaja e-posti, mitte oma isikliku e-posti.

### Samm 3 — Kui unustasite parooli

Vajutage sisselogimiskaardil **Forgot password?**.

![Parooli ununemise vorm, kus on märgitud e-posti väli ja nupp Submit](../assets/01-getting-started/03-forgot-password.png)

1. Sisestage sama töötaja e-post.
2. Vajutage **Submit**. Sellele postkastile saadetakse lähtestuslink.
3. Avage link oma kirjast. See kehtib ainult lühikest aega.

### Samm 4 — Kui lähtestuslink on vana

Aegunud või juba kasutatud lingi avamisel kuvatakse vormi asemel see vaade.

![Kehtetu lähtestuslingi vaade, kus on märgitud nupp Request new link](../assets/01-getting-started/04-reset-password-invalid.png)

1. Vajutage **Request new link**.
2. Sisestage e-post uuesti ja kasutage ainult kõige uuemat kirja.

### Samm 5 — Ärge kasutage liikme sisselogimise lehte

Avalikul saidil on oma sisselogimise leht aadressil `/login`. See näeb teistsugune välja ja on mõeldud koguduse liikmetele, mitte töötajatele.

![Liikme sisselogimise leht liikme e-posti ja parooli väljadega](../assets/01-getting-started/05-member-login.png)

| Leht                 | Aadress        | Kes sisse logib                                                |
| -------------------- | -------------- | -------------------------------------------------------------- |
| Töötajate portaal    | `/admin/login` | Koguduse töötajad, keskuse töötajad, pastorid, soovide lugejad |
| Liikme sisselogimine | `/login`       | Veebilehe ja mobiilirakenduse kliendid                         |

### Samm 6 — Teie esimene vaade pärast sisselogimist

Pärast õiget sisselogimist jõuate töölauale.

![Töölaua avavaade koguduse kaardi ja loenduritega](../assets/01-getting-started/06-dashboard-landing.png)

Vaade näitab teie nime ülanurgas ja kogudust, mida teil on lubatud hallata. Loendurid (My Churches, Prayers, Pastors, Published announcements) kuuluvad valitud kogudusele. Kogu loendi avamiseks vajutage mis tahes loenduril **View all**.

### Samm 7 — Õppige navigatsiooni tundma

Vasakpoolne külgmenüü on kogu platvormi kaart. See ei muutu rollide vahel; muutub see, millised andmed iga lehe sees on.

![Külgmenüü peamiste menüügruppidega märgitud](../assets/01-getting-started/07-sidebar.png)

| Külgmenüü grupp | Mis seal on                                                 |
| --------------- | ----------------------------------------------------------- |
| Dashboard       | Teie avavaade                                               |
| My Voice        | Pastori enda häälesalvestus (peatükk 11)                    |
| Churches        | Minu koguduste loend (peatükk 03)                           |
| User Management | Töötajate kontod, rollid, klientide kontod (peatükid 12–14) |
| Central         | Kogu platvormi lehed keskuse töötajatele (peatükid 15–24)   |

## Väljade selgitus

| Väli                          | Mida see tähendab                                                    | Kohustuslik |
| ----------------------------- | -------------------------------------------------------------------- | ----------- |
| Official Church / Staff Email | Aadress, millega teie konto loodi                                    | Jah         |
| Password                      | Teie töötaja parool                                                  | Jah         |
| Remember this workstation     | Hoiab teid selles brauseris sisse logituna ka pärast selle sulgemist | Ei          |
| Forgot password?              | Saadab teie postkasti ühekordse lähtestuslingi                       | Ei          |

## Mis muutub veebilehel

Sisselogimine ei muuda külastajate jaoks midagi. Kaks asja tasub meeles pidada:

| Tegevus                                          | Nähtav avalikkusele                                                                          |
| ------------------------------------------------ | -------------------------------------------------------------------------------------------- |
| Töötajate sisselogimine aadressil `/admin/login` | Ei                                                                                           |
| Liikme sisselogimine aadressil `/login`          | Jah — see on leht, mida kogudus kasutab                                                      |
| Iga muudatus, mille teete pärast sisselogimist   | Jah, alles siis, kui vajutate selle lehe avaldamise või salvestamise nuppu (vt iga peatükki) |

## Tavalised probleemid

| Sümptom                                                                      | Põhjus                                                       | Lahendus                                                                                                 |
| ---------------------------------------------------------------------------- | ------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------- |
| "Please check your email and password, and try again."                       | Vale parool või konto ei ole töötaja konto                   | Sisestage parool uuesti; kui ikka ei õnnestu, paluge superadministraatoril konto peatükis 12 üle vaadata |
| Lähtestamise e-kiri ei saabu kunagi                                          | Sisestatud on vale e-post või kiri on rämpspostis            | Vajutage **Request new link** ja sisestage aadress täpselt nii, nagu administraator selle andis          |
| "Reset link is invalid"                                                      | Linki on juba kasutatud või see on aegunud                   | Küsige uus link ja kasutage kõige uuemat kirja                                                           |
| Sisse logitud, kuid töölaud ütleb "Select a church assigned to your account" | Teie kontol ei ole kogudust või kogudust ei ole veel valitud | Avage **Churches → My Churches** ja vajutage oma kogudusel **Open**                                      |
| Menüü avaneb, kuid tabel ütleb "No data"                                     | Teil ei ole sellele andmetele õigust                         | See on tavaline; peatükk 02 selgitab, mida iga roll näha saab                                            |

Järgmine: [02. Rollid ja see, mida näete](02-roles-and-what-you-can-see.md)
