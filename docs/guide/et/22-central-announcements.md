# 22. Keskuse teadaanded

> Osa raamatust: Admini käsiraamat v1.0

## Mille jaoks see leht on

See on üle platvormi teadaannete nimekiri. See kogub kõigi koguduste teadaanded ühte tabelisse ja lisab veeru **Church**, nii et keskuse administraator näeb, mida kogudused räägivad, ilma et peaks iga koguduse eraldi avama.

## Kes seda kasutada saab

| Roll                    | Mida saab teha                              |
| ----------------------- | ------------------------------------------- |
| Superadministraator     | Loeb ja loob teadaandeid iga koguduse jaoks |
| Keskuse töötaja         | Sama, oma tööpiirkonnas                     |
| Koguduse administraator | Kasutab selleks koguduse lehte (peatükk 08) |

## Enne alustamist

- Minge jaotisse **Central → Announcements**.
- Teadke vahet: koguduse teadaanne kirjutatakse ühe koguduse sees (peatükk 08); see leht on samad kirjed koos koguduse valijaga.

## Samm-sammult

### Samm 1 — Avage nimekiri

![Keskuse teadaannete nimekiri koguduse veeru ja kuupäevafiltritega](../assets/22-central-announcements/01-list.png)

1. Päises on **Announcements** ja alapealkirjas **Churches announcements**.
2. Veerud: **Title, Church, Message, Status, Published at, Created at, Actions**.
3. **Published from** ja **Published until** filtreerivad kuupäevavahemiku järgi.
4. Jalus loendab ridu: _"Showing 1 - 8 of 8 announcements"_ demobaasis.

### Samm 2 — Looge kogudusele teadaanne

Vajutage **New Announcements**.

![Teadaande paneel pealkirja, koguduse valija, sõnumi ja avaldamisvalikuga](../assets/22-central-announcements/02-editor.png)

1. Sisestage **Title**.
2. Valige **Church** valijast. See on väli, mida koguduse lehel ei ole — siin tuleb märkida, millisele kogudusele uudis kuulub.
3. Sisestage **Message** (kuni 10000 tähemärki).
4. Määrake **Publish?** väärtuseks **Published** või **Draft**.
5. Vajutage **Save Changes**.

### Samm 3 — Kontrollige rida

1. Uuel real on koguduse nimi veerus **Church**.
2. **Published at** täitub, kui rida avaldatakse; **Created at** hoiab mustandi hetke.
3. Rea toimingutega saab teadaannet muuta või avaldamise olekut vahetada.

## Väljade selgitus

| Väli                   | Mida see tähendab                 | Kohustuslik |
| ---------------------- | --------------------------------- | ----------- |
| Title                  | Pealkiri                          | Jah         |
| Church                 | Kogudus, kellele teadaanne kuulub | Jah         |
| Message                | Sisu tekst, kuni 10000 tähemärki  | Jah         |
| Publish?               | Published või Draft               | Jah         |
| Published from / until | Nimekirja kuupäevavahemiku filter | Ei          |

## Mis muutub veebilehel

| Toiming                                 | Avalik tulemus                                                            |
| --------------------------------------- | ------------------------------------------------------------------------- |
| Teadaanne avaldatud                     | Nähtav selle koguduse jälgijatele mobiilirakenduses                       |
| Teadaanne salvestatud mustandina        | Avalikult ei muutu midagi                                                 |
| Avalik koguduse leht `/churches/<slug>` | Selles versioonis teadaannete plokki ei ole (kontrollitud demobaasi peal) |
| Koguduse ülevaade töölaual              | Näitab viimaseid teadaandeid (ainult töötajate vaade)                     |

## Tavalised probleemid

| Sümptom                            | Põhjus                                             | Lahendus                                                 |
| ---------------------------------- | -------------------------------------------------- | -------------------------------------------------------- |
| Teadaanne ei ole kogudusele nähtav | Salvestatud mustandina või kogudus pole kinnitatud | Avaldage see ja kontrollige koguduse olekut (peatükk 16) |
| Real on vale kogudus               | Valija võttis vaikimisi esimese koguduse           | Muutke rida ja määrake õige kogudus                      |
| Kuupäevafilter peidab kõik         | Vahemik ei sisalda tänast päeva                    | Tühjendage **Published from** / **Published until**      |
| Ei saa luua                        | Teie roll on teadaannete puhul ainult lugemiseks   | Küsige teadaande õigust (peatükk 13)                     |

Järgmine: [23. Teavitused](23-central-notifications.md)
