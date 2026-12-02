# 19. Hääleprofiilid

> Osa raamatust: Admini käsiraamat v1.0

## Mille jaoks see leht on

Hääleprofiil on mudel, mis loeb palveid pastori häälega. See leht on keskne ülevaatamisjärjekord: see näitab, mis on esitatud, esitab häälenäidised, näitab nõusoleku tõendeid ja teatab, kas hääl on teenusepakkuja juures registreeritud.

## Kes seda kasutada saab

| Roll                | Mida saab teha                                                     |
| ------------------- | ------------------------------------------------------------------ |
| Superadministraator | Üle vaadata, kinnitada, tagasi lükata, keelata, nõusolek tühistada |
| Keskuse töötaja     | Üle vaadata oma ulatuse piires                                     |
| Pastor              | Näeb ainult oma esitatud materjale (peatükk 11)                    |

## Enne alustamist

- Pastor peab olema esitanud häälenäidised ja allkirjastatud nõusolekudokumendi (peatükk 11).
- Kuulake häälenäidised vaikses ruumis; otsus puudutab kvaliteeti ja nõusolekut, mitte kiirust.

## Samm-sammult

### Samm 1 — Avage ülevaatamisjärjekord

Minge **Central → Voice Profiles**.

![Hääleprofiilide nimekiri ülevaatamise ja registreerimise vahelehtede ning pastori reaga](../assets/19-central-voice-profiles/01-voice-list.png)

1. Päis selgitab eesmärki: _"Manage authorized liturgical voice models, biometric consent affidavits, and daily prayer roster assignments."_
2. Kaks vahelehte: **Admin Review** ja **Registration**.
3. Veerud: **No., Pastor (Church), Submitted, Samples, Review, Reviewed by, Registration, Actions**.
4. Üks rida iga pastori kohta, kes materjalid esitas.

### Samm 2 — Avage esitatud materjalid

Vajutage rea toimingut.

![Hääle ülevaatamise vaade näidiste, nõusoleku oleku, registreerimise ja hääle juhtimisega](../assets/19-central-voice-profiles/02-voice-review.png)

Lugege lehte ülalt alla:

| Plokk                 | Mida see ütleb                                         |
| --------------------- | ------------------------------------------------------ |
| Päis                  | Esitamise kuupäev, kogudus, pastori nimi               |
| Voice Samples         | Üks või enam helipleierit; kuulake iga näidist         |
| Offline authorization | Nõusolekudokument või _"No evidence file attached"_    |
| Registration          | Teenusepakkuja olek ja hääle ID pärast registreerimist |
| Voice Controls        | **Disable voice**, **Revoke consent**                  |
| Submission status     | **Admin Review** ja **Registration** sammud            |

### Samm 3 — Otsustage

| Otsus          | Mis juhtub edasi                                                        |
| -------------- | ----------------------------------------------------------------------- |
| Approve        | Registreerimine algab automaatselt teenusepakkuja juures                |
| Reject         | Põhjus näidatakse pastorile, kes saab esitada parandatud näidise        |
| Disable voice  | Häält ei saa enam uute palvete jaoks kasutada                           |
| Revoke consent | Hääl võetakse tagasi; juba avaldatud palved säilitavad olemasoleva heli |

### Samm 4 — Tundke registreerimise olekuid

| Olek                     | Tähendus                                                   |
| ------------------------ | ---------------------------------------------------------- |
| Pending review           | Ootab administraatori otsust                               |
| Approved                 | Administraator aktsepteeris näidised ja nõusoleku          |
| Registering / processing | Teenusepakkuja loob mudelit                                |
| Ready                    | Heli saab nüüd genereerida (demobaasi rida näitab `Ready`) |
| Disabled                 | Hääl on olemas, kuid seda ei saa kasutada                  |
| Revoked                  | Nõusolek on tagasi võetud                                  |

## Väljade selgitus

| Väli                  | Mida see tähendab                                | Kohustuslik |
| --------------------- | ------------------------------------------------ | ----------- |
| Samples               | Pastori üleslaaditud helifailid                  | Jah         |
| Offline authorization | Allkirjastatud nõusolekudokument (PDF, JPG, PNG) | Jah         |
| Review                | Administraatori otsus                            | Jah         |
| Reviewed by           | Administraator, kes otsustas                     | Automaatne  |
| Registration          | Teenusepakkuja registreerimise olek ja hääle ID  | Automaatne  |
| Voice Controls        | Keelamise ja tühistamise toimingud               | —           |

## Mis muutub veebilehel

Otseselt ei muutu midagi; mõju ilmneb palvete heli kaudu.

| Toiming                        | Avalik tulemus                                                       |
| ------------------------------ | -------------------------------------------------------------------- |
| Hääl on kinnitatud ja Ready    | Uusi palveid saab selles hääles genereerida                          |
| Palve avaldatakse selle heliga | Külastajad kuulevad häält lehel `/prayers/<slug>`                    |
| Hääl keelatakse                | Olemasolev avaldatud heli mängib edasi; uued genereerimised peatuvad |
| Nõusolek tühistatakse          | Olemasolev heli mängib edasi; uusi palveid ei salvestata             |

## Tavalised probleemid

| Sümptom                                     | Põhjus                                        | Parandus                                                                             |
| ------------------------------------------- | --------------------------------------------- | ------------------------------------------------------------------------------------ |
| `No evidence file attached` kinnitatud real | Nõusolekut ei laaditud kunagi üles (demobaas) | Paluge pastoril see üles laadida või avage esitatud materjalid uuesti                |
| Registreerimine on kinni jäänud             | Teenusepakkuja päring ebaõnnestus             | Proovige registreerimist uuesti; kontrollige platvormi seadetes teenusepakkuja võtit |
| Palved ei saa ikka heli genereerida         | Hääle olek pole `Ready`                       | Lõpetage registreerimine ja kinnitage olek                                           |
| Pastor esitas uuesti ja midagi ei muutunud  | Eelmine esitamine on veel avatud              | Sulgege esmalt vana                                                                  |

Järgmine: [20. Organisatsiooni hierarhia](20-organization-hierarchy.md)
