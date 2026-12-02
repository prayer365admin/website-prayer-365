# 23. Teavitused

> Osa raamatust: Admini käsiraamat v1.0

## Mille jaoks see leht on

Teavituste reeglid otsustavad, millised platvormi sündmused annavad sõnumi, millises kanalis ja millise meeldetuletuse ajastusega. Reeglitüüpe on neli: annetuse meeldetuletus, avaldatud palve, sündmuse meeldetuletus ja avaldatud teadaanne.

## Kes seda kasutada saab

| Roll                | Mida saab teha             |
| ------------------- | -------------------------- |
| Superadministraator | Muudab reeglite seadistust |
| Keskuse töötaja     | Loeb seda                  |
| Koguduse töötaja    | Juurdepääs puudub          |

## Enne alustamist

- Minge jaotisse **Central → Notifications**.
- Pidage meeles, et reegel võib olla lubatud ja inimene ei saa ikkagi midagi: kliendi poole isiklikke eelistusi arvestatakse nende reeglite peal.

## Samm-sammult

### Samm 1 — Lugege reeglite tabelit

![Teavituste reeglite tabel lubatud, push, e-posti, meeldetuletuse nihke ja ajakava veergudega](../assets/23-central-notifications/01-notification-rules.png)

1. Alapealkiri selgitab ulatust: _"Central notification configuration (F11): enable each rule type, choose its push/email channels, reminder offset and schedule."_
2. Veerud: **Type, Enabled, Push, Email, Reminder offset, Schedule, Updated version**.
3. Neli rida on **Donation Reminder**, **Prayer Published**, **Event Reminder** ja **Announcement Published**.
4. `Not set` kohas **Reminder offset** ning `No schedule` / `—` kohas **Schedule** tähendavad, et kasutatakse vaikeväärtusi.

### Samm 2 — Muutke reeglit

1. Lülitage reeglitüübi **Enabled** sisse või välja.
2. Valige kanalid: **Push** ja **Email** eraldi.
3. Määrake meeldetuletustüüpi reeglitele **Reminder offset** (kui kaua enne sündmust või annetamise hetke).
4. Määrake **Schedule** ainult siis, kui reegel peab käivituma kindlal kohalikul kellaajal.
5. Vajutage **Save changes**. Loendur **Updated version** suureneb.

### Samm 3 — Kontrollige mõju

1. Avaldage testkoguduses palve või teadaanne.
2. Jälgige kohaletoimetamist vastuvõtja poolel (testklient).
3. Kui midagi ei saabu, kontrollige selles järjekorras: reegel lubatud → kanal sees → kliendi eelistus sees → teenusepakkuja võtmed seadistatud.

## Väljade selgitus

| Väli            | Mida see tähendab                             | Kohustuslik |
| --------------- | --------------------------------------------- | ----------- |
| Type            | Sündmus, mis teavituse käivitab               | —           |
| Enabled         | Reeglitüübi pealüliti                         | Jah         |
| Push            | Saada mobiilse push-teavitusena               | Ei          |
| Email           | Saada e-kirjana                               | Ei          |
| Reminder offset | Kui kaua enne sündmust meeldetuletus käivitub | Ei          |
| Schedule        | Fikseeritud kohalik saatmisaeg                | Ei          |
| Updated version | Suureneb iga salvestamisega                   | Automaatne  |

## Mis muutub veebilehel

Teavitusi veebilehel ei avaldata. Need saadetakse rakenduse ja e-posti saajatele.

| Reegel                 | Mida saaja saab                                                     |
| ---------------------- | ------------------------------------------------------------------- |
| Prayer Published       | Sõnumi, kui kogudusele, mida ta jälgib, avaldatakse uus palve       |
| Announcement Published | Sõnumi, kui kogudus postitab uudise                                 |
| Event Reminder         | Meeldetuletuse enne sündmust, millele ta registreerus               |
| Donation Reminder      | Meeldetuletuse annetamise kohta, ainult neile, kes on selle valinud |

Inimene, kes on oma eelistustes teavitustüübi välja lülitanud, ei saa midagi ka siis, kui reegel on siin lubatud.

Igapäevane palve on ainus üle platvormi minev sõnum: see läheb **customers only** — mitte kunagi pastoritele, administraatoritele ega teistele töötajatele — ja ainult nendele klientidele, kelle enda lüliti **Daily Prayer** on sees. Kliendid haldavad seda lülitit ise veebilehel jaotises **Customer profile → Notifications** (`/customer/notifications`); samad kuus lülitit on ka mobiilirakenduses ja mõlemad kirjutavad sama rida. Igapäevase palve e-kiri viitab sellele lehele oma jaluses.

## Tavalised probleemid

| Sümptom                                  | Põhjus                                               | Lahendus                                                                     |
| ---------------------------------------- | ---------------------------------------------------- | ---------------------------------------------------------------------------- |
| Midagi ei toimetata kohale               | Reegel väljas või mõlemad kanalid väljas             | Lubage reegel ja vähemalt üks kanal                                          |
| Push töötab, e-kiri ei                   | Kirja töötleja või kirja identiteet pole seadistatud | Kontrollige platvormi poolel e-posti seadistust                              |
| Meeldetuletus tuleb liiga vara või hilja | Nihe on vale ühikus                                  | Määrake nihe ja salvestage, seejärel testige korra                           |
| Loendur ei muutu pärast salvestamist     | Salvestamine ebaõnnestus                             | Vajutage uuesti **Save changes** ja kontrollige, et versiooninumber suurenes |

Järgmine: [24. Põhiandmed — bränd ja värvid](24-master-data-brand.md)
