# 17. Pastorid

> Osa raamatust: Admini käsiraamat v1.0

## Mille jaoks see leht on

Pastori kirje seob kolm asja: inimese, koguduse, keda ta teenib, ja (valikuliselt) töötaja sisselogimise. Pastori kirjed on see, mida koguduse profiil avalikult näitab, ja mida palvevorm pakub, kui valite kõneleva hääle.

## Kes seda kasutada saab

| Roll                    | Mida saab teha                                       |
| ----------------------- | ---------------------------------------------------- |
| Superadministraator     | Luua ja muuta mis tahes pastorit                     |
| Keskuse töötaja         | Hallata pastoreid oma ulatuses                       |
| Koguduse administraator | Muuta oma koguduse pastoreid profiilist (peatükk 05) |

## Enne alustamist

- Kogudus peab olemas olema (peatükk 16).
- Kui pastor vajab töölauale sisselogimist, looge esmalt töötaja konto (peatükk 12) ja siduge see seejärel siin.

## Samm-sammult

### Samm 1 — Avage pastorite loend

Minge jaotisse **Central → Pastors**.

![Pastorite loend loomisnupu, koguduse ja konto filtrite ning pastorite tabeliga](../assets/17-central-pastors/01-pastors-list.png)

1. Veerud: **Name (church), Introduction, Staff account, Actions**.
2. Iga pastori all olev koguduse nimi on link kogudusele.
3. **Staff account** näitab sisselogimist, kui see on seotud (näiteks `prayer_pastor`), ja **Not linked**, kui pastoril töölaua kontot ei ole.
4. Kasutage filtreerimiseks **All Church** ja **All Account**.

### Samm 2 — Looge pastor

Vajutage **New Pastor**.

1. Sisestage nimi täpselt nii, nagu see peaks avalikult ilmuma.
2. Valige **Church**.
3. Sisestage **Role** tekst, näiteks `Lead Pastor & Deanery Provost`. See tekst ilmub avalikul lehel nime all.
4. Kirjutage **Introduction** — üks või kaks rida.
5. Siduge **Staff account**, kui pastor logib sisse My Voice'i (peatükk 11).
6. Salvestage.

### Samm 3 — Kontrollige avalikku tulemust

Avage veebilehel koguduse leht ja vaadake jaotist **Pastoral Care Office**. Kaart näitab nime, rolli teksti ja tutvustust, mille sisestasite.

## Väljade selgitus

| Väli          | Mida see tähendab                                 | Kohustuslik |
| ------------- | ------------------------------------------------- | ----------- |
| Name          | Pastori avalik nimi                               | Jah         |
| Church        | Kogudus, keda pastor teenib                       | Jah         |
| Role (text)   | Nime all kuvatav ametinimetus                     | Ei          |
| Introduction  | Lühike avalik elulugu                             | Ei          |
| Staff account | Valikuline töölaua sisselogimine My Voice'i jaoks | Ei          |

## Mis muutub veebilehel

| Tegevus                            | Avalik tulemus                                                             |
| ---------------------------------- | -------------------------------------------------------------------------- |
| Pastor loodud koos kogudusega      | Kaart jaotises **Pastoral Care Office** aadressil `/churches/<slug>`       |
| Rolli tekst või tutvustus muudetud | Kaardi tekst uueneb pärast värskendamist                                   |
| Töötaja konto seotud               | Avalikku muutust ei ole; see võimaldab ainult sellele inimesele My Voice'i |
| Pastor eemaldatud                  | Kaart kaob avalikult lehelt                                                |

## Tavalised probleemid

| Sümptom                               | Põhjus                                     | Lahendus                                                          |
| ------------------------------------- | ------------------------------------------ | ----------------------------------------------------------------- |
| Pastor puudub koguduse lehelt         | Kogudus on määramata või ei ole kinnitatud | Määrake kogudus ja kinnitage see (peatükk 16)                     |
| Pastor ei saa My Voice'i avada        | Töötaja kontot ei ole seotud               | Looge konto (peatükk 12) ja siduge see siin                       |
| Nimi on veebilehel teisiti kirjutatud | Sama inimese kohta on kaks kirjet          | Hoidke üks kirje pastori kohta; kustutage või parandage duplikaat |

Järgmine: [18. Kõik palved](18-central-prayers.md)
