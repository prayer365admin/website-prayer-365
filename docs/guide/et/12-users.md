# 12. Töötajate kontod

> Osa raamatust: Admini käsiraamat v1.0

## Mille jaoks see leht on

Töötajate kontod on inimesed, kes töötavad töölaual. Sellel lehel luuakse need kontod, antakse neile roll, seotakse need organisatsiooni osaga ning lülitatakse üksikud moodulid sisse või välja.

## Kes seda kasutada saab

| Roll                                     | Mida saab teha                                                                                    |
| ---------------------------------------- | ------------------------------------------------------------------------------------------------- |
| Superadministraator (`administrator`)    | Luua ja muuta mis tahes töötaja kontot ja rolli                                                   |
| Riigi / piiskopkonna / praostkonna admin | Luua ja muuta töötajaid oma piirkonnas, kuid ainult rolliga, mis on tema enda tasemel või allpool |
| Koguduse töötaja                         | Puudub juurdepääs teiste inimeste kontodele                                                       |

## Enne alustamist

- Tutvuge inimese rolliga enne alustamist (peatükk 02). Roll on kohustuslik.
- Tehke kindlaks jurisdiktsioon: kogudus, praostkond, piiskopkond, riik või globaalne juur.
- Hoidke valmis ajutine parool, mille saate üle anda. Iseregistreerimist ei ole.
- Piirkonna admin saab valida ainult rolle, mis ei ole tema enda tasemest kõrgemal. Rollivalija on filtreeritud ja server keeldub eskaleerimisest ka siis, kui vormist mööda minnakse.

## Samm-sammult

### Samm 1 — Avage töötajate nimekiri

Avage **User Management → Users**.

![Töötajate nimekiri loomise nupu, rolli- ja olekufiltrite ning üheksa töötaja reaga](../assets/12-users/01-user-list.png)

1. Lehe päis selgitab eesmärki: _"Manage personnel jurisdictions, canonical role permissions, and zero-trust safeguards."_
2. Kasutage filtreerimiseks **All Roles** ja **All Statuses**.
3. Veerud: **Staff Member, Role, Jurisdictions, Login with, Status, Last Active, Actions**.
4. Jalus loendab ridu: _"Showing 1 - 9 of 9 staff"_.
5. Inimene, kelle kogudus on tühistatud, jääb siia nimekirja, kuid aktiivse haldusalata. Koguduse tühistamine ei kustuta kontot.

### Samm 2 — Looge töötaja

Vajutage **Add Staff Member**.

![Dialoog Create Staff Member rolli, jurisdiktsiooni, lubatud moodulite ja parooli väljadega](../assets/12-users/02-add-staff.png)

1. Laadige üles **Profile Picture** (valikuline) ja sisestage **Name**.
2. Sisestage **Email**. See on sisselogimise aadress, seega peab see olema õige.
3. Valige **Supported Canonical Role** (peatükk 02 loetleb kõik kümme).
4. Määrake **Jurisdictional Boundary**: **Province / Region** ja **Diocese** (või koguduse sõlm, sõltuvalt rollist).
5. Vaadake üle **Permitted Modules**: iga moodul näitab kas õiguse andmist või `Access Denied (Airgapped)`. Lülitage sisse ainult see, mida inimene vajab.
6. Sisestage **Password** kaks korda.
7. Vajutage **Create Staff Member**.

### Samm 3 — Andke konto üle

1. Saatke e-post ja ajutine parool eri kanalite kaudu (näiteks parool isiklikult, e-posti aadress tavapostiga).
2. Paluge inimesel sisse logida ja parool kohe muuta.
3. Real on **Last Active**, et saaksite kinnitada, et ta sisse sai.

### Samm 4 — Muutke olemasolevat kontot

Vajutage real **Edit**, et muuta rolli, jurisdiktsiooni, lubatud mooduleid või konto deaktiveerida.

Koguduse määratluse tühistamine eemaldab inimese juurdepääsu sellele kogudusele, kuid jätab sisselogimise alles. Sisselogimise peatamiseks määrake konto **Status** mitteaktiivseks. Ilma aktiivse määratluseta konto jääb töötajate nimekirja, et saaksite selle üles leida ja parandada.

## Väljade selgitus

| Väli                        | Mida see tähendab                               | Kohustuslik |
| --------------------------- | ----------------------------------------------- | ----------- |
| Profile Picture             | Avatar nimekirjades ja päistes                  | Ei          |
| Name                        | Kuvatav nimi, mida kasutatakse ka auditi jäljes | Jah         |
| Email                       | Sisselogimise aadress                           | Jah         |
| Supported Canonical Role    | Konto ainus roll                                | Jah         |
| Jurisdictional Boundary     | Org-sõlm, millega konto on seotud               | Jah         |
| Permitted Modules           | Konto-põhised mooduli lülitid rolli peal        | Ei          |
| Password / Confirm Password | Esialgsed sisselogimisandmed                    | Jah         |
| Status                      | Aktiivne või mitteaktiivne                      | Automaatne  |

## Mis muutub veebilehel

Ei midagi. Töötajate kontod ei ilmu kunagi avalikul veebilehel. Avalikku töötajate kataloogi ei ole ja selles nimekirjas olevad inimesed ei ole kliendid.

| Segadus, mida vältida | Tegelikkus                                                |
| --------------------- | --------------------------------------------------------- |
| "Add Staff Member"    | Loob töölauale sisselogimise, mitte veebilehe konto       |
| Avalik kliendikonto   | Loodud külastaja poolt aadressil `/register` (peatükk 14) |

## Tavalised probleemid

| Sümptom                                                   | Põhjus                                               | Lahendus                                                      |
| --------------------------------------------------------- | ---------------------------------------------------- | ------------------------------------------------------------- |
| Uus inimene saab sisse logida, aga ei näe midagi          | Vale jurisdiktsioon või kogudus on sidumata          | Muutke kontot ja määrake õige jurisdiktsioon                  |
| "Access Denied (Airgapped)" moodulil, mida ta vajab       | Mooduli lüliti on väljas                             | Lülitage moodul sisse ja salvestage                           |
| E-post on juba kasutusel                                  | Selle aadressiga konto on olemas                     | Muutke olemasolevat kontot, mitte ei loo teist                |
| Inimene ei saa üldse sisse logida                         | Konto loodi ilma paroolita või olek on mitteaktiivne | Avage konto uuesti, lähtestage parool, määrake olekuks Active |
| Inimene eemaldati kogudusest, kuid saab ikka sisse logida | Koguduse tühistamine ei blokeeri sisselogimist       | Määrake konto olek mitteaktiivseks või siduge uus kogudus     |
| Rollivalijast puudub roll                                 | See on teie enda rollitasemest kõrgemal              | Paluge superadministraatoril see roll määrata                 |

Järgmine: [13. Rollid ja õigused](13-roles-and-permissions.md)
