# 11. My Voice

> Osa raamatust: Admini käsiraamat v1.0

## Mille jaoks see leht on

Palvete heli luuakse pastori hääle mudeli põhjal. Mudeli loomiseks esitab pastor häälenäidised ja allkirjastatud loa. See leht on pastori enda tööruum selle esitamiseks; keskuse administraator vaatab selle üle peatükis 19.

## Kes seda kasutada saab

| Roll                     | Mida saab teha                                           |
| ------------------------ | -------------------------------------------------------- |
| Pastor (`prayer_pastor`) | Esitada näidised, näha olekut ja tagasilükkamise põhjust |
| Koguduse administraator  | Ei saa pastori eest esitada                              |
| Keskuse administraator   | Vaatab üle, ei esita (peatükk 19)                        |

## Enne alustamist

- Logige sisse pastori kontoga. Menüüpunkt on **My Voice** külgmenüü ülaosas.
- Valmistage ette: kokku 1–2 minutit selget palvestiilis kõnet, üks kõneleja, ilma muusikata, minimaalse kajaga.
- Valmistage allkirjastatud nõusolekudokument ette PDF-, JPG- või PNG-vormingus.

## Samm-sammult

### Samm 1 — Kontrollige praegust olekut

![My Voice leht tühja olekuga, esitamise olekuga ja selgitusega, mis juhtub edasi](../assets/11-my-voice/01-my-voice.png)

1. Päis selgitab eesmärki: _"Submit your sample for admin approval."_
2. **No voice submitted yet** tähendab, et midagi pole saadetud.
3. **Submission status** jääb tühjaks kuni esimese esitamiseni.
4. **What happens next** selgitab käiku: administraator vaatab üle näidised ja loa; kinnitamine käivitab hääle registreerimise automaatselt; tagasilükkamise korral näidatakse põhjust siin.

### Samm 2 — Alustage esitamist

Vajutage **Add new voice**.

![Esitamise sahtel näidise üleslaadimise ala, salvestusnõuannete, nõusoleku tõendi ja esitamise nupuga](../assets/11-my-voice/02-submit-sample.png)

1. Lugege enne salvestamist **Recording tips**.
2. Vajutage **Add audio file** ja valige oma näidised. Loendur näitab piirangut (`0/5 files`).
3. Vajutage **Offline authorization evidence** all **Upload** ja valige allkirjastatud dokument. Lubatud: PDF, JPG, PNG.
4. Vajutage **Save draft**, kui soovite hiljem jätkata, või **Submit for review**, et see ära saata.

### Samm 3 — Jälgige ülevaatamist

| Olek, mida näete           | Mida see tähendab                      | Mida teete                                     |
| -------------------------- | -------------------------------------- | ---------------------------------------------- |
| Midagi pole veel esitatud  | Mustandit ega esitust ei ole           | Alustage esitamist                             |
| Submitted / pending review | Ootab keskuse administraatorit         | Oodake; ärge esitage uuesti                    |
| Approved                   | Hääle registreerimine algas või lõppes | Mitte midagi                                   |
| Rejected                   | Põhjus on lehel näidatud               | Kõrvaldage põhjus ja esitage parandatud näidis |

### Samm 4 — Mõistke hääle olekuid

Hääle registreerimise ja ülevaatamise olekuid näidatakse üksikasjalikult keskuse poolel (peatükk 19). Pastori jaoks on tähtsaim **READY**: kuni hääl pole valmis, ei saa palveid selles hääles luua.

## Väljade selgitus

| Väli                           | Mida see tähendab                                        | Kohustuslik       |
| ------------------------------ | -------------------------------------------------------- | ----------------- |
| Voice samples                  | Üks kuni viis helifaili, soovitatavalt kokku 1–2 minutit | Jah               |
| Offline authorization evidence | Allkirjastatud nõusolekudokument (PDF, JPG, PNG)         | Jah               |
| Save draft                     | Hoiab esituse privaatse ja muudetavana                   | Ei                |
| Submit for review              | Saadab esituse keskuse järjekorda                        | Jah, lõpetamiseks |

## Mis muutub veebilehel

Otseselt mitte midagi. Mõju ilmneb palvete kaudu:

| Samm                           | Avalik mõju                                                   |
| ------------------------------ | ------------------------------------------------------------- |
| Näidised on esitatud           | Puudub                                                        |
| Administraator kinnitab hääle  | Hääle registreerimine algab; avalikku mõju veel pole          |
| Hääl muutub olekuks READY      | Uusi palveid saab nüüd selles hääles luua                     |
| Selle heliga palve avaldatakse | Külastajad kuulevad pastori häält aadressil `/prayers/<slug>` |

## Tavalised probleemid

| Sümptom                        | Põhjus                                                | Parandus                                                        |
| ------------------------------ | ----------------------------------------------------- | --------------------------------------------------------------- |
| Üleslaadimine lükatakse tagasi | Failitüüp pole lubatud või fail on liiga suur         | Kasutage MP3/WAV; hoidke failid lühikesed                       |
| Esitamise nupp ei tee midagi   | Nõusolekudokument pole lisatud                        | Lisage allkirjastatud tõend                                     |
| Olek jääb "submitted" juurde   | Ükski keskuse administraator pole veel üle vaadanud   | Paluge keskuse meeskonnal üle vaadata (peatükk 19)              |
| Rejected                       | Kvaliteedi- või nõusolekuprobleem; põhjus on näidatud | Salvestage uuesti vaikses ruumis või asendage nõusolekudokument |

Järgmine: [12. Töötajate kontod](12-users.md)
