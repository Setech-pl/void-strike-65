[English](enemies.md) · **Polski**

# Przeciwnicy

Wszystko, co strzela do Ciebie w Void Strike 65, tak jak gra się w wydaniu
**v0.3.0**, czyli w poziomie 1 zakończonym bossem. Liczby pochodzą z kodu i
danych gry. Obrazy to klatki samej gry, nagrane w Atari800 (PAL), powiększone
i pokazane przez filtr ekranu kineskopowego. Nic nie jest dorysowane.

Przeciwnicy dzielą się na dwie klasy:

- **Ciężkie** okręty rysują sprzętowe duszki Atari. Przylatują parami i
  zostają, dopóki ich nie zniszczysz.
- **Lekkie** myśliwce są rysowane znakami. Lecą swoją trasą i odlatują, więc
  ich zestrzeliwanie to wybór między punktami a bezpieczeństwem.

Poziom trudności wybierasz w menu: **ROOKIE**, **PILOT** albo **ACE**. Tam,
gdzie liczba niżej ma trzy wartości, dotyczą one tych trzech poziomów w tej
kolejności. Przeciwnik zachowuje podaną wytrzymałość, chyba że opis odmiany
podaje trzy wartości; trudność zmienia też to, jak często strzela.

<img src="media/badges/wkrotce.svg" height="16" alt="WKRÓTCE"> oznacza to, co
jest już zbudowane, ale nie weszło do v0.3.0. Przyjdzie razem z kampanią.

Bossowie mają [własną stronę](bosses.pl.md).

| Przeciwnik | Klasa | Trafień do zniszczenia | Punkty | Broń | Gdzie na poziomie 1 |
| --- | --- | ---: | ---: | --- | --- |
| [Raider](#raider) | Ciężki | 1 | 10 | serie impulsów | pierwszy sektor, po przelocie korytarzem |
| [Bomber](#bomber) | Ciężki | 4 | 50 | pociski | pierwszy sektor, po przelocie korytarzem |
| [Wingman](#wingman) | Lekki | 1 | 5 | pojedynczy impuls | eskorta Raiderów, rój |
| [Interceptor](#interceptor) | Lekki | 3 | 15 | strzał laserowy | rój, z Raiderami, eskorta bossa |
| [Lockbolt](#lockbolt) | Lekki | 2 | 20 | strzał laserowy | rój na poziomach 2, 3 i 7 |
| [Scuttle](#scuttle) | Lekki | 2 | 20 | pojedynczy impuls | rój na poziomach 3, 4 i 6 |
| [Spire](#spire) | Lekki | 2 | 20 | dwa impulsy | rój na poziomach 4, 5 i 7 |
| [Shutter](#shutter) | Lekki | 2 | 25 | jeden impuls | rój na poziomie 5 |
| [Bracket](#bracket) | Lekki | 1 | 20 | dwa impulsy, obok Ciebie | rój na poziomie 6 |
| [Barb Mine](#barb-mine) | Lekki | 2 | 20 | pojedynczy impuls | rój na poziomach 7 i 10 |
| [Sever](#sever) | Lekki | 2 | 25 | strzał laserowy | rój na poziomach 8 i 11 |
| [Harpoon](#harpoon) | Lekki | 2 | 15 | brak - nurkuje w Twoją kolumnę | rój na poziomie 9 |
| [Rail Jack](#rail-jack) | Lekki | 2 | 20 | dwa impulsy | rój na poziomie 10 |
| [Sledge](#sledge) | Lekki | 1 | 20 | brak - zamiata rząd | rój na poziomie 12 |

Każdy wrogi strzał zabiera Ci jedną dziesiątą kadłuba. Wlecenie w ciężkiego
przeciwnika zabiera cały kadłub, otarcie o lekkiego 3 / 5 / 7 dziesiątych na
ROOKIE / PILOT / ACE. Ani jedno, ani drugie nie szkodzi, gdy działa tarcza
(Shield) albo jeszcze pulsujesz szarością po odrodzeniu.

**Kolory swoich i wrogów.** Twoja strona jest niebiesko-biała: Twój statek,
sojuszniczy kadłub okrętu liniowego i gwiazdy, a Twoje strzały są błękitne.
Żaden przeciwnik nie nosi niebieskiego. Każdy przeciwnik oprócz Bombera nosi
kolor swojego regionu: różowoczerwony na poziomach 1–3 (region Breakera),
fioletowy na 4–6 (Cytadela), purpurowy na 7–9 (Kręgosłup) i rdzawy na 10–12
(Bastion). Dotyczy to Raiderów, lekkich myśliwców, wrogiego kadłuba okrętu
liniowego i wrogich strzałów. Biel jest tylko Twoja: na poziomach z białym
albo szarym wyróżnieniem (1, 4, 7, 9, 10 i 12) żaden przeciwnik nie ma bieli
ani szarości - jego jasne detale (końcówki skrzydeł, kabiny) mają tam kolor
regionu - a na pozostałych poziomach mają blady, ciepły odcień wyróżnienia.
Wrogie strzały, Interceptor i szczątki nie mają jasnych części na żadnym
poziomie, podobnie iskry i odłamki zestrzelonego przeciwnika: rozpryskują się
w jego własnym kolorze.
Bomber ma w każdym regionie własny kolor (niżej). Obrazy na tej
stronie pochodzą sprzed tych kolorów: lekkie myśliwce mają na nich jeszcze
stalowoniebieskie części, a Bomber jest zielony.

---

## Ciężkie

### Raider

<img src="media/enemies/raider.png" width="480" alt="Raider: ciemnoczerwony myśliwiec o skośnych skrzydłach, powiększony z klatki gry">

Podstawowy wrogi myśliwiec, latający parą.

Na poziomie 2 pojawia się też opancerzona odmiana: szersze skrzydła osłonięte
płytami, kolor regionu, 2 /2 /3 trafienia do zniszczenia,
zaplanowany postój strzelecki i unik w bok po trafieniu, które przeżyje.
Szturmowe Raidery zachowują dawną sylwetkę i giną od jednego trafienia.
Obie odmiany mają tę samą broń, punktację i sposób rysowania.
Opancerzona odmiana traci widoczny fragment jednego skrzydła przy 2 i 1 HP; Raider zaczynający z
2 HP po pierwszym przeżytym trafieniu od razu pokazuje ostatni wygląd uszkodzeń.

- **Trafień do zniszczenia:** 1. **Punkty:** 10.
- **Broń:** para ma wspólny rytm strzałów. Wystrzeliwuje pięć impulsów co 15
  klatek, potem robi przerwę 60 / 50 / 40 klatek (1,2 / 1,0 / 0,8 s). Strzał
  spada dwie linie na klatkę i leci dalej także po zniszczeniu swojego Raidera.
- **Ruch:** oba wlatują zza górnej krawędzi ekranu i schodzą na swoje
  miejsca. Potem ścigają Cię w poziomie czytelnym zygzakiem, z prędkością 80%
  Twojej maksymalnej. Każdy skręca według własnego zegara, więc para nigdy
  nie jest swoim lustrzanym odbiciem.
- **Zderzenie:** zabiera cały kadłub; Raider dostaje jedno trafienie.
- **Gdzie:** pierwszy sektor poziomu 1 (cztery pary, każda z Wingmanem). Po
  przelocie korytarzem: para z Interceptorem i ostatnia para sama, przed
  bossem.
- **Co daje:** Raider zestrzelony Twoim strzałem liczy się do następnej
  kapsuły z ulepszeniem.

### Bomber

<img src="media/enemies/bomber.png" width="480" alt="Bomber: katamaran, dwa kadłuby połączone mostkiem (obraz w dawnej zieleni)">

<img src="media/enemies/bomber-attack-run.gif" width="640" alt="Sześć sekund poziomu 1: para Bomberów przeczesuje swoje pasy, hamuje i wystrzeliwuje pociski">

Ciężki bombowiec o sylwetce katamaranu (dwa kadłuby, jeden mostek), więc nigdy
nie wygląda jak duży Raider. Każdy region daje mu własny kolor, nigdy ten,
który noszą jego Raidery i lekkie myśliwce: fioletowo-purpurowy na poziomach
1–3, ciemnoamarantowy na 4–6, ciemnofioletowy na 7–9 i amarantowy na 10–12.

- **Trafień do zniszczenia:** 4 / 4 / 5. Przy 2 HP kadłub ciemnieje; przy
  1 HP staje się pomarańczowoczerwony. Błyska przy przeżytym trafieniu
  i traci widoczny fragment jednego boku przy 2 i 1 HP.
- **Punkty:** 50.
- **Broń:** nalot. Bomber zatrzymuje się, jego kadłub rozjaśnia się na 20
  klatek, gdy celuje, a potem wystrzeliwuje dwa pociski co 8 klatek z tego
  samego miejsca. Przeładowanie przed następnym nalotem trwa 64 / 52 / 40
  klatek. Pocisk spada jedną linię na klatkę, o połowę wolniej niż impuls.
- **Ruch:** każdy z pary przeczesuje własny pas, jeden po lewej, drugi po
  prawej. Zawraca na brzegu pasa albo po pół sekundy do sekundy i opada o
  jedną linię co drugą klatkę.
- **Przed przelotem korytarzem:** przestaje strzelać i odlatuje w bok ku
  bliższej krawędzi ekranu, średnio trzy piksele rastra na klatkę. Znika,
  gdy cały opuści ekran. Podczas odlotu nadal możesz go uszkodzić lub zniszczyć.
- **Zderzenie:** zabiera cały kadłub.
- **Gdzie:** pierwszy sektor poziomu 1 (cztery pary) i jedna para po
  przelocie korytarzem.
- **Co daje:** Bomber zestrzelony Twoim strzałem liczy się do następnej
  kapsuły.

---

## Lekkie

### Wingman

<img src="media/enemies/wingman.png" width="360" alt="Wingman: mały czerwony myśliwiec w kształcie litery V">

Mały myśliwiec eskorty.

- **Trafień do zniszczenia:** 1. **Punkty:** 5.
- **Broń:** jeden impuls co 96 / 80 / 64 klatki, i tylko wtedy, gdy jest w
  całości na ekranie.
- **Ruch:** jako eskorta trzyma się na środku nad swoim Raiderem i podąża za
  nim. Jeśli jego Raider zostanie zniszczony albo gdy leci w kolumnie roju,
  opada prosto w dół i opuszcza ekran.
- **Zderzenie:** zabiera 3 / 5 / 7 dziesiątych kadłuba na ROOKIE / PILOT / ACE.
- **Gdzie:** eskortuje pary Raiderów w pierwszym sektorze poziomu 1 i leci w
  dwóch kolumnach po trzy w roju po przelocie korytarzem.
- **Co daje:** nic. Lekkie myśliwce nigdy nie liczą się do kapsuły.

### Interceptor

<img src="media/enemies/interceptor.png" width="360" alt="Interceptor: mały myśliwiec w kształcie X (obraz z dawnymi stalowymi ramionami)">

Najszybsza rzecz na ekranie i jedyny przeciwnik, który lata w górę. Nie
taranuje Cię: zawisa nad Tobą i strzela w dół. To pełny X w kolorze
regionu.

- **Trafień do zniszczenia:** 3. Gdy przeżyje trafienie, na chwilę błyska.
- **Punkty:** 15.
- **Broń:** cienki strzał laserowy, prosto w dół i tylko wtedy, gdy jest w
  Twojej kolumnie. Między strzałami czeka 40 / 31 / 20 klatek, co daje jeden,
  dwa albo trzy strzały na jedno podejście.
- **Ruch:**
  - Nurkuje cztery linie na klatkę, aż znajdzie się siedem rzędów nad Tobą,
    potem zawisa i podąża w bok za środkiem Twojego statku.
  - Jeśli podlecisz bliżej niż na sześć rzędów, cofa się w górę.
  - Dopóki Twój strzał przecina jego kolumnę, nie przesuwa się w bok: stoi i
    strzela.
  - Po 64 klatkach (ok. 1,3 s) zawisu odlatuje w górę, za ekran, trzy linie na
    klatkę. To wolniej niż Twoje strzały, więc da się go dopaść w każdej fazie
    lotu.
  - W niektórych falach wznosi się tylko pod górną krawędź ekranu, zawisa tam
    i nurkuje z powrotem na kolejne podejście. Na poziomie 1 robi to dwa razy,
    zanim odleci.
- **Zderzenie:** zabiera 3 / 5 / 7 dziesiątych kadłuba na ROOKIE / PILOT / ACE.
- **Gdzie:** trzy w roju po przelocie korytarzem, ustawiające się jeden nad
  drugim co dwa rzędy. Jeden leci z następną parą Raiderów. Podczas walki z
  bossem są [eskortą bossa](#eskorta-bossa).
- **Co daje:** nic.

### Lockbolt <img src="media/badges/wkrotce.svg" height="18" alt="WKRÓTCE">

Strzelec torów Łamacza Blokady (Blockade Breaker), pierwszy przeciwnik
własnego regionu. Pojawia się po raz pierwszy na poziomie 2; na poziomie 1 są
tylko zwykli przeciwnicy. To kusza w kolorze regionu: jedna prosta belka
na całą szerokość z jasnymi końcówkami, jasny celownik i długie łoże
skierowane w dół z jasnym wylotem lufy. Jest jedynym lekkim myśliwcem ze
skrzydłami w postaci prostej belki. Nie goni Cię. Wybiera tor,
ostrzega i strzela wzdłuż niego raz.

- **Trafień do zniszczenia:** 2. Gdy przeżyje trafienie, będąc uzbrojony,
  jego skrzydła rozpadają się na jedną klatkę na odłamki, a oba zęby
  zostają, więc jego ostrzeżenie nigdy nie znika; w innych chwilach błyska
  jak każdy lekki myśliwiec.
- **Punkty:** 20.
- **Broń:** jeden cienki strzał laserowy, prosto w dół jego toru - ten sam,
  co u Interceptora, jedna dziesiąta kadłuba.
- **Ruch:**
  - Wlatuje z góry po jednej stronie, zsuwając się w bok na swój tor, i
    mocno hamuje tuż przed zatrzymaniem: trzy linie na klatkę, potem jedna.
  - Na torze stoi w miejscu i się uzbraja. Prosta belka rozchyla się w
    szerokie widły, a łoże rozdziela się na dwa zęby z ciemną szczeliną
    pośrodku. Przez 48 / 40 / 32 klatki (ok. 1,0 / 0,8 / 0,6 s) na ROOKIE /
    PILOT / ACE końce jego skrzydeł opadają i unoszą się, a oba zęby
    zostają; przez ostatnie 8 klatek trzyma otwarte widły. Jasna lufa
    wskazuje dokładnie kolumnę, którą poleci strzał.
  - Potem strzela, stoi jeszcze 28 klatek (ok. 0,6 s) i odlatuje ukośnie w
    górę, z powrotem na swoją stronę.
  - Przylatują parami, jeden z lewej i jeden z prawej, nigdy dwa naraz.
- **Jak go pokonać:** zejdź z jego kolumny, gdy porusza skrzydłami, i wróć, gdy strzał przeleci - albo zostań pod nim i strzel
  pierwszy: zwykłe działko zdąży trafić w trakcie ostrzeżenia albo gdy stoi
  po strzale.
- **Zderzenie:** zabiera 3 / 5 / 7 dziesiątych kadłuba na ROOKIE / PILOT /
  ACE, jak każdy lekki myśliwiec.
- **Gdzie:** raz na poziom na poziomach 2, 3 i 7, w roju, zamiast fali
  Interceptorów: na poziomach 2 i 7 w pierwszym roju, na poziomie 3 po
  przelocie korytarzem. Na poziomie 7, którego wyróżnienie jest białe,
  rysowany jest tylko kolorem regionu.
- **Co daje:** nic.

### Scuttle <img src="media/badges/wkrotce.svg" height="18" alt="WKRÓTCE">

Statek zaopatrzeniowy Łamacza Blokady (Blockade Breaker), drugi przeciwnik
własnego regionu. Pojawia się po raz pierwszy na poziomie 3 i wraca na
poziomach 4 i 6. To mały katamaran: dwa kadłuby w kolorze regionu połączone
mostkiem, z pustym środkiem i jasnymi dyszami. Jest jedynym lekkim myśliwcem
ze szczeliną przez środek. (Na poziomie 4, którego wyróżnienie jest białe,
rysowany jest tylko kolorem regionu - wróg nigdy nie nosi Twojej bieli.)
Zanurkuje, strzeli raz i się wycofa.

- **Trafień do zniszczenia:** 2. Gdy przeżyje trafienie, błyska. Gdy jest
  uzbrojony, błysk zachowuje uzbrojony kształt - przez jedną klatkę rozbłyskują
  barki, a lanca i szpony zostają - więc jego ostrzeżenie nigdy nie znika.
- **Punkty:** 20.
- **Broń:** jeden impuls, ten sam co u Wingmana - jedna dziesiąta kadłuba.
- **Ruch:**
  - Nurkuje ukośnie z góry po jednej stronie, dwie linie na klatkę, i
    zatrzymuje się tuż przed swoim torem.
  - Potem zawisa i się uzbraja, a całe jego ciało się odwraca: szerokie
    kadłuby obracają się do przodu w trzy długie zęby - dwa szpony i jasną
    lancę pośrodku - sięgające jego najniższej linii, a u góry zostaje tylko
    wąski grzbiet. W spoczynku ciężki u góry, uzbrojony - u dołu. Przez
    48 / 40 / 32 klatki (ok. 1,0 / 0,8 / 0,6 s) na ROOKIE / PILOT / ACE szpony
    zaciskają się i rozchylają, a wylot lancy rozbłyskuje, gdy przesuwa się o
    ostatnie dwie komórki na swój tor; przez ostatnie 8 klatek stoi w pełni
    uzbrojony.
  - Potem strzela prosto w dół i od razu cofa się w stronę krawędzi, z której
    przyleciał: jedną linię na klatkę, przesuwając się w bok tylko o jedną
    komórkę co czwartą klatkę, więc wznosząc się ku górnej krawędzi, zostaje
    blisko swojego toru.
  - Przylatują parami, jeden z lewej i jeden z prawej, nigdy dwa naraz.
- **Jak go pokonać:** zejdź z jego kolumny, gdy jest uzbrojony - albo ustaw
  się pod nim i strzelaj: zwykłe działko zdąży trafić dwa razy, gdy wisi, a
  powolny, stromy odwrót to moment, by go ukarać.
- **Zderzenie:** zabiera 3 / 5 / 7 dziesiątych kadłuba na ROOKIE / PILOT /
  ACE, jak każdy lekki myśliwiec.
- **Gdzie:** raz na poziom, w roju: na poziomie 3 w pierwszym roju (zamiast
  Interceptorów z pętlą), na poziomie 4 w drugim roju (zamiast Interceptorów z
  hakiem), na poziomie 6 po przelocie korytarzem (zamiast Interceptorów
  wyłamujących się).
- **Co daje:** nic.

### Spire <img src="media/badges/wkrotce.svg" height="18" alt="WKRÓTCE">

Wieżyczka torów Pustej Cytadeli (Void Citadel), pierwszy przeciwnik
własnego regionu Cytadeli. Pojawia się po raz pierwszy na poziomie 4 i wraca
na poziomach 5 i 7; na poziomie 7 wraca też Lockbolt. W spoczynku to mała wieża:
wąski maszt z jasnym szczytem na szerokiej, rozdzielonej podstawie - jedyny
lekki myśliwiec wyższy niż szerszy, z ciężarem na dole. (Na poziomach 4 i 7,
których wyróżnienie jest białe, rysowany jest tylko kolorem regionu.)
Odbiera Ci tor na dwa strzały.

- **Trafień do zniszczenia:** 2. Gdy przeżyje trafienie, będąc uzbrojony,
  jego soczewka rozpada się na jedną klatkę na cztery odłamki, a igła zostaje,
  więc jego ostrzeżenie nigdy nie znika; w innych chwilach błyska jak każdy
  lekki myśliwiec.
- **Punkty:** 20.
- **Broń:** dwa impulsy, ten sam strzał co u Wingmana, wzdłuż tego samego
  toru - każdy zabiera jedną dziesiątą kadłuba.
- **Ruch:**
  - Wlatuje z góry po drugiej stronie środka i zsuwa się ukośnie przez
    środek ekranu, dwie linie na klatkę, na swój tor kilka komórek od
    środka - jedyny przeciwnik regionu, który w drodze na tor przecina
    środek.
  - Na torze osiada i się uzbraja: wieża składa się w otwartą soczewkę z
    jasną igłą przez środek, sięgającą jego najniższej linii - to kolumna, w
    którą zaraz strzeli. Przez 48 / 40 / 32 klatki (ok. 1,0 / 0,8 / 0,6 s) na
    ROOKIE / PILOT / ACE obrys soczewki pulsuje - gruby, potem znów cienki -
    a igła i jej czubek zostają dokładnie na miejscu, więc wskazany tor nigdy
    nie znika; przez ostatnie 8 klatek trzyma soczewkę otwartą.
  - Strzela jednym impulsem, na chwilę pokazuje wieżę, znów otwiera
    soczewkę na tyle samo co przy pierwszym ostrzeżeniu - 48 / 40 / 32
    klatki - i strzela drugim impulsem wzdłuż tego samego toru.
  - Potem wznosi się prosto w górę ze swojego toru.
  - Przylatują parami, najpierw po prawej, potem po lewej, nigdy dwa naraz.
- **Jak go pokonać:** trzymaj się z dala od jego toru, aż przeleci drugi
  impuls - albo podejdź z boku, ustaw się pod nim i strzelaj: stoi w
  miejscu ponad sekundę, dość, by zwykłe działko trafiło dwa razy.
- **Zderzenie:** zabiera 3 / 5 / 7 dziesiątych kadłuba na ROOKIE / PILOT /
  ACE, jak każdy lekki myśliwiec.
- **Gdzie:** raz na poziom, w roju, zamiast fali Wingmanów: na poziomie 4 po
  przelocie korytarzem, tuż przed bossem; na poziomach 5 i 7 w drugim roju.
- **Co daje:** nic.

### Shutter <img src="media/badges/wkrotce.svg" height="18" alt="WKRÓTCE">

Wartownik Pustej Cytadeli (Void Citadel) za pancerną przesłoną, drugi
przeciwnik własnego regionu Cytadeli i pierwszy z tarczą. Pojawia się na
poziomie 5. Zamknięty to trzy poziome listwy między czterema narożnymi
klamrami - jedyny lekki myśliwiec narysowany jako osobne belki - tylko w
kolorze regionu; otwarta soczewka ma kolor wyróżnienia poziomu. Póki jest
zamknięty, Twoje strzały nie mogą go zranić; otwiera się tylko po to, by
strzelić.

- **Trafień do zniszczenia:** 2, i tylko gdy jest otwarty. Strzał w zamknięte
  listwy zostaje zablokowany: znika w iskrze na trafionej dolnej listwie -
  listwy zostają zamknięte, w kolorze regionu - ale Shutter nie traci
  wytrzymałości, a strzał liczy się jako pudło w Twojej celności. Iskra nigdy
  nie przechodzi na otwartą soczewkę: gdy tylko się otworzy, widzisz czystą
  soczewkę. Gdy przeżyje
  trafienie, będąc otwarty, jego soczewka pęka na jedną klatkę na odłamki, a
  obudowa zostaje otwarta, więc widać, że trafienie weszło.
- **Punkty:** 25.
- **Broń:** jeden impuls, ten sam strzał co u Wingmana, prosto wzdłuż jego
  toru - zabiera jedną dziesiątą kadłuba.
- **Ruch:**
  - Wlatuje zamknięty z góry, dwie linie na klatkę, co czwartą klatkę robiąc
    krok o jedną komórkę w stronę toru - przez środek, na tor po drugiej
    stronie - a gdy dojdzie do swojego rzędu, kroczy dalej bokiem wzdłuż
    niego, aż stanie na torze: około sekundy zamkniętych, rozważnych kroków.
  - Na torze hamuje i się otwiera: listwy składają się w kwadratową obudowę,
    którą wypełnia jasna soczewka. To jest ostrzeżenie. Przez 48 / 40 / 32
    klatki (ok. 1,0 / 0,8 / 0,6 s) na ROOKIE / PILOT / ACE soczewka pęcznieje,
    wypełniając obudowę, i znów się kurczy - jej środek świeci przez cały
    czas - a przez ostatnie 8 klatek trzyma ją otwartą.
  - Strzela jednym impulsem wzdłuż toru i zostaje otwarty jeszcze przez 48
    klatek (ok. 1 s).
  - Potem się zamyka i wylatuje górą, dryfując z powrotem w stronę, z której
    przyleciał.
  - Przylatują parami, najpierw po prawej, potem po lewej, nigdy dwa naraz.
- **Jak go pokonać:** nie marnuj strzałów na zamknięte listwy. Poczekaj, aż
  stanie, wsuń się pod niego, gdy się otwiera, i strzelaj - otwarte okno
  (ostrzeżenie, strzał i chwila po nim, ok. 1,6-2 s) wystarcza na dwa
  trafienia zwykłego działka, a jedno trafienie Spread wystarczy. Zejdź z jego
  toru przed impulsem albo go przyjmij.
- **Zderzenie:** zabiera 3 / 5 / 7 dziesiątych kadłuba na ROOKIE / PILOT /
  ACE, jak każdy lekki myśliwiec. Tarcza nie chroni przed taranowaniem.
- **Gdzie:** poziom 5, w roju po przelocie korytarzem, w drodze do bossa,
  zamiast Interceptorów breach-recoil (po drugim roju ze Spire'em).
- **Co daje:** nic.

### Bracket <img src="media/badges/wkrotce.svg" height="18" alt="WKRÓTCE">

Flankowy emiter Pustej Cytadeli (Void Citadel), trzeci przeciwnik własnego
regionu Cytadeli. Pojawia się na poziomie 6. W spoczynku to klamra: dwie
szczęki rozchylone u góry, połączone
na dole mostkiem i stępką, z otwartym wcięciem między nimi - jedyny lekki
myśliwiec otwarty u góry i zamknięty u dołu. Nigdy nie strzela w linię
Twojego działka: strzela w końcówki Twoich skrzydeł, po jednej z każdej
strony.

- **Trafień do zniszczenia:** 1 - jest kruchy, ale nigdy nie czeka tam, gdzie
  celuje Twoje działko.
- **Punkty:** 20.
- **Broń:** dwa impulsy, ten sam strzał co u Wingmana, prosto w dół -
  zabierają po jednej dziesiątej kadłuba.
- **Ruch:**
  - Opada na szynę tuż pod górną krawędzią ekranu przy jednym z boków i
    sunie wzdłuż niej o komórkę na klatkę, podążając za kolumną, w której
    jesteś - i hamuje nad końcówką Twojego skrzydła, tuż obok linii
    działka: pierwszy (z lewej) nad lewym skrzydłem, drugi (z prawej) nad
    prawym. Po zahamowaniu trzyma tę kolumnę; już za Tobą nie podąża.
  - Po zahamowaniu uzbraja się: szczęki się zaciskają, a ich zęby spotykają
    się nad wcięciem, zapalają się dwie lampki w kolorze wyróżnienia
    poziomu, a pod mostkiem wysuwa się lufa - kolumna, w którą zaraz
    strzeli. Przez 48 / 40 / 32 klatki (ok. 1,0 / 0,8 / 0,6 s) na ROOKIE /
    PILOT / ACE lampki, zęby i lufa migają - gasną, lufa się rozdwaja, a
    szczęki zostają zaciśnięte - a przez ostatnie 8 klatek świecą bez
    przerwy.
  - Strzela jednym impulsem prosto w dół, w końcówkę skrzydła: jeśli się
    nie ruszyłeś, trafia.
  - Potem powoli przesuwa się nad linią Twojego działka, o komórkę co
    czwartą klatkę (ok. 0,2 s), nad drugie skrzydło - tam, gdzie było, gdy
    hamował, a nie tam, gdzie jesteś teraz - znów uzbraja się równie długo
    i strzela drugim impulsem.
  - Potem wznosi się prosto w górę i odlatuje.
  - Jeśli jesteś przy prawej ścianie, postój, który wypadłby poza ekran,
    zostaje pominięty razem z ostrzeżeniem i impulsem: strzela tylko po
    wewnętrznej stronie.
  - Przylatują parami, najpierw z lewej, potem z prawej, nigdy dwa naraz.
- **Jak go pokonać:** gdy zapalą mu się lampki, ruszaj się - mniej więcej
  o szerokość statku od skrzydła, nad którym wisi, i jeszcze raz przed
  drugim impulsem. Ginie od jednego trafienia: zestrzel go, gdy powoli
  przelatuje nad Twoim działkiem, albo wsuń się pod niego między jego dwoma
  impulsami - ale nie wtedy, gdy świecą mu lampki.
- **Zderzenie:** zabiera 3 / 5 / 7 dziesiątych kadłuba na ROOKIE / PILOT /
  ACE, jak każdy lekki myśliwiec.
- **Gdzie:** poziom 6, w roju po przelocie korytarzem, zamiast Wingmanów
  rampart-sweep, tuż przed Scuttle'em.
- **Co daje:** nic.

---

### Barb Mine <img src="media/badges/wkrotce.svg" height="18" alt="WKRÓTCE">

Zakotwiczona mina. Pojawia się na poziomach 7 i 10. W spoczynku to najeżony
pierścień: cztery kolce w narożnikach wokół pustego pierścienia z rdzeniem w
środku. Nie goni Cię i nigdy nie odlatuje: zajmuje tor, strzela raz i tam się
wypala.

- **Trafień do zniszczenia:** 2.
- **Punkty:** 20.
- **Broń:** jeden impuls, ten sam strzał co u Wingmana, prosto w dół wzdłuż
  toru - zabiera jedną dziesiątą kadłuba.
- **Ruch:**
  - Wpływa z góry powoli po skosie, zaczynając dziesięć komórek obok swojego
    toru i zbliżając się do niego, i kotwiczy nad torem niżej na ekranie niż
    zatrzymuje się jakikolwiek inny lekki myśliwiec - w przestrzeni, w którą
    się wznosisz.
  - Zakotwiczona uzbraja się: kolce się składają, pierścień zamyka się w
    dysk, a pod nim wysuwa się igła - kolumna, w którą zaraz strzeli. Przez
    48 / 40 / 32 klatki (ok. 1,0 / 0,8 / 0,6 s) na ROOKIE / PILOT / ACE dysk
    i igła migają przy rozchylonych kolcach, a przez ostatnie 8 klatek
    świecą bez przerwy.
  - Strzela jednym impulsem prosto w dół wzdłuż toru.
  - Wisi jeszcze 24 klatki (ok. pół sekundy) - wciąż jest celem i wciąż
    stoi Ci na drodze - po czym wypala się w miejscu.
  - Przylatują parami, po jednej z każdej strony środka, nigdy dwie naraz.
- **Jak ją pokonać:** zanim strzeli, przejdź na sąsiedni tor albo zestrzel
  ją, gdy wisi: stoi w miejscu, a dwa trafienia ją niszczą. Trafienie w
  czasie ostrzeżenia pęka dysk.
- **Zderzenie:** zabiera 3 / 5 / 7 dziesiątych kadłuba na ROOKIE / PILOT /
  ACE, jak każdy lekki myśliwiec.
- **Gdzie:** poziom 7, w roju po przelocie korytarzem, zamiast Interceptorów
  talon; poziom 10, w roju po przelocie korytarzem, zamiast Interceptorów
  recall.
- **Co daje:** nic.

---

### Sever <img src="media/badges/wkrotce.svg" height="18" alt="WKRÓTCE">

Opancerzony hak. Pojawia się na poziomach 8 i 11. W spoczynku to sierp:
zakrzywione ostrze z jasnymi żebrami - jedyny lekki myśliwiec, który nie
jest symetryczny. Jako jedyny ostrzega jeszcze w ruchu: wchodzi łukiem na
swój tor, strzela raz i odlatuje z powrotem.

- **Trafień do zniszczenia:** 2.
- **Punkty:** 25.
- **Broń:** jeden strzał laserowy prosto w dół wzdłuż toru - zabiera jedną
  dziesiątą kadłuba.
- **Pancerz:** jego płyta odbija pierwsze trafienie Spreadem. Trafienie
  Spreadem w nieuszkodzonego Severa zabiera mu jeden punkt zamiast dwóch, a
  zamiast zwykłego błysku trafienia przez chwilę sypią się z sierpa iskry.
  Jeśli pokazuje już szpon, cały szpon rozbłyskuje jasno, a z jego rogów
  lecą iskry - igła wciąż jest pod spodem. Po pierwszym trafieniu czymkolwiek
  płyty już nie ma: drugie trafienie
  dowolną bronią go niszczy - dwa strzały zwykłym działkiem albo dwie salwy
  Spreadu.
- **Ruch:**
  - Nurkuje prosto w dół wzdłuż boku, dziesięć komórek obok swojego toru,
    dwa razy szybciej niż zwykle lekki myśliwiec.
  - Nie hamując, wchodzi płaskim hakiem na swój tor i po drodze się
    uzbraja: sierp otwiera się w szpon z igłą pod spodem - kolumna, w którą
    zaraz strzeli. Przez 48 / 40 / 32 klatki (ok. 1,0 / 0,8 / 0,6 s) na
    ROOKIE / PILOT / ACE szpon miga, gdy zbliża się do toru, a przez
    ostatnie 8 klatek świeci bez przerwy, już na torze. Trafienie w czasie
    ostrzeżenia na jedną klatkę pęka wierzch szponu; szpon, oba jego końce i
    igła zostają.
  - Oddaje jeden strzał laserowy prosto w dół wzdłuż toru.
  - Szybko odlatuje w górę, w stronę boku, z którego przyleciał.
  - Przylatują parami, po jednym z każdej strony środka, nigdy dwa naraz.
- **Jak go pokonać:** patrz, którym bokiem nurkuje - stamtąd zakręca do
  środka - i zejdź z tego toru, zanim szpon przestanie migać. Strzelaj
  zwykłym działkiem albo daj mu dwie salwy Spreadu.
- **Zderzenie:** zabiera 3 / 5 / 7 dziesiątych kadłuba na ROOKIE / PILOT /
  ACE, jak każdy lekki myśliwiec.
- **Gdzie:** poziom 8, w drugim roju, zamiast Interceptorów fan-climb, przed
  sektorem ciężkich myśliwców i przelotem korytarzem; poziom 11, w roju po
  przelocie korytarzem, zamiast Wingmanów boomerang.
- **Co daje:** nic.

### Harpoon <img src="media/badges/wkrotce.svg" height="18" alt="WKRÓTCE">

Zadziorny kolec, który poluje na Twoją kolumnę. Pojawia się na poziomie 9 -
własny przeciwnik regionu Grzbietu (Spine). W spoczynku to smukły trzon z
dwoma zadziorami odgiętymi do tyłu od głowicy i grotem u dołu, cały w
kolorze regionu (wyróżnienie poziomu 9 jest szare, więc nic na nim nie jest
białe). Nigdy nie strzela: bronią jest sam kolec.

- **Trafień do zniszczenia:** 2. Trafienie w czasie ostrzeżenia albo
  namierzenia na jedną klatkę pęka trzon; ostrzeżenie albo namierzenie
  zostaje na ekranie.
- **Punkty:** 15.
- **Broń:** brak - taranuje. Zderzenie zabiera 3 / 5 / 7 dziesiątych
  kadłuba na ROOKIE / PILOT / ACE, jak każdy lekki myśliwiec.
- **Ruch:**
  - Opada na szynę tuż pod górną krawędzią ekranu, już sunąc w stronę
    Twojej kolumny.
  - Na szynie podąża za Twoją kolumną dwa razy szybciej, niż możesz się
    ruszać, więc trzyma się nad Twoim działkiem. To jest ostrzeżenie: głowica
    jest napięta - zadziory podchodzą w górę trzonu, otwiera się druga para,
    a grot się rozszerza - i miga przez 48 / 40 / 32 klatki (ok. 1,0 / 0,8 /
    0,6 s) na ROOKIE / PILOT / ACE, przez ostatnie 8 bez przerwy.
  - Potem namierza: zatrzymuje się w miejscu nad kolumną, do której doszedł,
    i składa zadziory płasko wzdłuż pogrubionego trzonu, z rozłożonymi
    lotkami - osobny kształt, nieruchomy przez 16 / 12 / 8 klatek (ok. 0,3 /
    0,25 / 0,15 s). Zanurkuje w tę kolumnę, dokądkolwiek się teraz ruszysz.
  - Wraca do kształtu spoczynkowego i nurkuje prosto w dół tej kolumny,
    cztery linie na klatkę, aż za dolną krawędź ekranu. Nie skręca.
  - Przylatują parami, po jednym.
- **Jak go pokonać:** gdy śledzi Twoją kolumnę, wisi nad Twoim działkiem -
  dwa strzały rozbijają go, zanim namierzy. Jeśli przetrwa, zrób unik w
  chwili namierzenia: nurkowanie nie pójdzie za Tobą.
- **Gdzie:** poziom 9, w roju po przelocie korytarzem, zamiast Wingmanów
  pincer (dotąd miejsce Shuttera).
- **Co daje:** nic.

### Rail Jack <img src="media/badges/wkrotce.svg" height="18" alt="WKRÓTCE">

Wieżyczka Bastionu jadąca po dwóch prowadnicach. Pojawia się na poziomie 10.
W spoczynku to mały korpus z rdzeniem między szyną górną i dolną, w kolorze
regionu (wyróżnienie poziomu 10 jest białe, więc jego rdzeń też ma kolor
regionu). Strzela dwa razy, z dwóch znanych miejsc.

- **Trafień do zniszczenia:** 2. Trafienie w czasie ostrzeżenia na jedną
  klatkę pęka korpus; lufa zostaje.
- **Punkty:** 20.
- **Broń:** dwa impulsy (strzał Wingmana), każdy prosto w dół - po jednej
  dziesiątej kadłuba.
- **Ruch:**
  - Wlatuje zewnętrzną kolumną, sześć komórek obok swojego toru, i staje na
    swojej szynie wysoko na ekranie.
  - Ostrzega: zaciski puszczają górną szynę, korpus opada, a lufa wysuwa się
    w dół przez dolną szynę - to kolumna, którą poleci strzał. Miga przez
    48 / 40 / 32 klatki (ok. 1,0 / 0,8 / 0,6 s) na ROOKIE / PILOT / ACE,
    przez ostatnie 8 bez przerwy.
  - Oddaje jeden impuls w dół tej kolumny.
  - Przesuwa się po szynie sześć komórek do środka, na swój tor (w ruchu ma
    kształt spoczynkowy), znów tak samo ostrzega i oddaje drugi impuls.
  - Potem odlatuje górą.
  - Przylatują parami, najpierw po lewej, potem po prawej, nigdy dwa naraz.
- **Jak go pokonać:** obie pozycje znasz, zanim strzeli: prześlizgnij się
  przez lukę po pierwszym strzale albo zestrzel go na wewnętrznej pozycji
  przed drugim.
- **Zderzenie:** zabiera 3 / 5 / 7 dziesiątych kadłuba na ROOKIE / PILOT /
  ACE, jak każdy lekki myśliwiec.
- **Gdzie:** poziom 10, w pierwszym roju, zamiast Interceptorów fork, przed
  przelotem korytarzem.
- **Co daje:** nic.

### Sledge <img src="media/badges/wkrotce.svg" height="18" alt="WKRÓTCE">

Blok taranujący, który zamiata cały rząd. Pojawia się na poziomie 12. W
spoczynku to płaska belka wysoka na trzy rzędy, z otwartymi portami, w
kolorze regionu (wyróżnienie poziomu 12 jest szare, więc nic na nim nie jest
białe). Nigdy nie strzela: bronią jest sam blok.

- **Trafień do zniszczenia:** 1 na poziomie 12.
- **Punkty:** 20.
- **Broń:** brak - taranuje. Zderzenie zabiera 3 / 5 / 7 dziesiątych
  kadłuba na ROOKIE / PILOT / ACE, jak każdy lekki myśliwiec.
- **Ruch:**
  - Pojawia się przy krawędzi ekranu w dolnej części pola gry, w pasie, w
    którym lata Twój statek - najpierw przy prawej krawędzi, potem przy
    lewej - i przez ok. 0,7 s stoi tam w płaskim kształcie.
  - Potem ostrzega tam, gdzie stoi: na obu końcach wyrastają wysokie
    tarany, na całą wysokość bloku. Miga przez 48 / 40 / 32 klatki (ok.
    1,0 / 0,8 / 0,6 s) na ROOKIE / PILOT / ACE, przez ostatnie 8 bez przerwy.
  - Potem zamiata cały rząd aż do drugiej krawędzi, komórkę na klatkę (ok.
    0,8 s), znów w kształcie spoczynkowym, i znika.
  - Przylatują parami, po jednym, co ok. 3,5 s.
- **Jak go pokonać:** zejdź z jego rzędu - w górę albo w dół - zanim
  ruszy, albo traf go jednym strzałem od dołu, gdy przejeżdża.
- **Gdzie:** poziom 12, w pierwszej fali roju otwierającego, zamiast
  Wingmanów recall.
- **Co daje:** nic.

---

## Oznaczenia

Niektóre fale wysyłają Wingmana albo Interceptora z innymi oznaczeniami lub w
innym kształcie. Broń i punkty pozostają te same; lot może prowadzić po trasie
fali. Podane wcześniej liczby trafień dotyczą standardowego wyglądu. W pilocie
poziomu 2 hunter wytrzymuje dwa trafienia, a lancer cztery; pozostałe wyglądy
zachowują standardową wytrzymałość.

Pilot poziomu 2 wykorzystuje szerokie, przecinające się trasy i szybkie grupy
maksymalnie czterech lekkich przeciwników. Inne oznaczenia nadal zachowują
broń i punktację archetypu.

W kampanii poziom 2 wysyła huntery (dwa trafienia), escorty i lancery (trzy
trafienia), a poziom 3 dodaje dwa nowe wyglądy: split-wing, czyli Wingman w
kształcie litery V rozciętej pośrodku, oraz needle, czyli Interceptor w
kształcie wąskiej strzałki z pełnymi statecznikami (dwa trafienia); jego
lancery wytrzymują cztery. Na obu poziomach fale rozchodzą się wachlarzem,
przecinają i wznoszą, a na ekranie są najwyżej trzy lekkie maszyny naraz.
Poziomy 2 i 3 mają też własne wyglądy opancerzonego Raidera (płytowy i
widlasty) oraz własne oznaczenia pocisków.

Poziomy 4–6, czyli region Cytadeli, mają kanciaste, opancerzone
oznaczenia. Sentry to kwadratowa skrzynia z białym rdzeniem (dwa trafienia).
Picket to widlasta eskorta. Warden to pusty w środku romb-twierdza (trzy
trafienia). Guard to mur w kształcie litery H (dwa lub trzy trafienia).
Bulwark to blanki wału obronnego (cztery trafienia). Fale latają nowymi
trasami. Jedne przelatują poziomo górą ekranu i strzelają, inne zatrzymują się,
strzelają i odlatują w górę. Jeszcze inne schodzą kwadratowymi zakosami,
robią boczne zrywy albo nurkują i odbijają w poprzek ekranu. Na ekranie nadal
są najwyżej trzy lekkie maszyny naraz. Niektóre grupy strzelają razem, salwą.
Pociski mają oznaczenia podwójnego bełtu i zygzaka. Na poziomach 5 i 6
opancerzony Raider wygląda jak twierdza.

Poziomy 7–9, czyli region Kręgosłupa, mają oznaczenia z kolcami i żebrami.
Thorn to Wingman najeżony kolcami ze wszystkich stron. Rib to kolumna białych
żeber (dwa lub trzy trafienia). Barb to zadziorny grot (trzy trafienia). Spur
ma ostrogi na końcach skrzydeł i z tyłu (dwa trafienia). Carapace to
szeroki pancerz (cztery trafienia). Niektóre grupy na chwilę
namierzają twój statek, zanim rozejdą się wachlarzem. Inne schodzą pętlami,
zawisają i strzelają, a potem nurkują, robią płaski zryw w bok i nurkują
z powrotem w poprzek ekranu albo odskakują w bok i strzelając, wracają powoli.
Grupy wlatują z lewej, ze środka i z prawej. Na ekranie nadal są najwyżej trzy
lekkie maszyny naraz. Pociski mają oznaczenia jodełki i kręgów. Opancerzony
Raider ma żebrowany grzbiet.

Poziomy 10–12, czyli region Bastionu, mają ciężkie oznaczenia z szerokimi
barkami. Trident ma trzy zęby z białymi końcami. Visor to blok z białą
szczeliną wizjera (dwa trafienia). Mantlet to otwarta tarcza (trzy trafienia).
Halberd ma głowicę topora z białym rdzeniem (trzy trafienia). Tower to wąska
wieża na szerokiej podstawie (trzy lub cztery trafienia). Niektóre grupy
nurkują, a potem wznoszą się z powrotem za twoim statkiem. Inne schodzą powoli,
strzelając, i rozwidlają się na boki, nurkują w poprzek i wracają w górę
spinką, zawisają i strzelają jak tłoki albo zataczają łuk i wracają górą.
Całe linie przemiatają pole od skrajnej lewej albo prawej strony. Na ekranie
nadal są najwyżej trzy lekkie maszyny naraz. Pociski mają oznaczenia
podwójnego pocisku i podwójnej szyny. Opancerzony Raider to wieża z
blankami.

### Wingman: flight-lead

<img src="media/enemies/wingman-flight-lead.png" width="360" alt="Wingman flight-lead: czerwone V z białymi końcami skrzydeł i białym nosem">

V z białymi końcami skrzydeł i białym nosem. Prowadzi rój po
przelocie korytarzem na poziomie 1: nosi je pierwsza kolumna trzech Wingmanów.

### Wingman: escort <img src="media/badges/wkrotce.svg" height="18" alt="WKRÓTCE">

<img src="media/enemies/wingman-escort.png" width="360" alt="Wingman escort: czerwone V (obraz z dawną stalową wewnętrzną krawędzią)">

V z pełną wewnętrzną krawędzią w kolorze regionu. Eskortuje Bombery na
poziomie 2.

### Interceptor: hunter <img src="media/badges/wkrotce.svg" height="18" alt="WKRÓTCE">

<img src="media/enemies/interceptor-hunter.png" width="360" alt="Interceptor hunter: czerwone ramiona i białe gondole wirników (obraz z dawną stalową piastą)">

Interceptor w innych barwach: ramiona i piasta w kolorze regionu, jasne
gondole wirników. Lata w rojach poziomu 2.

### Interceptor: lancer <img src="media/badges/wkrotce.svg" height="18" alt="WKRÓTCE">

<img src="media/enemies/interceptor-lancer.png" width="360" alt="Interceptor lancer: grot w kształcie latawca z czerwonym obrysem i białym rdzeniem (obraz z dawnym stalowym kadłubem)">

Inny kształt: grot w kształcie latawca w kolorze regionu z jasnym rdzeniem.
Lata w rojach poziomu 2.

<img src="media/enemies/swarm.gif" width="640" alt="Siedem sekund roju na poziomie 1: kolumna Wingmanów flight-lead, potem trzy Interceptory ustawiające się nad myśliwcem i zawracające pod górną krawędź ekranu">

*Rój na poziomie 1, po przelocie korytarzem. Najpierw kolumna Wingmanów
flight-lead, potem trzy Interceptory, które ustawiają się nad Tobą i zawracają.*

---

## Inne zagrożenia

### Okręty liniowe

<img src="media/enemies/capital.png" width="640" alt="Przelot korytarzem: niebieski sojuszniczy kadłub po lewej, fioletowy wrogi kadłub z wieżyczką po prawej, myśliwiec między nimi">

Dwa okręty liniowe walczą ze sobą, a Ty lecisz korytarzem między nimi.
Niebieski po lewej jest Twój, ten po prawej, w kolorze regionu, należy do
wroga.

- **Żadnego nie da się zniszczyć**, ich wieżyczek też nie. Omijaj je.
- **Oba strzelają salwami `BROADSIDE` i oba Cię trafiają.** Ogień Twojej
  strony jest tak samo groźny jak ogień wroga. Pocisk ma kolor swojej strony
  i biały czubek: wrogi jest w kolorze regionu, a pocisk Twojej strony
  błękitny. Wieżyczka ostrzega przez pół
  sekundy (25 klatek) i błyska przez 4 klatki, zanim wystrzeli.
- Pocisk albo wlecenie w kadłub zabiera **dwie dziesiąte** Twojego kadłuba.
- Kadłub na poziomie 1 ma 10 / 15 / 20 stanowisk wieżyczek, zależnie od
  trudności.
- **Gdzie:** drugi sektor poziomu 1. Gdy lecisz korytarzem, nie wlatuje do
  niego żaden wrogi myśliwiec.

### Szczątki

Koziołkujące wraki, przez cały poziom, całe w kolorze wroga z danego
regionu: ranią Cię, więc noszą barwę wroga.

- **Trafień do zniszczenia:** 3. **Punkty:** 25, czy je zestrzelisz, czy w
  nie wlecisz.
- **Zderzenie:** zabiera 2 / 5 / 7 dziesiątych Twojego kadłuba.
- **Co dają:** szczątki zestrzelone Twoim strzałem liczą się do następnej
  kapsuły; staranowane nie.

### Eskorta bossa

<img src="media/enemies/boss-escort.png" width="480" alt="Interceptor lecący pod opancerzonym pasem bossa">

Podczas walki z bossem Interceptory przylatują pojedynczo. Pierwszy pojawia
się, gdy zniszczysz pierwsze działo albo pierwsze działo laserowe bossa (pancerz
się nie liczy). Potem przylatuje jeden co trzy do czterech sekund, aż boss
padnie. Nigdy nie ma więcej niż jednego naraz i żaden nie przylatuje po
zniszczeniu bossa.

Interceptor eskorty robi jedno podejście i odlatuje; nie zawraca. Na Bastionie
startuje z bramy hangaru, a eskorta ustaje, gdy brama zostanie zniszczona.

---

## Kapsuły

Co trzecie zaliczone zestrzelenie wypuszcza kapsułę z ulepszeniem: Rapid Fire,
potem Spread Shot, potem Shield i od nowa. Zestrzelenie się liczy, gdy Twój
strzał zniszczy **ciężki** okręt (Raidera albo Bombera) albo **szczątek**.
Lekkie myśliwce, taranowanie i zniszczenia ogniem okrętów liniowych się nie
liczą.

---

*Jak powstały obrazy:*

- Każdy obraz to klatka gry uruchomionej w Atari800 (PAL, PILOT):
  - poziom 1 dla wszystkiego z wydania v0.3.0;
  - przeglądowa wersja poziomu 2 dla oznaczeń escort, hunter i lancer.
- Klatki są powiększone ośmiokrotnie, z zachowanym kształtem piksela Atari w
  PAL, i pokazane przez filtr ekranu kineskopowego.
- Narzędzia są w `scripts/pages/`; z której klatki pochodzi każdy obraz,
  zapisuje `scripts/pages/stills.json`.
