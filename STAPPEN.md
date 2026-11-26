# Casusmatrix op Netlify

Na deze stappen staat de casusmatrix op je eigen Netlify-adres. Bezoekers zien de casussen. Beheerders klikken op **Beheerder**, loggen in met het wachtwoord en kunnen dan direct casussen toevoegen, bewerken en verwijderen, pdf's uploaden en de skills downloaden. Reken op ongeveer 20 minuten. Je hebt een gratis GitHub-account en een gratis Netlify-account nodig.

## Wat er in deze map zit

| Onderdeel | Waarvoor |
| --- | --- |
| `public/index.html` | De pagina |
| `public/pdfs/` | De 15 opdracht-pdf's |
| `netlify/functions/api.mjs` | De server: controleert het wachtwoord en slaat wijzigingen op |
| `netlify/lib/data.mjs` | De beginvulling (15 casussen) en de skill-bestanden |
| `netlify.toml`, `package.json` | Instellingen voor Netlify |

## 1. Op GitHub zetten
1. Log in op github.com en maak een nieuwe repository aan, bijvoorbeeld `casusmatrix`. Kies **Private**.
2. Klik op **uploading an existing file**.
3. Pak de zip uit en sleep de **inhoud** van de map `site` erin. Dat zijn de mappen `public` en `netlify` en de losse bestanden. Sleep dus niet de map `site` zelf.
4. Klik op **Commit changes**.

## 2. Aan Netlify koppelen
1. Log in op netlify.com en kies **Add new site > Import an existing project > GitHub**.
2. Geef Netlify toegang tot de repository `casusmatrix` en kies die.
3. Laat de instellingen staan zoals Netlify ze voorstelt (die komen uit `netlify.toml`) en klik op **Deploy**.

## 3. Het wachtwoord instellen
1. Ga in Netlify naar **Site configuration > Environment variables > Add a variable**.
2. Naam `ADMIN_PASSWORD`, waarde: het wachtwoord dat beheerders gebruiken. Zet het wachtwoord nooit in een bestand in de repository: Netlify blokkeert de deploy dan.
3. Aanbevolen: voeg ook `SESSION_SECRET` toe met een lange willekeurige reeks tekens.
4. Ga naar **Deploys > Trigger deploy > Deploy site**, zodat de nieuwe instellingen actief worden.

Het wachtwoord staat alleen in Netlify, niet in de code. Wil je het later wijzigen, pas dan de variabele aan en deploy opnieuw. Wie nog was ingelogd, wordt dan uitgelogd.

## 4. Testen
1. Open het adres van je site, zoals `jouwnaam.netlify.app`. Je ziet 15 casussen.
2. Klik op **Beheerder**, log in en wijzig iets kleins. Herlaad de pagina: de wijziging blijft staan.
3. Upload eens een pdf bij een casus en open hem daarna.

Een eigen adres, bijvoorbeeld `casussen.technologyspace.nl`, stel je in bij **Domain management**.

## Goed om te weten
- **Waar staan wijzigingen?** In de opslag van Netlify (Netlify Blobs), niet in GitHub. Een nieuwe deploy wist ze dus niet.
- **Pdf's** mogen maximaal 6 MB groot zijn.
- **Inloggen** blijft 12 uur geldig, of tot je het tabblad sluit.
- **De skill-bestanden** zijn alleen na inloggen te downloaden.
- **Kosten:** voor dit gebruik ruim binnen het gratis abonnement van Netlify.
- Overleg met Zuyd-IT of je de site mag publiceren en of er regels zijn voor externe diensten. Er staan geen persoonsgegevens in.
