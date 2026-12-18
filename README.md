# FAJR

FAJR finns nu som **webbplats** med två sidor som du väljer mellan högst upp:

- **Bönetider**: alla fem bönerna för din stad, påminnelse före och efter varje bön, adhan vid bönetiden (sju inspelningar att välja mellan) och en vanespårare för de fem bönerna.
- **Fajr**: det ursprungliga Fajr-larmet. Du skriver in Fajr-start och Fajr-slut själv eller hämtar dem från din stad, och du följer din Fajr-vana som stjärnor i en månadskalender.

Webbplatsen publiceras på Netlify eller GitHub Pages (se [Publicera på Netlify](#publicera-på-netlify-rekommenderat-fungerar-med-privat-repo)).

Samma kod blir senare en iPhone-app. Fajr-sidan fungerar redan i **Expo Go** på telefonen.

> **Ärligt om läget just nu:** en webbplats kan bara visa notiser och spela adhan **medan fliken är öppen**. I Expo Go är larmen lokala notiser, inte riktiga larm i Klocka-appen. Läs [Kända begränsningar](#8-kända-begränsningar) innan du litar på något av dem en viktig morgon. **Windows-appen** har inte den begränsningen: den larmar i bakgrunden (se [Windows-appen](#windows-appen)).

## Windows-appen

FAJR finns också som **datorapp för Windows**. Den visar samma sidor som webbplatsen, men larmar på riktigt i bakgrunden.

**Installera**

1. Öppna repot på GitHub → **Releases** → **FAJR för Windows (senaste)** och ladda ner `FAJR-Setup-1.0.0.exe`.
2. Dubbelklicka på filen. Appen är inte signerad, så Windows kan visa *Windows skyddade datorn*: välj **Mer information → Kör ändå**.
3. FAJR installeras och startar. En genväg läggs på skrivbordet och i Start-menyn.

**Så fungerar den**

- När du stänger fönstret avslutas inte FAJR. Den ligger kvar vid klockan i systemfältet (pilen ^ längst ner till höger).
- FAJR startar med Windows i bakgrunden. Det går att stänga av i menyn vid klockan (högerklicka på ikonen → *Start with Windows*).
- Vid bönetiden spelas adhan och en Windows-notis visas, även när fönstret är stängt. Påminnelserna är på direkt; ingen knapp behöver tryckas.
- När ett Fajr-larm ringer tas fönstret fram med larmskärmen, och ljudet loopar tills du trycker *Snooze* eller *I'm awake*.
- Menyn vid klockan har också *Stop sound* (stoppar adhan) och *Keep the computer awake for alarms* (hindrar datorn från att somna).
- Inställningar, stad, vanor och egna ljud sparas på datorn och finns kvar efter omstart.

**Begränsningar**

- Datorn måste vara på. I viloläge kan inget ljud spelas; när datorn vaknar räknas larmen om direkt. Slå på *Keep the computer awake for alarms* om du vill vara säker på Fajr.
- Adhan-inspelningarna hämtas från aladhan.com och behöver internet. Fajr-larmens egna ljud och dina egna ljud fungerar utan nät.
- Väljer du *Quit FAJR* i menyn ringer inget förrän du öppnar FAJR igen.

**Bygga själv**

GitHub-jobbet `.github/workflows/desktop.yml` bygger `.exe`-filen på en Windows-dator hos GitHub vid varje push och lägger den under Releases. Lokalt (på Windows):

```bash
npm ci
npm run desktop:start   # provkör appen
npm run desktop:build   # bygger desktop/release/FAJR-Setup-1.0.0.exe
```

Koden för datorappen ligger i `desktop/` (`main.js` = fönster, systemfält, autostart; `preload.js` = bryggan till sidan). Sidan märker att den körs i datorappen via `src/services/desktop/desktop.ts`.

## Larmljud och egna ljud

Fajr-larmet har tio egna ljud (Deep Wake, Gentle Rise, Strong Alarm, Classic, Fajr Bell, Soft Chimes, Sunrise Swell, Digital, Morning Harp, Marimba). De skapas av `scripts/make_sounds.py` och är fria att använda.

Under **Alarm sound → Add your own sound** väljer du en egen ljudfil (MP3, M4A, WAV eller OGG, högst 15 MB). FAJR sparar en egen kopia, så ljudet finns kvar även om originalfilen flyttas. Samma kod (`src/services/sound/customSounds.ts`) används på webben, i Windows-appen och i den framtida telefonappen; bara själva lagringen skiljer sig (`customSoundFiles.web.ts` sparar i webbläsarens/appens databas, `customSoundFiles.ts` sparar i telefonappens mapp med `expo-file-system`). I telefonappen spelas det egna ljudet på larmskärmen; notisen använder telefonens standardljud, eftersom iPhone bara kan använda ljud som följer med appen i notiser.

---

## Innehåll

- [Webbplatsen](#webbplatsen)
- [Windows-appen](#windows-appen)
- [Larmljud och egna ljud](#larmljud-och-egna-ljud)
1. [Vad appen gör](#1-vad-appen-gör)
2. [Tekniker](#2-tekniker)
3. [Installera beroenden](#3-installera-beroenden)
4. [Starta appen](#4-starta-appen)
5. [Ansluta din iPhone](#5-ansluta-din-iphone)
6. [Använda Expo Go](#6-använda-expo-go)
7. [Testa larmen](#7-testa-larmen)
8. [Kända begränsningar](#8-kända-begränsningar)
9. [Starta om projektet](#9-starta-om-projektet)
10. [Felsökning](#10-felsökning)
11. [Uppgradera till AlarmKit i framtiden](#11-uppgradera-till-alarmkit-i-framtiden)
12. [Publicera på App Store i framtiden](#12-publicera-på-app-store-i-framtiden)
13. [Så använder du appen varje dag](#13-så-använder-du-appen-varje-dag)
14. [Projektstruktur och tester](#14-projektstruktur-och-tester)

---

## Webbplatsen

### Två sidor

| Sida | Innehåll |
|---|---|
| Bönetider (`/adhan`) | Nästa bön med nedräkning, dagens sex tider (med soluppgång), en ring att bocka i för varje bön, veckans prickar och antal dagar i rad med alla fem. Under **Påminnelser och adhan** väljer du för varje bön: adhan vid tiden (på/av), påminnelse före (5–60 min) och påminnelse efter (5–60 min), samt vilken adhan som spelas (en för Fajr, en för övriga). |
| Fajr (`/fajr`) | Fajr-larmet som förut. Välj **Skriv in själv** eller **Från min stad**. Med stad används varje dags egen Fajr-tid som start och soluppgången som slut. Under larmet finns Fajr-stjärnorna: en stjärna för varje morgon du bett Fajr, din svit och ditt rekord. |

Exempel: Asr är 13:25. Sätt "före" till 10 min och "efter" till 15 min. Då får du en notis 13:15, adhan 13:25 och en påminnelse 13:40.

### Varifrån tiderna kommer

- **Sverige**: [Islamiska förbundet](https://www.islamiskaforbundet.se/bonetider/), 111 städer. Deras sida kan inte läsas direkt från en webbläsare, så `scripts/fetch-se-times.mjs` hämtar tabellerna och sparar dem som JSON i `public/data/se/`. GitHub Actions kör skriptet den 1:a och 15:e varje månad. Tiderna tillhör Islamiska förbundet och visas med källa.
- **Andra länder**: [Aladhan API](https://aladhan.com/prayer-times-api), gratis och utan nyckel. Du skriver ingenting: välj land i en lista och sedan stad i en lista (med sökruta). Tiderna hämtas med stadens koordinater, och beräkningsmetoden väljs automatiskt efter området (t.ex. Diyanet i Turkiet) om du inte ändrar den.
- **Stadslistan** för andra länder kommer från [GeoNames](https://www.geonames.org/) (CC BY 4.0) via npm-paketet `all-the-cities`. `node scripts/build-world-cities.mjs` bygger `public/data/world/` (245 länder, städer med minst 15 000 invånare). Listan ligger på webbplatsen och är samma för alla användare.

Tiderna sparas i webbläsaren, så en hämtad månad fungerar även utan nät.

### Adhan-ljuden

De sju inspelningarna spelas direkt från Aladhans server (`cdn.aladhan.com/audio/adhans/`), samma som på [aladhan.com/play](https://aladhan.com/play/Stockholm/Sweden): Mishary Rashid Alafasy (tre versioner, varav en från Dubai One TV), Ahmad al-Nafees, Hafiz Mustafa Özcan, Karl Jenkins (*The Armed Man: A Mass for Peace*) och Mansour Al-Zahrani.

> Aladhan säger att ljuden får användas fritt, men inspelningarna kan ha egna rättigheter. **Karl Jenkins version är ett upphovsrättsskyddat verk.** Den går bra att spela på en privat webbplats, men ta bort den eller fråga om lov innan appen läggs ut i App Store.

### Begränsningar på webben

- Notiser och adhan fungerar **bara medan fliken är öppen**. Stäng inte fliken och låt inte datorn somna. Det här löses först i den riktiga appen.
- Webbläsare spelar inte ljud förrän du har tryckt någonstans. Tryck därför på **Tillåt notiser och ljud** varje gång du öppnar sidan.
- På iPhone visar Safari bara webbnotiser om sidan är tillagd på hemskärmen (Dela → Lägg till på hemskärmen).

### Publicera på Netlify (rekommenderat, fungerar med privat repo)

Projektet har en färdig `netlify.toml`, så Netlify vet själv hur sidan byggs.

1. Logga in på [app.netlify.com](https://app.netlify.com) → **Add new project** → **Import an existing project** → **GitHub**.
2. Ge Netlify tillgång till repot **Fajr** (det går även när repot är privat) och välj det.
3. Välj grenen `claude/project-thread-w4r9no`. Rör inte build-fälten; de läses från `netlify.toml`.
4. Tryck **Deploy**. Efter ett par minuter får du en adress som `https://namn.netlify.app` (byt namn under **Site configuration → Change site name**).

Varje push bygger om sidan. GitHub-jobbet `.github/workflows/pages.yml` hämtar nya svenska tider den 1:a och 15:e varje månad och sparar dem i repot, och då bygger Netlify om sidan av sig själv.

Telefonappen hämtar de svenska tiderna från webbplatsen. När du har en Netlify-adress lägger du den i en fil `.env` i projektmappen:

```
EXPO_PUBLIC_SITE_URL=https://namn.netlify.app
```

### GitHub Pages (bara för publikt repo)

Så länge repot är publikt publiceras sidan också på `https://homse00.github.io/Fajr/` (Settings → Pages → Source: GitHub Actions). När repot blir privat hoppar jobbet över publiceringen men fortsätter hämta tider.

Köra lokalt:

```bash
npm run web                          # utvecklingsserver i webbläsaren
node scripts/fetch-se-times.mjs 4    # hämta svenska tider (denna + tre månader framåt)
npx expo export --platform web       # bygg till mappen dist/
```

---

## 1. Vad appen gör

- Du väljer **Fajr start** (t.ex. 03:15), **Fajr end** (t.ex. 05:45) och **Repeat every** (1–30 minuter).
- När du trycker **Start Fajr alarms** schemaläggs larm 03:15, 03:20, 03:25 … 05:45. Med de inställningarna blir det 31 larm.
- **Det första larmet ringer alltid exakt på starttiden.**
- Trycker du START på kvällen gäller larmen nästa morgon. Trycker du mitt i fönstret hoppas redan passerade tider över.
- **Next Fajr** aktiverar bara nästa morgon. **7 mornings** aktiverar sju morgnar i följd, och du gör det manuellt en gång.
- **Snooze** stänger det larm som ringer. Nästa larm i intervallet är redan schemalagt, så inga dubbletter skapas.
- **I'm awake** stoppar ljudet, avbryter resten av morgonens larm, sparar att morgonen är klar och visar *"You're awake. May Allah accept your Fajr."* (på arabiska: *"تقبّل الله فجرك"*). Exempel: vaknar du 04:05 avbryts allt från 04:10 till 05:45.
- **Cancel today's alarms** avbryter morgonens larm utan att markera dem som klara.
- Appen **startar aldrig larm automatiskt**. Den minns dina tider, ditt intervall, ditt ljud och ditt språk, men du måste själv trycka START.
- Fem egna larmljud som du kan förhandslyssna på: Deep Wake, Gentle Rise, Strong Alarm, Classic och Fajr Bell.
- Engelska och arabiska. På arabiska vänds hela layouten (höger till vänster), inte bara texten.

## 2. Tekniker

| Del | Val | Kostnad |
|---|---|---|
| Ramverk | React Native 0.81 + Expo SDK 54 | Gratis |
| Språk | TypeScript, strict-läge | Gratis |
| Navigering | Expo Router 6 | Gratis |
| Larm (nu) | expo-notifications, lokala notiser | Gratis |
| Ljud | expo-audio med egna WAV-filer i appen | Gratis |
| Lagring | AsyncStorage, lokalt på telefonen | Gratis |
| Design | react-native-svg, expo-linear-gradient | Gratis |
| Tester | Jest, jest-expo, React Native Testing Library | Gratis |

Varför SDK 54? Expo Go-appen i App Store stöder bara en SDK-version åt gången, och din Expo Go stöder SDK 54. Ett projekt på en nyare SDK kan inte öppnas i den.

Inget kräver betalning, Apple Developer-konto eller Mac.

## 3. Installera beroenden

Du behöver **Node.js 22 LTS** och **Git** på Windows. Kontrollera i PowerShell:

```powershell
node -v      # ska visa v22.x.x
npm -v       # ska visa 10.x.x
git --version
```

Hämta projektet (första gången):

```powershell
cd $HOME
git clone -b claude/project-thread-w4r9no https://github.com/Homse00/Fajr.git fajr
cd fajr
npm install
```

`npm install` tar 1–3 minuter. Varningar om "deprecated" och "vulnerabilities" kan du ignorera. Kör **inte** `npm audit fix --force`, eftersom det kan installera versioner som inte passar SDK 54.

## 4. Starta appen

```powershell
cd $HOME\fajr
npx expo start
```

Så ska det se ut:

```
› Metro waiting on exp://192.168.1.23:8081
› Scan the QR code above with Expo Go (Android) or the Camera app (iOS)
```

och en QR-kod ovanför. Första gången Windows-brandväggen frågar om Node.js väljer du **Tillåt** för *privata nätverk*.

Låt terminalen vara öppen så länge du använder appen i Expo Go. Stoppa med `Ctrl + C`.

## 5. Ansluta din iPhone

1. Datorn och iPhone ska vara på **samma Wi‑Fi**.
2. Installera **Expo Go** från App Store (gratis). Din version stöder SDK 54.
3. På iPhone: Inställningar → Expo Go → slå på **Lokalt nätverk**.
4. Öppna **Kamera** och rikta den mot QR-koden i terminalen. Tryck på bannern **"Öppna i Expo Go"**.

Fungerar inte Wi‑Fi (t.ex. ett gäst- eller jobbnätverk som blockerar enheter) kan du använda en tunnel genom internet:

```powershell
npx expo start --tunnel
```

Första gången frågar Expo om att installera `@expo/ngrok`. Svara `y`. Det är gratis.

## 6. Använda Expo Go

- **Expo Go är en testapp, inte en installation av FAJR.** FAJR körs *inuti* Expo Go och laddas från din dator. Det finns ingen FAJR-ikon på hemskärmen.
- När datorn är avstängd eller `npx expo start` inte körs kan du inte öppna FAJR på nytt.
- **Notiser som redan är schemalagda ligger kvar i iOS och ringer ändå**, även om datorn är avstängd och Expo Go är stängd. Det betyder att du kan starta larmen på kvällen och sedan stänga av datorn.
- Notiserna visas som kommande från **Expo Go**. Behörigheten för notiser hör också till Expo Go.
- Ändrar du koden laddas appen om automatiskt. Skaka telefonen för att öppna utvecklarmenyn.

## 7. Testa larmen

Gör testerna i den här ordningen. De kräver din iPhone, och jag kan inte göra dem åt dig.

**Test 1: larmskärmen.** Ändrar inga larm.
1. Tryck **Start Fajr alarms** och tillåt notiser när iOS frågar.
2. På skärmen *Fajr alarms active* trycker du **Test the alarm screen**.
3. Kontrollera att ljudet spelas i loop och att **Snooze** och **I'm awake** fungerar. Prova även med ljudlöst-knappen på.
4. Tryck **Cancel today's alarms** när du är klar.

**Test 2: riktiga notiser med appen i bakgrunden.**
1. Sätt **Fajr start** till om 2 minuter, **Fajr end** till om 12 minuter och intervallet till **1 minut**.
2. Tryck **Start Fajr alarms**. Kontrollera att *Next alarm* visar starttiden.
3. Gå till hemskärmen (svep upp) och lås telefonen. **Stäng av ljudlöst läge och Fokus.**
4. Kontrollera att en notis kommer exakt på starttiden och sedan varje minut.
5. Håll fingret på notisen (eller dra den åt vänster → Visa). Tryck **Snooze**. Nästa notis ska komma minuten efter, inte två.
6. Håll fingret på nästa notis och tryck **I'm awake**. Appen öppnas och visar *You're awake.* Inga fler notiser ska komma.

**Test 3: appen öppen hela natten (starkaste läget).**
1. Starta larm som i test 2. Låt FAJR vara öppen och slå på **Keep screen on**.
2. När larmet infaller ska larmskärmen öppnas och ditt valda ljud spelas i loop, även på ljudlöst.

**Test 4: arabiska.** Settings → **العربية**. Kontrollera att texten och layouten vänds och att knapparna hamnar rätt.

Säg till om något av stegen inte beter sig som beskrivet, så felsöker jag det.

## 8. Kända begränsningar

Det här är begränsningar i iOS och Expo Go, inte i koden. De försvinner först med AlarmKit och en egen build (se avsnitt 11).

| Begränsning | Orsak | Vad FAJR gör |
|---|---|---|
| **Ljudlöst läge och Fokus tystar notiserna.** | Vanliga notiser följer ringknappen och Fokus. Att bryta igenom kräver *Critical Alerts*, som Apple bara ger vissa appar, eller AlarmKit. | Visar en varning. Med appen öppen spelar FAJR själv ljud även på ljudlöst. |
| **Varje notis spelar sitt ljud en gång (max 30 s)** och loopar inte. | iOS spelar aldrig notisljud i loop, och tillåter högst 30 sekunder. | Upprepar i stället notisen varje intervall. Ljudfilerna är 16 s. |
| **Expo Go spelar iPhones standardljud för notiser,** inte ditt valda ljud. | Egna notisljud måste ligga inne i själva appen. Expo Go kan inte bära dina filer. | Ditt ljud spelas på larmskärmen och i förhandslyssning. I en egen build används det även för notiser (redan konfigurerat i `app.json`). |
| **Högst 64 väntande notiser per app.** | iOS-gräns. Notiser över gränsen släpps tyst. | FAJR schemalägger högst 60 åt gången och fyller på varje gång du öppnar appen. Du får en varning när det behövs, t.ex. vid 1 minuts intervall (151 larm) eller vid 7 morgnar. |
| **"I'm awake" från notisen öppnar appen.** | Appens kod körs inte säkert i bakgrunden i Expo Go. | Knappen öppnar FAJR, som avbryter resten direkt. **Snooze** behöver inte öppna appen. |
| **Ingen helskärm vid larm när telefonen är låst.** | Bara riktiga systemlarm (AlarmKit) får det. | Larmskärmen visas när appen är öppen eller när du trycker på notisen. |
| **Notiser visas som "Expo Go".** | Appen körs inuti Expo Go. | Inget att göra förrän en egen build. |
| **Kräver datorn för att öppna appen.** | Expo Go laddar koden från din dator. | Redan schemalagda notiser fungerar utan datorn. |

**FAJR i Expo Go är alltså inte likvärdig med ett riktigt larm.** Ha gärna ett vanligt alarm i Klocka-appen som reserv tills AlarmKit-versionen finns.

## 9. Starta om projektet

Vanlig omstart:

```powershell
cd $HOME\fajr
npx expo start
```

Omstart med tömd cache (om något beter sig konstigt efter en ändring):

```powershell
npx expo start --clear
```

Hämta senaste versionen av koden:

```powershell
cd $HOME\fajr
git pull
npm install
npx expo start --clear
```

Helt ny installation av beroenden (raderar bara mappen `node_modules`, inte din kod):

```powershell
Remove-Item -Recurse -Force node_modules
npm install
```

## 10. Felsökning

| Problem | Lösning |
|---|---|
| `Project is incompatible with this version of Expo Go` | Projektet är byggt för SDK 54. Kontrollera i Expo Go → Settings att din Expo Go stöder SDK 54. Uppdatera inte projektet till en annan SDK. |
| Telefonen hittar inte datorn eller laddar för evigt | Samma Wi‑Fi? Lokalt nätverk påslaget för Expo Go? Tillät Node.js i Windows-brandväggen? Prova annars `npx expo start --tunnel`. |
| `'node' is not recognized` | Node.js saknas eller PowerShell öppnades före installationen. Starta ett nytt PowerShell-fönster. |
| Inga notiser kommer | Inställningar → Expo Go → Notiser → Tillåt. Kontrollera att ljudlöst läge och Fokus är av. Kontrollera att *Next alarm* visar rätt tid. |
| "Notifications are turned off" i appen | Tryck **Open Settings** och slå på notiser för Expo Go. |
| Röd felskärm i appen | Ta en skärmbild och skicka den. Prova `npx expo start --clear`. |
| `npm install` ger `ERESOLVE` | Kör `npm install --legacy-peer-deps` och berätta för mig vilket paket som klagade. |
| Port 8081 upptagen | Stäng andra terminaler med Expo, eller kör `npx expo start --port 8082`. |
| Ingen ljuduppspelning vid förhandslyssning | Höj volymen med volymknapparna; ljudlöst läge påverkar inte förhandslyssningen. |

Kontrollera projektet från terminalen:

```powershell
npm run typecheck   # TypeScript
npm test            # alla tester
npx expo-doctor     # Expos egen hälsokontroll (kräver internet)
```

## 11. Uppgradera till AlarmKit i framtiden

AlarmKit är Apples ramverk för riktiga larm, samma sort som Klocka-appen använder.

**Vad AlarmKit ger:** larm som bryter igenom ljudlöst läge och Fokus, helskärmsvisning på låst skärm, inbyggd Stop- och Repeat-knapp, Dynamic Island och visning på Apple Watch.

**Krav:**

| Krav | Detalj |
|---|---|
| iOS-version | **iOS 26 eller senare**. Din iPhone 14 Pro Max kan köra iOS 26. |
| Byggverktyg | Xcode 26 eller senare, och Expo SDK 55 eller nyare rekommenderas. Projektet uppgraderas då från SDK 54. |
| Native-kod | En egen Expo-modul i Swift (`modules/alarmkit`) eller ett färdigt community-paket. |
| Info.plist | Nyckeln `NSAlarmKitUsageDescription` med en förklaring. Utan den kan appen inte schemalägga larm. Sätts via `app.json` → `ios.infoPlist`. |
| Behörighet | `AlarmManager.requestAuthorization()`: användaren måste godkänna larm. |
| Widget extension | Krävs om nedräkning används. Annars kan systemet avbryta larm. |
| Schema | Fast tid eller veckovis upprepning. FAJR schemalägger varje enskild tid i fönstret som ett eget larm. |

**Fungerar inte i Expo Go.** Expo Go kan inte ladda egen native-kod, så AlarmKit kräver en *development build*, alltså din egen version av appen.

**Apple-konto och installationssätt:**

| Sätt | Apple-konto | Mac | Begränsning |
|---|---|---|---|
| `npx expo run:ios --device` | Gratis Apple-ID | **Ja** | Appen slutar fungera efter 7 dagar och måste installeras om. |
| `eas build --profile development` (molnbygge från Windows) | **Betalt** Apple Developer Program (99 USD/år) | Nej | Installation via länk eller QR-kod. Gäller i upp till ett år. |
| TestFlight / App Store | **Betalt** | Nej | Se avsnitt 12. |

Utan Mac och utan betalt konto går det alltså **inte** att installera en egen iOS-build. Därför är AlarmKit en senare fas.

**Bygga med EAS (när du har betalt konto):**

```powershell
npm install -g eas-cli
eas login
eas build:configure
eas device:create          # registrerar din iPhone
eas build --profile development --platform ios
```

EAS Free-planen ger ett begränsat antal gratis molnbyggen per månad, i skrivande stund 15 för iOS.

**Testa på iPhone:** öppna länken från `eas build` på iPhone och installera. Slå på *Utvecklarläge* (Inställningar → Integritet och säkerhet). Kör `npx expo start --dev-client` på datorn.

**Vad som ändras i koden:**
- Arkitekturen är redan förberedd. Allt larm går via gränssnittet `AlarmService` (`src/services/alarm/AlarmService.ts`).
- Lägg till `AlarmKitAlarmService` som implementerar samma gränssnitt med `isNativeAlarm = true`.
- Returnera den i `createAlarmService()` (`src/services/alarm/index.ts`) när iOS ≥ 26 och användaren har godkänt AlarmKit, annars den nuvarande `NotificationAlarmService`.
- Sessionslogiken (`SessionManager`), larmtiderna (`generateAlarmTimes`), skärmarna och testerna behöver inte ändras.
- Ta bort varningarna om ljudlöst läge när `isNativeAlarm` är true.
- 64-gränsen gäller lokala notiser. Kontrollera AlarmKits egna gränser när du implementerar.

Projektet fungerar fortsatt utan AlarmKit.

## 12. Publicera på App Store i framtiden

1. Gå med i **Apple Developer Program** (99 USD/år). Detta är det första som kostar pengar.
2. Implementera gärna AlarmKit först (avsnitt 11).
3. Skapa ikon och startbild i `assets/`, och kontrollera `ios.bundleIdentifier` i `app.json` (`com.homse00.fajr`).
4. Bygg och skicka in:
   ```powershell
   eas build --profile production --platform ios
   eas submit --platform ios
   ```
5. Testa via TestFlight och fyll i App Store Connect (beskrivning, skärmbilder och integritetsuppgifter: appen samlar ingen data).
6. Skicka in för granskning hos Apple.

## 13. Så använder du appen varje dag

**På kvällen:**
1. Starta `npx expo start` på datorn och öppna FAJR i Expo Go.
2. Kontrollera Fajr start och end för morgondagen. Fajr-tiderna ändras några minuter per dag, så justera dem.
3. Tryck **Start Fajr alarms** och kontrollera att *Next alarm* visar rätt tid.
4. Stäng av ljudlöst läge och se till att Fokus/Sov tillåter notiser från Expo Go. Eller låt FAJR vara öppen på laddaren med **Keep screen on** för starkast väckning.
5. Datorn kan nu stängas av. Notiserna är redan schemalagda i telefonen.

**På morgonen:**
- När en notis kommer: håll in den och tryck **I'm awake**, eller **Snooze** om du behöver en stund till.
- Har du valt **7 mornings** gäller larmen sju morgnar. Kontrollera ändå tiderna eftersom Fajr flyttar sig, och öppna appen minst en gång per dag så att FAJR kan fylla på larm (64-gränsen).

## 14. Projektstruktur och tester

```
src/
  app/            Skärmar (Expo Router): adhan, fajr, reminders, location, active, ringing, done, sounds, settings
  components/     Återanvändbara UI-delar: T, Button, Card, TimeCard, HorizonTimeline …
  features/
    alarm/        Ren larmlogik: generateAlarmTimes, planSession
    session/      SessionManager (larmsession) och FajrProvider (appens tillstånd)
    prayer/       PrayerProvider: plats, bönetider, påminnelser, vanor
    adhan/        Planering av påminnelser före/vid/efter
    habits/       Vanespårare, sviter och stjärnkalender
  services/
    alarm/        AlarmService-gränssnittet + NotificationAlarmService
    sound/        Uppspelning av larmljud och adhan
    prayerTimes/  Islamiska förbundet (JSON) och Aladhan API
    notify/       Webbnotiser och schemaläggning av påminnelser
  storage/        AsyncStorage: inställningar, session, historik
  i18n/           en.json, ar.json, översättning och RTL
  constants/      Tema, ljud, gränser, standardvärden
  types/          Gemensamma typer
  utils/          Tid och klocka
  __tests__/      Röktester av hela appen
assets/sounds/    Fem egna larmljud (16 s, WAV)
scripts/          make_sounds.py (ljuden), fetch-se-times.mjs (svenska bönetider)
public/data/se/   Islamiska förbundets tider som JSON
```

**Tester** (`npm test`):
- `generateAlarmTimes`: 03:15–05:45 var 5:e minut (31 larm), 1 och 10 minuters intervall, start = slut, ogiltiga intervall, passerade tider, dubbletter, datumbyte och sommartid (vår och höst, Europe/Stockholm).
- `planSession`: kväll, mitt i fönstret, efter fönstret, 7 morgnar och 64-gränsen.
- `SessionManager`: inga dubbletter, I'm awake 04:05 avbryter 04:10–05:45, veckoläge, snooze och påfyllning.
- Bönetider: tolkning av Aladhan och Islamiska förbundet (riktig data, Stockholm december 2026).
- Påminnelser: Asr 13:25 med 10 min före och 15 min efter ger 13:15, 13:25 och 13:40; passerade tider hoppas över.
- Vanor: bocka i/ur, svit (även när dagens bön inte är bockad än), rekord, månadskalender.
- Röktester av hela appen: Bönetider-sidan (välj stad, dagens tider, bocka i en bön), Fajr-sidan, START schemalägger 31 notiser från 03:15, larmskärmen → I'm awake → klar-skärmen, samt arabiska med RTL.

**Ljuden** är skapade för FAJR med `scripts/make_sounds.py` och är fria att använda.
