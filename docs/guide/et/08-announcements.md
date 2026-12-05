# 08. Teadaanded

> Osa raamatust: Admini käsiraamat v1.0

## Mille jaoks see leht on

Teadaanne on lühike koguduse uudis: ajakava muudatus, registreerimise ajavahemik, hooldustööde teade. Teadaanded kirjutatakse mustanditena, vaadatakse loendis üle ja avaldatakse seejärel.

## Kes seda kasutada saab

| Roll                  | Mida saab teha                                              |
| --------------------- | ----------------------------------------------------------- |
| Church admin          | Teadaandeid luua, muuta, avaldada ja avaldamisest eemaldada |
| Pastor                | Lugeda                                                      |
| Central / super admin | Lugeda kõigi koguduste teadaandeid oma ulatuses             |

## Enne alustamist

- Avage kogudus ja seejärel **Church → Announcements**.
- Hoidke sõnum lühike. Väli lubab 10000 tähemärki, kuid telefoniekraan näitab enne "read more" umbes kolme rida.

## Samm-sammult

### Samm 1 — Teadaannete loendi avamine

![Teadaannete loend loomise nupu, oleku filtriga ja tabeliga](../assets/08-announcements/01-announcements-list.png)

1. Alapealkiri ütleb sihtkoha: _"Create church news and publish it immediately to the mobile app."_
2. **Filter status** kitsendab mustandite või avaldatud ridadele.
3. Tabel näitab **Title, Message, Status, Published at, Created, Actions**.

### Samm 2 — Teadaande loomine

Vajutage **Create announcement**.

![Teadaande redaktori sahtel pealkirja, sõnumi ja Create draft nupuga](../assets/08-announcements/02-announcement-editor.png)

1. Lugege ülaosas olevat märkust: _"This creates a draft. You can review it in the list before publishing it immediately to the mobile app."_
2. Sisestage **Title**.
3. Sisestage **Message**. Loendur näitab piirangut (`0 / 10000`).
4. Vajutage **Create draft**. Midagi ei ole veel avalik.

### Samm 3 — Mustandi avaldamine

1. Leidke rida loendist; selle **Status** näitab `Draft`.
2. Kasutage rea **Actions**, et see avaldada.
3. **Published at** täitub avaldamise hetkega; **Created** säilitab algse mustandi aja.

## Väljade selgitus

| Väli         | Tähendus                         | Kohustuslik |
| ------------ | -------------------------------- | ----------- |
| Title        | Teadaande pealkiri               | Jah         |
| Message      | Sisu tekst, kuni 10000 tähemärki | Jah         |
| Status       | Draft või Published              | Automaatne  |
| Published at | Hetk, mil see avalikuks läks     | Automaatne  |
| Created      | Hetk, mil mustand salvestati     | Automaatne  |

## Mis muutub veebilehel

| Tegevus                                 | Kus see praegu nähtav on                                                                                 |
| --------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| Mustand salvestatud                     | Mitte kusagil avalikult                                                                                  |
| Teadaanne avaldatud                     | Selle koguduse teadaannete loend mobiilirakenduses                                                       |
| Avalik koguduse leht `/churches/<slug>` | **Selles versioonis ei kuvata** — demobaasil kontrollitud: koguduse lehel ei ole täna teadaannete plokki |

Kaks teadaannet on nähtavad ka koguduse ülevaate plokis (peatükk 04), mis on töötajate vaade, mitte avalik leht.

## Tavalised probleemid

| Sümptom                           | Põhjus                                                    | Lahendus                                                                       |
| --------------------------------- | --------------------------------------------------------- | ------------------------------------------------------------------------------ |
| Teadaanne on rakenduses nähtamatu | See on endiselt mustand                                   | Avaldage see rea tegevuste kaudu                                               |
| Sõnum on rakenduses lühendatud    | Väga pikk sõnum                                           | Lühendage teksti; üksikasjade vaade näitab rohkem                              |
| Ei saa avaldada                   | Teie roll saab teadaandeid ainult lugeda                  | Küsige koguduse administraatorilt, kellel on sisuõigused                       |
| Teadaandel on vale kogudus        | Loodud keskse loendi kaudu koguduse valijaga (peatükk 22) | Kontrollige veergu **Church** (keskne loend) või looge teadaanne koguduse sees |

Järgmine: [09. Palve- ja hingehoidlikud pöördumised](09-requests.md)
