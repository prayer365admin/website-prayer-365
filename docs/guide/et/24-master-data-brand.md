# 24. Põhiandmed — bränd ja värvid

> Osa raamatust: Admini käsiraamat v1.0

## Mille jaoks see leht on

Kaks registrit, mis loodi brändi identiteedi ja värvipalettide hoidmiseks: **Master Data → Brand** ja **Master Data → Colour**. Selles versioonis on mõlemad tühjad ning toote tegelikud värvid ja logo tulevad hoopis koostamisaegsest konfiguratsioonist. See peatükk ütleb täpselt, mida kumbki koht teeb, et keegi ei muudaks vale kohta.

## Kes seda kasutada saab

| Roll                | Näeb lehti | Saab muuta tegelikku teemat              |
| ------------------- | ---------- | ---------------------------------------- |
| Superadministraator | Jah        | Ainult koostamise konfiguratsiooni kaudu |
| Keskuse töötaja     | Jah        | Ei                                       |
| Koguduse töötaja    | Ei         | Ei                                       |

## Enne alustamist

- Minge **Master Data → Brand** või **Master Data → Colour**.
- Lugege seda enne ümberbrändimise kavandamist: tootmises olev teema tekib koostamise stiilisammus (vt _Mis muutub veebilehel_ allpool). Need kaks registrit ei kirjuta sinna veel.

## Samm-sammult

### Samm 1 — Avage brändiregister

![Brändiregister nupuga Create Brand ja tühja tabeliga](../assets/24-master-data-brand/01-brand.png)

1. Lehe päis on **Brand**.
2. Ülaosas on nupp **Create Brand**.
3. Tabel on tühi: demobaasis ei ole ühtegi brändi rida.

### Samm 2 — Avage värviregister

![Värviregister nupuga Create Color ja tühja tabeliga](../assets/24-master-data-brand/02-color.png)

1. Lehe päis on **Color**.
2. Ülaosas on nupp **Create Color**.
3. Tabel on samal põhjusel tühi.

### Samm 3 — Teadke, kust tegelik teema tõesti tuleb

Iga arenduskäivituse ja iga koostamise alguses loob projekt uuesti faili `src/styles/_variables.scss` järgmiste keskkonnaväärtuste põhjal:

| Muutuja                       | Mida see värvib         |
| ----------------------------- | ----------------------- |
| `NEXT_PUBLIC_PRIMARY_COLOR`   | Brändi põhivärv         |
| `NEXT_PUBLIC_SECONDARY_COLOR` | Teine põhivärv          |
| `NEXT_PUBLIC_ACCENT_COLOR_1`  | Esimene aktsentvärv     |
| `NEXT_PUBLIC_ACCENT_COLOR_2`  | Teine aktsentvärv       |
| `NEXT_PUBLIC_BLACK_COLOR`     | Tekst ja tumedad pinnad |
| `NEXT_PUBLIC_WHITE_COLOR`     | Heledad pinnad          |

Käsk on `bun run style-init` ja see käivitub automaatselt käskude `bun run dev` ja `bun run build` sees.

### Samm 4 — Kasutage lehti täna õigesti

| Mida soovite…                     | Tehke nii                                                                                             |
| --------------------------------- | ----------------------------------------------------------------------------------------------------- |
| Muuta toote värvi                 | Muutke keskkonnamuutujaid, seejärel koostage uuesti (`bun run build`) või taaskäivitage arendusserver |
| Hoida alles brändivariandi kirjet | Selles versioonis ei ole võimalik — registrid on tühjad ja ühendamata                                 |
| Muuta koguduse enda värve         | Ei ole toetatud; värvid kehtivad kogu platvormil                                                      |

## Väljade selgitus

| Element      | Mida see tähendab                            |
| ------------ | -------------------------------------------- |
| Create Brand | Avab brändivormi; registris ei ole veel ridu |
| Create Color | Avab värvivormi; registris ei ole veel ridu  |
| No data      | Register on selles keskkonnas tühi           |

## Mis muutub veebilehel

| Tegevus                                                     | Avalik tulemus                                                                   |
| ----------------------------------------------------------- | -------------------------------------------------------------------------------- |
| Siin loodud brändi- või värvirida                           | **Selles versioonis ei muutu veebilehel midagi** — avalik teema ei loe registrit |
| Keskkonna värvimuutujad muudetud, seejärel uuesti koostatud | Töölaua ja veebilehe iga leht võtab uue paleti                                   |
| Logo / faviconi muutmine                                    | Rakendub projekti failide ja uuesti koostamise kaudu, mitte nende lehtede kaudu  |

See on funktsiooni tegelik seis: vaated on olemas, ühendust avaliku teemaga ei ole. Käsitlege värvi koostamise konfiguratsiooni ülesandena ja öelge kliendile sama.

## Tavalised probleemid

| Sümptom                                     | Põhjus                                                     | Lahendus                                                                               |
| ------------------------------------------- | ---------------------------------------------------------- | -------------------------------------------------------------------------------------- |
| Värvimuudatus ei ilmuta                     | Muudeti ainult keskkonnaväärtust, ilma uuesti koostamiseta | Koostage uuesti või taaskäivitage arendusserver; SCSS-fail luuakse käivitamisel uuesti |
| Brändi leht jääb pärast rea loomist tühjaks | Selles versioonis ei salvestata                            | Kirjutage bränd platvormi väliselt üles ja esitage see arendusmeeskonnale              |
| Kaks arendajat näevad eri värve             | Erinevad kohalikud `.env` väärtused                        | Ühtlustage värvimuutujad mõlemas keskkonnas                                            |

Järgmine: [25. Vaated, mis veel puuduvad](25-screens-not-yet-available.md)
