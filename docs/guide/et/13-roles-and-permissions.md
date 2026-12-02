# 13. Rollid ja õigused

> Osa raamatust: Admini käsiraamat v1.0

## Mille jaoks see leht on

Roll on nimega määratud õiguste kogum. See leht loetleb rollid, näitab ühe rolli täielikku õiguste puud ja lubab superadministraatoril luua uue rolli. Platvormil on 88 õigust, mis on rühmitatud valdkondade kaupa.

## Kes seda kasutada saab

| Roll                | Mida saab teha                               |
| ------------------- | -------------------------------------------- |
| Superadministraator | Lugeda rolle, luua rolle, muuta rolli õigusi |
| Keskuse töötaja     | Lugeda rollide nimekirja                     |
| Koguduse töötaja    | Juurdepääs puudub                            |

## Enne alustamist

- Lugege esmalt peatükki 02: roll on see, mida töötajate nimekiri inimesele määrab.
- Süsteemse rolli muutmine mõjutab **iga** kontot, millel see roll on. Eelistage uut rolli kasutusel oleva rolli muutmisele.

## Samm-sammult

### Samm 1 — Lugege rollide nimekirja

Avage **User Management → Roles**.

![Rollide nimekiri nupuga Create Role ja kümne süsteemse rolliga](../assets/13-roles/01-role-list.png)

1. Veerud: **No., Name, Type, Actions**.
2. Igal loetletud rollil on tüüp `SYSTEM`: `prayer_user`, `prayer_private_request_reader`, `prayer_request_reader`, `prayer_pastor`, `prayer_church_admin`, `prayer_deanery_admin`, `prayer_diocese_admin`, `prayer_country_admin`, `prayer_global_admin`, `administrator`.
3. Vajutage **Create Role**, et lisada oma roll.

### Samm 2 — Avage ühe rolli õigused

Vajutage rollil, et avada selle detailvaade.

![Rolli detailvaade valdkondade õiguste puu ja ON/OFF lülititega](../assets/13-roles/02-role-permissions.png)

1. **Name** ja **Type** on ülaosas (`System` süsteemsete rollide puhul).
2. **Role Access Control** loetleb iga valdkonna, näiteks **Master Data**, **User Management**, **User Management Role**, **User Management User**, **Prayer Church**, **Prayer Church Lifecycle**, **Prayer Pastor**, **Prayer Service Time**, **Prayer Org Node**, **Prayer Prayer**, **Prayer Prayer Review**, **Prayer Prayer Publication**, **Prayer Event**, **Prayer Announcement**.
3. Iga valdkonna all näete selle jaoks olemasolevaid toiminguid — `Read Any`, `Create Any`, `Update Any`, `Delete Any`, `Update Own` — ja igaühel on **ON / OFF** lüliti.
4. Muutke vajalikku ja salvestage.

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
| Terve meeskond vajab samu õigusi | Looge uus roll ja määrake see                                     |
| Rolli ei kasutata enam           | Jätke see alles; rolli kustutamine muudab vanade kontode ajalugu  |

## Väljade selgitus

| Väli     | Mida see tähendab                                                        | Kohustuslik |
| -------- | ------------------------------------------------------------------------ | ----------- |
| Name     | Masinloetav rolli nimi                                                   | Jah         |
| Type     | SYSTEM süsteemsete rollide puhul                                         | Jah         |
| Status   | Kas rolli saab määrata                                                   | Jah         |
| Subject  | Valdkond, kuhu õigus kuulub (`Prayer Prayer`, `User Management User`, …) | —           |
| Action   | `Read Any`, `Create Any`, `Update Any`, `Delete Any`, `Update Own`       | —           |
| ON / OFF | Kas rollil on see õigus                                                  | —           |

## Mis muutub veebilehel

Otseselt ei midagi. Õigused otsustavad, mida töötajad teha saavad, ja avalikele lehtedele jõuavad ainult kinnitatud avaldamised.

| Õigus                                    | Nähtav mõju                                                                       |
| ---------------------------------------- | --------------------------------------------------------------------------------- |
| `Prayer Prayer Publication → Update Any` | Ilma selleta ei saa töötaja palvet avaldada, seega ei ilmu veebilehele midagi uut |
| `Prayer Church → Update Any`             | Ilma selleta ei saa avalikku koguduse profiili muuta                              |
| `User Management → Read Any`             | Mõjutab ainult töölauda                                                           |

## Tavalised probleemid

| Sümptom                                     | Põhjus                                                     | Lahendus                                                     |
| ------------------------------------------- | ---------------------------------------------------------- | ------------------------------------------------------------ |
| Töötaja ei saa avaldada                     | Rollil puudub avaldamise õigus                             | Lisage see rollile või andke kontole mooduli õigus           |
| Lülitid lähtestuvad pärast uuesti laadimist | Muudatust ei salvestatud                                   | Salvestage rolli detailvaade ja laadige uuesti, et kinnitada |
| Uuel rollil ei ole ühtegi õigust            | Rollid algavad tühjalt, välja arvatud tüübi vaikeväärtused | Avage roll ja lülitage sisse vajalik                         |
| Süsteemset rolli ei saa muuta               | See on sisseehitatud roll                                  | Looge selle asemel uus roll                                  |

Järgmine: [14. Kliendid](14-customers.md)
