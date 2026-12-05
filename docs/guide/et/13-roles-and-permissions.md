# 13. Rollid ja õigused

> Osa raamatust: Admini käsiraamat v1.0

## Mille jaoks see leht on

Roll on nimega määratud õiguste kogum. See leht loetleb rollid, näitab ühe rolli täielikku õiguste puud ja lubab superadministraatoril luua kohandatud rolli. Platvormil on 85 õigust, mis on rühmitatud 33 valdkonda.

Kümme kaasasolevat rolli on **ainult lugemiseks**. Need tulevad platvormi seed'ist, seega ekraan näitab nende õigusi, kuid ei lase neid muuta. Uus kohandatud roll jääb täielikult muudetavaks.

## Kes seda kasutada saab

| Roll                | Mida saab teha                                                     |
| ------------------- | ------------------------------------------------------------------ |
| Superadministraator | Lugeda rolle, luua kohandatud rolle, muuta kohandatud rolli õigusi |
| Kõik teised         | Sellele lehele juurdepääs puudub                                   |

## Enne alustamist

- Lugege esmalt peatükki 02: roll on see, mida töötajate nimekiri inimesele määrab.
- Süsteemset rolli ei saa siin muuta. Kui kaasasolev roll ei sobi, looge kohandatud roll ja määrake see.
- Kohandatud rolli muutmine mõjutab **iga** kontot, millel see roll on.

## Samm-sammult

### Samm 1 — Lugege rollide nimekirja

Avage **User Management → Roles**.

![Rollide nimekiri nupuga Create Role ja kümne süsteemse rolliga](../assets/13-roles/01-role-list.png)

1. Veerud: **No., Name, Type, Actions**.
2. Igal kaasasoleval rollil on tüüp `SYSTEM`: `prayer_user`, `prayer_private_request_reader`, `prayer_request_reader`, `prayer_pastor`, `prayer_church_admin`, `prayer_deanery_admin`, `prayer_diocese_admin`, `prayer_country_admin`, `prayer_global_admin`, `administrator`.
3. Vajutage **Create Role**, et lisada oma roll. Kohandatud rollil on tüüp `USER` ja see on muudetav.
4. Süsteemne roll avaneb ainult lugemiseks: nimi, tüüp ja õiguste lülitid on välja lülitatud ning Submit nuppu ei ole.

### Samm 2 — Avage ühe rolli õigused

Vajutage rollil, et avada selle detailvaade.

![Rolli detailvaade valdkondade õiguste puu ja ON/OFF lülititega](../assets/13-roles/02-role-permissions.png)

1. **Name** ja **Type** on ülaosas (`System` süsteemsete rollide puhul).
2. **Role Access Control** loetleb iga valdkonna, näiteks **Master Data**, **User Management**, **User Management Role**, **User Management User**, **Prayer Church**, **Prayer Church Lifecycle**, **Prayer Pastor**, **Prayer Service Time**, **Prayer Org Node**, **Prayer Prayer**, **Prayer Prayer Review**, **Prayer Prayer Publication**, **Prayer Event**, **Prayer Announcement**.
3. Iga valdkonna all näete selle jaoks olemasolevaid toiminguid — `Read Any`, `Create Any`, `Update Any`, `Delete Any` ning enda töö versioonid `Read Own`, `Create Own`, `Update Own`, `Delete Own` — ja igaühel on **ON / OFF** lüliti.
4. Kohandatud rolli puhul muutke vajalikku ja salvestage. Süsteemse rolli lülitid on ainult lugemiseks.

### Samm 3 — Looge roll

Vajutage nimekirja lehel **Create Role**.

![Vorm Create Role väljadega nimi, tüüp ja olek](../assets/13-roles/03-role-create.png)

1. Sisestage **Name**, mis ütleb, mille jaoks roll on, näiteks `prayer_content_editor`.
2. Valige rippmenüüdest **Type** ja **status**.
3. Vajutage **Submit**.
4. Avage uus roll ja lülitage sisse õigused, mida see vajab.

### Samm 4 — Kasutage rolli turvaliselt

| Olukord                          | Soovitus                                                          |
| -------------------------------- | ----------------------------------------------------------------- |
| Üks inimene vajab üht lisaõigust | Andke kontole mooduli õigus (peatükk 12), mitte ärge muutke rolli |
| Terve meeskond vajab samu õigusi | Looge kohandatud roll ja määrake see                              |
| Kaasasolev roll ei sobi          | Looge kohandatud roll; ei tasu oodata, et süsteemne roll muutub   |
| Rolli ei kasutata enam           | Jätke see alles; rolli kustutamine muudab vanade kontode ajalugu  |

## Väljade selgitus

| Väli     | Mida see tähendab                                                              | Kohustuslik |
| -------- | ------------------------------------------------------------------------------ | ----------- |
| Name     | Masinloetav rolli nimi                                                         | Jah         |
| Type     | SYSTEM süsteemsete rollide puhul (ainult lugemine), USER kohandatud rollidel   | Jah         |
| Status   | Kas rolli saab määrata                                                         | Jah         |
| Subject  | Valdkond, kuhu õigus kuulub (`Prayer Prayer`, `User Management User`, …)       | —           |
| Action   | `Read Any`, `Create Any`, `Update Any`, `Delete Any` ja `… Own` enda töö jaoks | —           |
| ON / OFF | Kas rollil on see õigus                                                        | —           |

## Mis muutub veebilehel

Otseselt ei midagi. Õigused otsustavad, mida töötajad teha saavad, ja avalikele lehtedele jõuavad ainult kinnitatud avaldamised.

| Õigus                                    | Nähtav mõju                                                                       |
| ---------------------------------------- | --------------------------------------------------------------------------------- |
| `Prayer Prayer Publication → Update Any` | Ilma selleta ei saa töötaja palvet avaldada, seega ei ilmu veebilehele midagi uut |
| `Prayer Church → Update Any`             | Ilma selleta ei saa avalikku koguduse profiili muuta                              |
| `User Management → Read Any`             | Mõjutab ainult töölauda                                                           |

## Tavalised probleemid

| Sümptom                                     | Põhjus                                            | Lahendus                                                      |
| ------------------------------------------- | ------------------------------------------------- | ------------------------------------------------------------- |
| Töötaja ei saa avaldada                     | Rollil puudub avaldamise õigus                    | Lisage see kohandatud rollile või andke kontole mooduli õigus |
| Lülitid lähtestuvad pärast uuesti laadimist | Muudatust ei salvestatud                          | Salvestage rolli detailvaade ja laadige uuesti, et kinnitada  |
| Uuel rollil ei ole ühtegi õigust            | Kohandatud rollid algavad tühjalt                 | Avage roll ja lülitage sisse vajalik                          |
| Süsteemset rolli ei saa muuta               | Süsteemsed rollid on tahtlikult ainult lugemiseks | Looge selle asemel kohandatud roll                            |

Järgmine: [14. Kliendid](14-customers.md)
