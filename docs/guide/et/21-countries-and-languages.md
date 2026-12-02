# 21. Riigid ja keeled

> Osa raamatust: Admini käsiraamat v1.0

## Mille jaoks see leht on

Kaks väikest registrit, mida ülejäänud platvorm loeb: millised riigid on olemas ja millised keeled on olemas. Mõlemad lehed ütlevad ka välja, mida nad **ei** tee — riik ei määra inimese kasutajaliidese keelt ja keelerida ei loo tõlkeid.

## Kes seda kasutada saab

| Roll                | Mida saab teha                 |
| ------------------- | ------------------------------ |
| Superadministraator | Lisab ja muudab riike ja keeli |
| Keskuse töötaja     | Loeb mõlemat registrit         |
| Koguduse töötaja    | Juurdepääs puudub              |

## Enne alustamist

- Lugege liidese kahte joonealust märkust; need hoiavad ära kõige levinuma arusaamatuse:
  - Riigid: _"Country choice does not set a user's interface language."_
  - Keeled: _"Adding a language does not create translations."_

## Samm-sammult

### Samm 1 — Avage riikide register

Minge jaotisse **Central → Countries**.

![Riikide register koodi-, nime- ja olekuveeruga](../assets/21-countries-languages/01-countries.png)

1. Veerud: **Code, Name, Status**.
2. Demoregistris on kuus riiki: `EE` Estonia, `FI` Finland, `ID` Indonesia, `SG` Singapore, `UK` United Kingdom, `US` United States — kõik **Active**.
3. Filtreerimiseks kasutage **All Status**.

### Samm 2 — Lisage riik

1. Lisage rida, sisestage kahetäheline **Code** ja **Name**.
2. Määrake **Status**.
3. Salvestage. Riik ilmub nüüd koguduse loomise vormi (peatükk 16).

### Samm 3 — Avage keelte register

Minge jaotisse **Central → Languages**.

![Keelte register koodi-, nime-, oleku- ja tõlkeveeruga](../assets/21-countries-languages/02-languages.png)

1. Veerud: **Code, Name, Status, Translations**.
2. Demoregister: `EN` English, `ET` Eesti, `FI` Suomi, `SV` Svenska — kõik **Active**, kõik tõlgeteks **Ready**.
3. Uue koodi lisamiseks vajutage **Add Language**.

### Samm 4 — Mida tähendab "Translations: Ready"

| Väärtus   | Tähendus                                                                            |
| --------- | ----------------------------------------------------------------------------------- |
| Ready     | Selle keele liidesetekst on tootes olemas, seega saab keelt pakkuda                 |
| Not ready | Keelerida on olemas, kuid liideseteksti veel ei ole; ärge pakkuge seda kasutajatele |

Keelerea lisamine on ainult registri muudatus. Avalik sait pakub keelevalijat ülaltoodud nelja keelega; uus kood ei ilmu sinna enne, kui toode kannab selle tekste.

## Väljade selgitus

| Väli         | Mida see tähendab                          | Kohustuslik |
| ------------ | ------------------------------------------ | ----------- |
| Code         | Kahetäheline ISO-kood (`EE`, `EN`, `ET` …) | Jah         |
| Name         | Inimloetav nimi                            | Jah         |
| Status       | Aktiivne või mitteaktiivne                 | Jah         |
| Translations | Kas selle keele liidesetekst on olemas     | Automaatne  |
| Add Language | Loob uue keelerea                          | —           |

## Mis muutub veebilehel

| Registri muudatus                | Mõju avalikule saidile                                                      |
| -------------------------------- | --------------------------------------------------------------------------- |
| Riik lisatud või ümber nimetatud | Ükski avalik leht ei muutu; riik muutub koguduse paigutuse jaoks valitavaks |
| Keel aktiveeritud ja valmis      | Keel ilmub avalikku keelevalijasse                                          |
| Keel lisatud, kuid pole valmis   | Avalikku muudatust ei ole                                                   |
| Keel deaktiveeritud              | Eemaldatakse valija valikute hulgast                                        |

Avalik sait pakub praegu inglise, eesti, soome ja rootsi keeles poliitikatekste kataloogis `src/i18n/policies` — samad neli koodi, mis registris.

## Tavalised probleemid

| Sümptom                              | Põhjus                    | Lahendus                                     |
| ------------------------------------ | ------------------------- | -------------------------------------------- |
| Uus keel ei ilmu veebilehel          | Sellele ei ole tõlkeid    | Lisage esmalt tekstid; jätke rida hilisemaks |
| Uut riiki ei ole koguduse vormis     | Olek on mitteaktiivne     | Määrake see **Active**                       |
| Duplikaatkoodi riik lükatakse tagasi | Kood peab olema unikaalne | Muutke hoopis olemasolevat rida              |

Järgmine: [22. Keskuse teadaanded](22-central-announcements.md)
