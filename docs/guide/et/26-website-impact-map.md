# 26. Veebilehe mõju kaart

> Osa raamatust: Admini käsiraamat v1.0

## Mille jaoks see leht on

Üks tabel, mis vastab küsimusele, mida töötajad kõige sagedamini küsivad: _"Kui ma teen töölaual seda, mis muutub veebilehe külastajate jaoks?"_ Iga rida on üks administraatori tegevus, avalik leht, mida see puudutab, ja see, mida külastaja näeb.

## Kes seda kasutada saab

| Lugeja        | Kasutus                                                |
| ------------- | ------------------------------------------------------ |
| Kõik töötajad | Kontrollige tegevuse avalikku mõju enne selle tegemist |
| Tugi          | Selgitage, "miks ma oma muudatust veel ei näe"         |
| Klient        | Leppige kokku, mida "avaldatud" igal lehel tähendab    |

## Enne alustamist

Tundke seitset avalikku lehte, mida see kaart kasutab. Kõik ekraanipildid on tehtud samast demokeskkonnast.

| #   | Avalik leht            | Aadress                    |
| --- | ---------------------- | -------------------------- |
| 1   | Avaleht                | `/`                        |
| 2   | Koguduste kataloog     | `/churches`                |
| 3   | Koguduse profiil       | `/churches/<slug>`         |
| 4   | Koguduse palvenimekiri | `/churches/<slug>/prayers` |
| 5   | Kõik palved            | `/prayers`                 |
| 6   | Palve üksikasjad       | `/prayers/<slug>`          |
| 7   | Anneta                 | `/donate`                  |

## Kaart

| #   | Admini tegevus (peatükk)                                      | Avalik leht                                                                   | Mida külastaja näeb                                       | Hilinemine              |
| --- | ------------------------------------------------------------- | ----------------------------------------------------------------------------- | --------------------------------------------------------- | ----------------------- |
| 1   | Kinnitage kogudus (16)                                        | `/churches`, `/churches/<slug>`                                               | Uus koguduse kaart ja uus koguduse leht                   | Refresh                 |
| 2   | Peatage või arhiveerige kogudus (16)                          | `/churches`, `/churches/<slug>`                                               | Kaart ja leht kaovad                                      | Refresh                 |
| 3   | Muutke koguduse nime, kirjeldust, konfessiooni (05, 16)       | `/churches/<slug>`                                                            | Uus pealkiri, sissejuhatus ja sildid                      | Refresh                 |
| 4   | Muutke aadressi, telefoni, e-posti, sotsiaalmeedia linke (05) | `/churches/<slug>`                                                            | Uuendatud **Location** ja **Pastoral Care Office** plokid | Refresh                 |
| 5   | Lisage või muutke jumalateenistuste aegu (05)                 | `/churches/<slug>`                                                            | Uuendatud **Worship Services & Regular Liturgies** tabel  | Refresh                 |
| 6   | Lisage pastor või muutke tema rolli teksti (05, 17)           | `/churches/<slug>`                                                            | Uuendatud töötajate kaardid                               | Refresh                 |
| 7   | Laadige üles galeriipildid koos pealkirjadega (05)            | `/churches/<slug>`                                                            | Uued pildid galerii jaotises                              | Refresh                 |
| 8   | Laadige üles kaanepilt või suur pilt (05)                     | `/churches`, `/churches/<slug>`                                               | Uus kaart ja suur pilt                                    | Refresh                 |
| 9   | Avaldage palve (06, 18)                                       | `/churches/<slug>`, `/churches/<slug>/prayers`, `/prayers`, `/prayers/<slug>` | Uus palve koos oma lehega                                 | Immediate after publish |
| 10  | Kinnitage palve heli (06, 18)                                 | `/prayers/<slug>`                                                             | Audiopleier esitab kinnitatud salvestust                  | Immediate               |
| 11  | Muutke avaldatud palve teksti (06)                            | `/prayers/<slug>`                                                             | Mitte midagi enne, kui uus versioon on avaldatud          | Publish required        |
| 12  | Looge sündmus (07)                                            | Ainult mobiilirakendus                                                        | Sündmuse kaart registreerimisnupuga                       | Immediate               |
| 13  | Avaldage teadaanne (08, 22)                                   | Ainult mobiilirakendus                                                        | Uudis selle koguduse jaoks                                | Immediate               |
| 14  | Muutke brändi värve (24)                                      | Iga leht                                                                      | Uus palett pärast uuesti koostamist                       | Rebuild                 |
| 15  | Aktiveerige valmis keel (21)                                  | Iga leht                                                                      | Uus valik keelevahetajas                                  | Refresh                 |
| 16  | Lisage riik (21)                                              | Avalikku lehte ei ole                                                         | Valitav ainult koguduse loomisel                          | —                       |
| 17  | Muutke teavituste reegleid (23)                               | Avalikku lehte ei ole                                                         | Tõuketeavituste ja e-posti käitumine jälgijatele          | Immediate               |
| 18  | Tulu annetusest (10)                                          | `/donate` salvestab makse; töölaud näitab kogusummat                          | Avalikult mitte midagi; annetajate nimekirja ei ole       | Provider confirmation   |

## Ekraanipiltide ülevaade

### Avaleht

![Avalik avaleht tänase fookuse ja palveplokkidega](../assets/26-website-map/01-home.png)

Avaleht tervitab külastajat, näitab tänast liturgilist fookust ning pakub palveid ja koguduse valikut. Sisu tuleb avaldatud palvetest ja kinnitatud kogudustest.

### Koguduste kataloog

![Koguduste kataloog, kus on loetletud kogudused](../assets/26-website-map/02-church-directory.png)

Iga **kinnitatud** kogudus ilmub siin kaardina. Ootel, peatatud või arhiveeritud kogudust siin kunagi ei ole.

### Koguduse profiil

![Koguduse profiili leht jumalateenistuste, palvenimekirjade, galerii, asukoha ja hingehoolaosakondadega](../assets/26-website-map/03-church-profile.png)

Viis avalikku plokki, mille sisu tuleb peatükist 05: jumalateenistused, palvenimekirjad, galerii, asukoht ning hingehoid ja hoolimine. Pange tähele, mida selles versioonis siin **ei ole**: sündmused ja teadaanded.

### Koguduse palvenimekiri

![Koguduse palvenimekirja leht](../assets/26-website-map/04-church-prayers.png)

Loetleb ühe koguduse avaldatud palved. Palve ilmub pärast avaldamist (peatükk 06).

### Kõik palved

![Kõik palved leht koguduse palvearhiiviga](../assets/26-website-map/05-prayers.png)

Kogu platvormi palvenimekiri kinnitatud koguduste lõikes.

### Palve üksikasjad

![Palve üksikasjade leht audiopleieriga](../assets/26-website-map/06-prayer-detail.png)

Üks palve koos audiopleieriga. Pleier esitab kinnitatud helifaili; demofail on avalikult kättesaadav.

### Anneta

![Annetuste leht annetusvormiga](../assets/26-website-map/07-donate.png)

Annetuste leht. Maksed kinnitab makseteenuse pakkuja ja need on seejärel nähtavad peatükis 10 — ühegi üksiku annetuse kohta ei avaldata midagi.

## Väljade selgitus

| Veerg               | Mida see tähendab                                                                                                         |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| Admini tegevus      | Tegevus, mille te töölaual teete                                                                                          |
| Avalik leht         | Leht, kus külastaja tulemust näeb                                                                                         |
| Mida külastaja näeb | Nähtav muudatus                                                                                                           |
| Hilinemine          | `Refresh` = nähtav järgmisel lehe laadimisel; `Publish required` = vajab teist tegevust; `Rebuild` = vajab uut koostamist |

## Mis muutub veebilehel

See peatükk _ongi_ sellele küsimusele vastus. Kaks reeglit võtavad selle kokku:

1. **Profiili välja salvestamine avaldab selle.** Koguduse profiilil ei ole avaldamisnuppu.
2. **Elutsükliga sisu vajab oma avaldamissammu.** Palvetel on teksti ülevaatus, heli kinnitamine ja avaldamine; teadaannetel mustand ja avaldatud; kogudused vajavad kinnitamist.

## Tavalised probleemid

| Sümptom                                             | Põhjus                                                        | Lahendus                                         |
| --------------------------------------------------- | ------------------------------------------------------------- | ------------------------------------------------ |
| Töötaja salvestas midagi ja sait näitab vana teksti | Leht on brauseris vahemällu salvestatud                       | Värskendage ja seejärel tehke kõva värskendus    |
| Palve on avaldatud, kuid puudub koguduse lehelt     | Palve kuulub teisele kogudusele või kogudus ei ole kinnitatud | Kontrollige palve kogudust ja koguduse olekut    |
| Sündmused ja teadaanded ei ole veebilehel           | Selles versioonis on see nii kavandatud                       | Kasutage mobiilirakendust; vt peatükke 07 ja 08  |
| Annetus ei ilmu aruandes                            | Makseteenuse pakkuja ei ole makset kinnitanud                 | Oodake kinnitust või testige pakkuja testmaksega |

Järgmine: [27. Probleemide lahendamine](27-troubleshooting.md)
