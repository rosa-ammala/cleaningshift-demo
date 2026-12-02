<div align="center">
  <h1> Siivousvuorot: äkillisen poissaolon hallinta </h1>

![Angular](https://img.shields.io/badge/Angular-%23DD0031?style=for-the-badge&logo=angular&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-007ACC?style=for-the-badge&logo=typescript&logoColor=white)
![Node.js](https://img.shields.io/badge/Node%20js-339933?style=for-the-badge&logo=nodedotjs&logoColor=white)
![Express.js](https://img.shields.io/badge/Express.js-%23404d59.svg?style=for-the-badge&logo=express&logoColor=white)
![SQLite](https://img.shields.io/badge/SQLite-%2307405e.svg?style=for-the-badge&logo=sqlite&logoColor=white)
![Vitest](https://img.shields.io/badge/Vitest-6E9F18?style=for-the-badge&logo=vitest&logoColor=white)
![Render](https://img.shields.io/badge/Render-46E3B7?style=for-the-badge&logo=render&logoColor=white)
![Claude](https://img.shields.io/badge/Claude-D97757?style=for-the-badge&logo=claude&logoColor=white)

<img src ="docs/screenshot.png" alt="Päivänäkymä ja vaatii toimenpiteitä -lista" width="80%">

</div>

## 💡 Yleiskatsaus

Selaimessa toimiva minidemo kotisiivousyrityksen päivittäiseen työnjohtoon. Kun siivooja sairastuu aamulla, sovellus listaa hänen käyntinsä, ehdottaa jokaiselle sopivimmat korvaajat pisteytettynä ja perusteltuna ja auttaa siirtämään käynnin toiseen päivään, jos korvaajaa ei löydy.

**Järjestelmä ehdottaa, ihminen päättää.**

🔗 **Demo:** [cleaningshift-demo.onrender.com](https://cleaningshift-demo.onrender.com)

> Demo pyörii Renderin ilmaisella palvelimella. Jos sitä ei ole käytetty hetkeen, ensimmäinen avaus voi kestää 30–60 sekuntia, koska palvelin käynnistyy.
> Kaikki demon henkilöt, asiakkaat ja osoitteet ovat kuvitteellisia.

Voit myös ajaa projektin omalla koneellasi [näiden ohjeiden](#-lokaali-käynnistäminen) avulla.

## 🤔 Ratkaistava ongelma

Kun siivooja ilmoittaa aamulla sairastuneensa, työnjohtajan pitää löytää hänen käynneilleen korvaajat nopeasti. Samalla hänen pitää muistaa kerralla monta asiaa:

- kenellä on vapaata kyseisenä aikana
- kuka on samalla tai viereisellä alueella, jotta siirtymät pysyvät kohtuullisina
- kenellä on käynnin vaatimat taidot (esim. ikkunanpesu)
- onko esteitä, kuten siivoojan lemmikkiallergia ja asiakkaan kissa
- onko asiakkaalla käynyt aiemmin tuttu siivooja
- ylittyykö korvaajan työaika

Muistin, puhelujen ja taulukoiden varassa tämä on hidasta ja virhealtista. Sovellus kokoaa tiedot yhteen ja perustelee jokaisen ehdotuksen, mutta päätöksen tekee aina työnjohtaja.

## 👟 Työnkulku

**Pääpolku**
1. Päivänäkymässä näkyvät päivän käynnit siivoojittain aikajanalla.
2. Työnjohtaja merkitsee siivoojan poissaolevaksi yhdeksi tai useammaksi arkipäiväksi.
3. Siivoojan käynnit siirtyvät **Vaatii toimenpiteitä** -listaan.
4. Jokaiselle käynnille näytetään sopivat korvaajat pisteineen ja perusteluineen sekä hylätyt ehdokkaat hylkäyssyineen.
5. Työnjohtaja hyväksyy korvaajan. Muutos tallentuu, näkymä päivittyy ja asiakkaalle luodaan ilmoitusluonnos.

**Poikkeuspolku: korvaajaa ei löydy**
1. Sovellus kertoo, miksi kukaan ei sovi.
2. Työnjohtaja valitsee **Siirrä toiseen päivään**. Sovellus näyttää seuraavat viisi arkipäivää ja suosittelee aikaisinta päivää, jolle löytyy sopiva tekijä.
3. Siirron jälkeen asiakkaalle luodaan ilmoitusluonnos. Viestejä ei oikeasti lähetetä.

## ➕ Pisteytys

**Kovat rajoitteet** hylkäävät ehdokkaan aina. Kaikki syyt kerätään ja näytetään:

- ehdokas on itse poissa
- käynnin vaatima taito puuttuu
- ehdokas on allerginen asiakkaan lemmikille
- käynti on ehdokkaan työajan ulkopuolella
- ehdokkaalla on päällekkäinen käynti
- siirtymäaika edelliseltä tai seuraavalle käynnille ei riitä
- päivän enimmäistyöaika ylittyisi

**Pehmeät tekijät** antavat pisteitä:

| Tekijä | Pisteet |
|---|---|
| Asiakkaalle tuttu siivooja | +3 |
| Sama alue (edellinen käynti tai kotialue) | +2 |
| Viereinen alue | +1 |
| Kevyt päivä (kuormitus enintään 50 %) | +2 |
| Kohtuullinen kuormitus (enintään 80 %) | +1 |

Siirtymäajat arvioidaan postinumeroalueiden perusteella: sama alue 15 min, viereinen alue 25 min, kauempana 40 min.

---

## 🛠️ Teknologiat

| Osa | Teknologiat |
|---|---|
| Frontend | Angular 21, TypeScript, signaalit, standalone-komponentit, SCSS |
| Backend | Node.js 22, Express 5, TypeScript, zod |
| Tietokanta | SQLite (better-sqlite3) |
| Testit | Vitest, supertest, Angularin testityökalut |
| Kehitystyökalut | Claude Code, VS Code, Git |
| Julkaisu | Render (yksi Web Service, joka tarjoaa sekä API:n että Angular-sovelluksen) |

## 🎯 Tärkeimmät valinnat

- **Päivittäinen työnjohto, ei vuorosuunnittelu.** Demo keskittyy yhteen kiireiseen ja toistuvaan tilanteeseen: siivooja sairastuu aamulla ja hänen päivän käynneilleen pitää löytää tekijät.
- **Yksi työnkulku alusta loppuun.** Poissaolon merkintä, orvoksi jääneet käynnit, korvaajaehdotukset ja hyväksyntä.
- **Poikkeustilanteena on se, ettei korvaajaa löydy.** Silloin sovellus kertoo ehdokkaittain, miksi kukaan ei sovi ja tarjoaa käynnin siirtoa toiseen päivään. Asiakkaalle luodaan ilmoitusluonnos.
- **Järjestelmä ehdottaa, ihminen päättää.** Sovellus ei siirrä käyntejä itse. Jokainen ehdotus on perusteltu pisteillä ja hylätyt ehdokkaat näytetään hylkäyssyineen, jotta työnjohtaja voi luottaa ehdotukseen tai poiketa siitä.
- **Säännöt kuvaavat siivoustyön todellisia esteitä:** taidot, lemmikkiallergiat, työajat, siirtymäajat, päivän enimmäistyöaika ja asiakkaalle tuttu siivooja.
- **Demodata on rakennettu kokeilua varten.** Yhden siivoojan poissaolo tuottaa sekä onnistuneen polun että poikkeuspolun.
- **Oma demoympäristö ilman kirjautumista.** Kaikki data on kuvitteellista ja **Palauta demodata** -nappi palauttaa alkutilan, joten demoa voi kokeilla vapaasti.

## ⚙️ Tekniset ratkaisut

- **Pisteytys on erillinen moduuli puhtaita funktioita**, joten ydinlogiikka on testattavissa ilman tietokantaa.
- **Palvelin tarkistaa säännöt uudelleen hyväksynnän yhteydessä** ja palauttaa `409`-vastauksen syineen, jos tilanne on ehtinyt muuttua.
- **Ehdotukset lasketaan aina tietokannan nykytilasta**, joten jo tehdyt sijoitukset otetaan huomioon eikä samaa korvaajaa voi buukata päällekkäin.
- **Yksi julkaistava palvelu:** Express tarjoaa sekä REST-rajapinnan että Angular-sovelluksen ja SQLite-kanta luodaan demodatasta käynnistyksen yhteydessä.

## 📐 Rajaukset

- **Vain päivänäkymä.** Työnjohtaja käsittelee yhtä päivää kerrallaan. Viikko- tai kuukausinäkymää ei ole.
- **Rajallinen data:** 8 siivoojaa, 18 asiakasta ja 7 helsinkiläistä aluetta. Käyntejä on demopäivälle (18) ja kahdelle seuraavalle arkipäivälle (7) ja ne ovat kiinteitä esimerkkikäyntejä eivätkä toistuvista sopimuksista syntyviä.
- **Vain arkipäivät.** Viikonloppuna demo näyttää seuraavan maanantain.
- **Yksi käyttäjärooli:** työnjohtaja. Siivoojan tai asiakkaan näkymää ei ole.
- **Poissaolo on aina kokonaisia arkipäiviä** (1, 2, 3 tai 5).
- **Siirto toiseen päivään** tehdään samaan kellonaikaan ja enintään viiden arkipäivän päähän.
- **Siirtymäajat arvioidaan alueittain:** sama alue 15 min, viereinen 25 min, kauempana 40 min.
- **Taitoja ja lemmikkejä on kaksi kumpaakin:** ikkunanpesu ja suursiivous, kissa ja koira.
- **Ehdotukset lasketaan käynti kerrallaan.** Kaikkien orpojen käyntien yhteistä parasta jakoa ei etsitä.

---

## 📦 Lokaali käynnistäminen

Seuraa näitä ohjeita saadaksesi projektista paikallisen kopion toimintakuntoon.

### 🚀 Vaatimukset

- [Node.js](https://nodejs.org/) **22**
- npm (tulee Node.js:n mukana)
- Git

### 📁 Lataaminen ja käynnistäminen

1. **Lataa projekti**

   ```bash
   git clone https://github.com/rosa-ammala/cleaningshift-demo.git
   cd cleaningshift-demo
   ```

2. **Käynnistä projekti valitsemallasi tavalla**

   A. Kehitystila (suositus koodin tutkimiseen):

   Avaa kaksi terminaalia projektin juureen.

   &nbsp;
   Terminaali 1, backend:
   ```bash
   cd server
   npm ci
   npm run dev
   ```
   Rajapinta käynnistyy osoitteeseen http://localhost:3000. Ensimmäisellä käynnistyskerralla demodata luodaan tiedostoon `server/data/demo.db`.

   &nbsp;
   Terminaali 2, frontend:
   ```bash
   cd client
   npm ci
   npm start
   ```
   Avaa selaimessa http://localhost:4200. Angularin kehityspalvelin ohjaa `/api`-kutsut backendille.

   &nbsp;

   B. Tuotantoversio paikallisesti projektin juuressa:

   ```bash
   npm run build
   npm start
   ```
   Avaa selaimessa http://localhost:3000.

### 🔄 Demodatan palautus

- Paina sovelluksessa **Palauta demodata**, **tai**
- pysäytä palvelin ja poista tiedosto `server/data/demo.db`. Data luodaan uudelleen seuraavassa käynnistyksessä.

Data luodaan uudelleen myös automaattisesti, kun palvelin käynnistyy uutena päivänä.

---

## 🧭 Kokeile näin

1. Paina ensin **Palauta demodata**, jotta näet demon alkutilassa.
2. Merkitse **Aino Laine** poissaolevaksi. Hänen kolme käyntiään siirtyvät **Vaatii toimenpiteitä** -listaan.
3. Valitse **Lindholmin** käynti ja hyväksy ehdotus (Jussi: tuttu asiakas, vapaata aikaa).
4. Valitse **Rantasen** käynti. Korvaajaa ei löydy ja syyt näytetään. Valitse **Siirrä toiseen päivään**.
5. Käsittele lopuksi **Bergin** käynti, jolloin lista tyhjenee.

---

## 🧪 Testaus

Kaikki testit projektin juuressa (vaatii, että riippuvuudet on asennettu):

```bash
npm test
```

Tai erikseen:

```bash
npm test                        # backend kansiossa /server
npm test -- --watch=false       # frontend kansiossa /client
```

**Mitä testataan:**

- **Pisteytys ja säännöt (yksikkötestit):** jokainen kova rajoite, pehmeiden tekijöiden pisteet, "ei sopivaa korvaajaa" -tapaus, aikavälit, alueet ja päivämäärät
- **Skenaariotestit demodatalla:** demon tarina alusta loppuun: oikeat ehdotukset oikeassa järjestyksessä, hyväksyntä, poikkeuspolku ja monen päivän poissaolo
- **API-integraatiotestit (supertest):** endpointit, statuskoodit (400, 404, 409) ja virheviestit
- **Tietokanta:** skeeman rajoitteet ja demodatan johdonmukaisuus
- **Frontend:** API-palvelu, apufunktiot ja keskeiset komponentit

**Ei testattu:** dialogikomponentteja, koska testiympäristö (jsdom) ei tue `showModal()`-metodia, eikä end-to-end-testejä selaimessa ole tehty.

---

## 🤖 Tekoälyn käyttö

Projekti on toteutettu käyttäen apuna [Claude Codea](https://claude.com/claude-code) pariohjelmoijana.

**Claude Coden rooli:**
- ongelman rajauksen ja toteutussuunnitelman ideointi
- koodiehdotukset vaiheittain (backend, frontend, testit) ja niiden perustelut
- virheiden selvittäminen ja korjausehdotukset

**Oma roolini:**
- päätökset ratkaistavasta ongelmasta, rajauksesta, teknologioista ja julkaisualustasta
- jokaisen vaiheen läpikäynti, tiedostojen luonti ja komentojen ajaminen itse
- testien ajaminen ja sovelluksen testaaminen käsin jokaisen vaiheen jälkeen
- ulkoasu ja värimaailma, julkaisu Renderiin ja dokumentaatio
- ehdotusten arviointi: osa hyväksyttiin, osa muutettiin ja osa hylättiin

Etenin vaiheittain niin, että ymmärrän jokaisen osan ja pystyn perustelemaan tehdyt ratkaisut.

---

## 🚧 Jatkokehitys

1. Muutoshistoria (kuka siirsi minkä käynnin ja milloin) ja sijoituksen peruminen
2. Osittainen poissaolo
3. Siirto toiseen kellonaikaan vapaiden aikaikkunoiden perusteella
4. Kirjautuminen, roolit ja siivoojan mobiilinäkymä
5. End-to-end-testit (esim. Playwright)
