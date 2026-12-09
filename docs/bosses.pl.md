[English](bosses.md) · **Polski**

# Bossowie

Każdy poziom kampanii kończy się bossem. Poziomów jest dwanaście, w czterech
regionach po trzy, a każdy poziom kończy inny boss: czterej zmieniają się po
kolei - Blockade Breaker, Void Citadel, Siege Spine, Bastion - więc każdego
spotykasz trzy razy, za każdym razem twardszego (zobacz *Trzy spotkania*
niżej).

> **Wydanie v0.3.0 zawiera poziom 1, który kończy się na Blockade Breakerze.**
> Void Citadel, Siege Spine i Bastion przyjdą razem z kampanią, gdy dojdą
> prowadzące do nich poziomy. Ich obrazy pochodzą z wersji przeglądowych,
> które zaczynają się od bossa. Są oznaczone
> <img src="media/badges/wkrotce.svg" height="16" alt="WKRÓTCE">.

Poziomy trudności to **ROOKIE / PILOT / ACE**, w tej kolejności wszędzie,
gdzie podane są trzy liczby. Długość walki zmierzył testowy bot gry, który
celuje w bossa, na każdym poziomie kampanii (zobacz *Boss każdego poziomu*
niżej). [Przeciwnicy](enemies.pl.md) mają własną stronę.

| Boss | Poziomy | Znak rozpoznawczy | Walka na PILOT, według poziomów |
| --- | ---: | --- | ---: |
| [Blockade Breaker](#blockade-breaker) | 1, 5, 9 | dwa działa laserowe strzelające na zmianę | 61 / 92 / 98 s |
| [Void Citadel](#void-citadel-) <img src="media/badges/wkrotce.svg" height="14" alt="WKRÓTCE"> | 2, 6, 10 | studnia grawitacyjna | 71 / 98 / 111 s |
| [Siege Spine](#siege-spine-) <img src="media/badges/wkrotce.svg" height="14" alt="WKRÓTCE"> | 3, 7, 11 | pole siłowe | 73 / 118 / 120 s |
| [Bastion](#bastion-) <img src="media/badges/wkrotce.svg" height="14" alt="WKRÓTCE"> | 4, 8, 12 | przesuwane szyny z działkami i opancerzone zatoki | 78 / 123 / 148 s |

---

## Jak działa każdy boss

W aktualnej wersji kandydackiej po zniszczeniu ostatniej broni wnęki wraku
pulsują odcieniami koloru kadłuba bossa w widoku walki. Narastają wtórne
eksplozje, potem górna część odlatuje
w górę, a skrzydła rozlatują się z różnymi, losowanymi prędkościami. Pole gry
mocno drży, po czym się uspokaja; HUD i statek gracza pozostają stabilne.
Zniszczenie trwa około 3,5 sekundy, z końcowym ciepłym błyskiem przed podsumowaniem.

<img src="media/bosses/breaker-banner.gif" width="640" alt="Dziewięć sekund z poziomu 1: pole gry pustoszeje, ekran czernieje, pojawia się baner Blockade Breakera z napisami WARNING, nazwą, INCOMING i paskiem ładowania, potem nadlatuje boss">

- **Nadejście.** Gdy ostatni sektor poziomu jest czysty, ekran na jedną
  trzecią sekundy czernieje. Potem pojawia się baner bossa: jego obraz,
  WARNING, jego nazwa i INCOMING, nad paskiem, który się wypełnia, gdy boss
  ładuje się z dysku. Potem boss pojawia się jako pas u góry ekranu.
- **Moduły.** Boss jest zbudowany z modułów: płyt pancernych, dział, dział
  laserowych, a niektórzy także z rdzenia.
  - Pancerz przed bronią musi paść, zanim tę broń da się trafić.
  - Kadłubu między modułami nie da się zniszczyć, a Twoje strzały się na nim
    zatrzymują.
  - Moduł błyska przy trafieniu, które przeżyje. Zniszczony moduł zostawia
    wrak.
- **Działa** strzelają impulsami prosto w dół. Każdy zabiera jedną dziesiątą
  kadłuba.
- **Działa laserowe ostrzegają przed strzałem.** Wylot działa się nagrzewa,
  cienka linia migocze dwoma odcieniami bursztynu (tylko jaśniejszym, gdy ekran
  błyska po trafieniu Twojego myśliwca), a narastający dźwięk gra,
  domyślnie przez 0,8 / 0,64 / 0,5 s. Potem promień pali prosto w dół przez
  sekundę: jednolita różowa kolumna, jaśniejsza od ostrzeżenia. Promień zabiera połowę kadłuba na ROOKIE i
  cały kadłub na PILOT i ACE. Działo przeładowuje się domyślnie 6 / 4,5 / 3 s.
  Niektóre poziomy to zmieniają (zobacz *Boss każdego poziomu* niżej). Zejdź z
  kolumny, póki ostrzega.
- **Eskorta.** Od pierwszego zniszczonego działa albo działa laserowego co
  trzy do czterech sekund przylatuje Interceptor, pojedynczo, aż boss padnie
  ([eskorta bossa](enemies.pl.md#eskorta-bossa)).
- **Ostatni bój.** Na Void Citadel, Siege Spine i Bastionie każda ocalała broń
  strzela trzystrzałowymi salwami co pół swojego przeładowania, gdy padnie
  ostatni pancerz. Blockade Breaker ostatniego boju nie ma.
- **Trudność i poziom** skalują moduły bossów: każdy poziom ustala, ile
  trafień wytrzymują na ROOKIE, PILOT i ACE, jako wielokrotność liczb z
  tabeli każdego bossa (zobacz *Boss każdego poziomu* niżej).
- **Trzy spotkania.** Każdy boss wraca co czwarty poziom, za każdym razem
  twardszy:
  - **Pierwsze (poziomy 1-4):** jego skrajna para działek jest już rozbita,
    gdy nadlatuje.
  - **Drugie (poziomy 5-8):** tak jak opisano niżej.
  - **Trzecie (poziomy 9-12):** moduły wytrzymują najwięcej trafień.
  - Działa laserowe dołączają według spotkań, jak mówi opis każdego bossa.
- **Punkty.** Każdy moduł daje punkty, gdy zostanie zniszczony. Pokonanie
  bossa dodaje premię: **1000 punktów** przy pierwszym spotkaniu, **2000** przy
  drugim i **3000** przy trzecim, wypłacaną na podsumowaniu poziomu.
- **VOID LANCE.** Po 25 s każdej walki Twój myśliwiec lekko przygasa: trzymaj
  Fire i joystick do przodu przez 1 s, a jej promień zniszczy moduł nad Tobą
  (nigdy rdzeń ani to, czego nie ranią Twoje strzały); pudło zostawia lancę.
  Ostatnia linia banera mówi, jak: `VOID LANCE - HOLD FIRE+FORWARD`
  ([jak grać](how-to-play.pl.md#void-lance)).

### Boss każdego poziomu

Trafienia to wielokrotność liczb z tabeli każdego bossa, ROOKIE / PILOT /
ACE. Kolumny lasera dotyczą poziomu PILOT; zmiany na ROOKIE i ACE są pod
tabelą. Długość walki zmierzył bot, który celuje w bossa.

| Poziom | Boss | Spotkanie | Trafienia | Ostrzeżenie lasera (PILOT) | Przeładowanie (PILOT) | Walka |
| ---: | --- | --- | --- | ---: | ---: | --- |
| 1 | Blockade Breaker | pierwsze | 0,75 / 1,25 / 1,25× | 1,7 s | 7,2 s | 48 / 61 / 71 s |
| 2 | Void Citadel | pierwsze | 0,5 / 0,75 / 0,75× | 0,64 s | 6 s | 53 / 73 / 76 s |
| 3 | Siege Spine | pierwsze | 0,75 / 1 / 1,25× | 0,64 s | 1,2 s | 63 / 74 / 97 s |
| 4 | Bastion | pierwsze | 0,5 / 0,75 / 1× | 0,64 s | 6 s | 66 / 79 / 107 s |
| 5 | Blockade Breaker | drugie | 0,75 / 1 / 1,25× | 0,64 s | 4,5 s | 80 / 96 / 115 s |
| 6 | Void Citadel | drugie | 0,5 / 0,75 / 1× | 0,64 s | 3 s | 76 / 97 / 125 s |
| 7 | Siege Spine | drugie | 0,75 / 1 / 1× | 1,7 s | 7,2 s | 96 / 112 / 142 s |
| 8 | Bastion | drugie | 0,75 / 1 / 1,25× | 0,64 s | 5,3 s | 97 / 123 / 164 s |
| 9 | Blockade Breaker | trzecie | 1 / 1 / 1,5× | 1,7 s | 6 s | 90 / 104 / 136 s |
| 10 | Void Citadel | trzecie | 0,5 / 0,75 / 1× | 0,64 s | 4,5 s | 88 / 110 / 149 s |
| 11 | Siege Spine | trzecie | 0,75 / 1 / 1,25× | 0,64 s | 3 s | 101 / 124 / 150 s |
| 12 | Bastion | trzecie | 1 / 1,25 / 1,25× | 0,64 s | 4,5 s | 116 / 145 / 189 s |

- **ROOKIE:** na poziomie 1 działa ostrzegają przez 1,7 s; przeładowują się
  1,2 s na poziomie 4, 3 s na poziomie 6, 5 s na poziomie 7 i 6,6 s na
  poziomie 9.
- **PILOT:** na poziomie 10 promień zabiera połowę kadłuba.
- **ACE:** działa przeładowują się 3,6 s na poziomie 1 i 2,7 s na poziomie 7;
  na poziomie 12 promień zabiera połowę kadłuba.

---

## Blockade Breaker

<img src="media/bosses/breaker.png" width="100%" alt="Blockade Breaker: długi pas okrętu wojennego w kolorach rdzy i stali, z działami i dwoma działami laserowymi zawieszonymi pod opancerzonym grzbietem, pod nimi pas szarych płyt pancernych">

**Poziomy 1, 5 i 9; pierwszy i najłagodniejszy boss.** Uszkodzony okręt
wojenny, który powoli dryfuje przez ekran tam i z powrotem.

- **Znak rozpoznawczy: dwa lasery.** Dwa działa laserowe, jedno na lewo, a
  drugie na prawo od środka, strzelają na zmianę: nigdy dwa promienie naraz.
  Zniszcz jedno, a drugie strzela dalej samo, w tym samym rytmie.
- **Moduły:**
  - Sześć dział wisi pod opancerzonym grzbietem, którego żaden strzał nie
    przebije. Jedno stoi w otwartej wnęce i strzela od początku; pozostałe
    otwierają ogień, gdy padną płyty przed nimi.
  - Pod nimi biegnie pas ośmiu płyt pancernych. Płyta musi paść, zanim da się
    trafić broń nad nią.
- **Bez ostatniego boju:** gdy pancerza już nie ma, działa nie przyspieszają.
- **Walka:** na PILOT ok. 61 s na poziomie 1, 96 s na poziomie 5 i 99 s na
  poziomie 9 (48-90 s na ROOKIE, 71-144 s na ACE).

| Moduł | Liczba | Trafienia (1×) | Punkty |
| --- | ---: | ---: | ---: |
| Działo | 6 | 9 | 50 |
| Działo laserowe | 2 | 14 | 60 |
| Płyta pancerna | 8 | 4-7 | 20-30 |

<img src="media/bosses/breaker-laser.png" width="640" alt="Blockade Breaker strzela jednym promieniem lasera prosto w dół obok myśliwca">

<img src="media/bosses/breaker-twin-lasers.gif" width="640" alt="Dziewięć sekund walki: działo laserowe nagrzewa się i wystrzeliwuje promień, potem nagrzewa się drugie działo">

*Niszczenie, od początku walki do ostatniego wybuchu:*

<img src="media/bosses/breaker-stage-2.png" width="100%" alt="Blockade Breaker z czterema ocalałymi płytami pancernymi">
<img src="media/bosses/breaker-stage-3.png" width="100%" alt="Blockade Breaker z dwiema ocalałymi płytami pancernymi">
<img src="media/bosses/breaker-stage-4.png" width="100%" alt="Blockade Breaker bez pancerza">
<img src="media/bosses/breaker-stage-5.png" width="100%" alt="Blockade Breaker rozpada się w łańcuchu wybuchów">

---

## Void Citadel <img src="media/badges/wkrotce.svg" height="18" alt="WKRÓTCE">

<img src="media/bosses/citadel.png" width="100%" alt="Void Citadel: nieruchoma fioletowo-złota forteca z czarnym rdzeniem pośrodku i iglicą na każdym końcu">

**Poziomy 2, 6 i 10.** Forteca, która wisi nieruchomo na środku ekranu,
cały okręt widać naraz, z czarnym rdzeniem pustki pośrodku.

- **Znak rozpoznawczy: studnia grawitacyjna.** Dopóki stoi choć jedna z dwóch
  iglic na jej końcach, Twój statek jest ściągany w bok, ku kropkowanej
  fioletowej linii pod rdzeniem. Rdzeń pulsuje, kiedy ściąga. Jesteś szybszy od tego ciągu,
  ale musisz cały czas sterować przeciw niemu.
- **Na linii nie da się przeczekać.** Soczewka rdzenia strzela własnym
  laserem prosto w dół wzdłuż niej, a linia migocze, kiedy strzał się
  nagrzewa. Soczewka strzela także wtedy, gdy chronią ją iglice.
- **Zniszcz obie iglice**, a ciąg, pulsowanie i linia znikną od razu.
  Dopiero wtedy da się trafić soczewkę i rdzeń.
- **Od drugiego spotkania (poziom 6)** strzela też działo laserowe na lewo od
  rdzenia. Stoi tak blisko, że jego promień styka się z promieniem soczewki i
  obok rdzenia nie ma luki.
  - Na poziomie 2 oba działa stoją jako żaluzjowy pancerz.
  - Prawe działo dołącza na poziomie 10.
- **Ostatni bój:** salwy z każdej ocalałej broni, gdy padnie ostatni pancerz.
- **Walka:** na PILOT ok. 73 s na poziomie 2, 97 s na poziomie 6 i 110 s na
  poziomie 10 (53-88 s na ROOKIE, 76-149 s na ACE).

| Moduł | Liczba | Trafienia (1×) | Punkty |
| --- | ---: | ---: | ---: |
| Iglica (salwy) | 2 | 12 | 80 |
| Działo | 6 | 11 | 50 |
| Działo laserowe | 2 | 16 | 80 |
| Soczewka rdzenia (laser) | 1 | 27 | 99 |
| Rdzeń | 1 | 29 | 99 |
| Płyta pancerna | 4 | 11 | 20-30 |

> Kolumna grawitacji to przygaszona, kropkowana fioletowa linia (VS65-185,
> zasada właściciela z rundy 3: ostrzeżenie i promień są najjaśniejsze). Była
> to nieruchoma wiązka z białym rdzeniem i fioletowymi krawędziami (decyzja
> właściciela z 25.11.2026, wariant A promienia), jaśniejsza od samego
> ostrzeżenia lasera. Dwa obrazy poniżej powstały jeszcze wcześniej i pokazują
> białą falę S; zostaną odświeżone przy następnym odświeżeniu mediów.

<img src="media/bosses/citadel-gravity.png" width="640" alt="Void Citadel z białą kolumną grawitacji zwisającą z rdzenia w dół, ku myśliwcowi (dawny wygląd)">

<img src="media/bosses/citadel-gravity-well.gif" width="640" alt="Osiem sekund walki (dawny wygląd): kolumna grawitacji faluje pod rdzeniem, myśliwiec jest ku niej ściągany, kolumna rozbłyska i ustępuje promieniowi rdzenia">

*Niszczenie:*

<img src="media/bosses/citadel-stage-2.png" width="100%" alt="Void Citadel z obiema iglicami zniszczonymi">
<img src="media/bosses/citadel-stage-3.png" width="100%" alt="Void Citadel pod koniec walki, większość dział zniszczona">
<img src="media/bosses/citadel-stage-4.png" width="100%" alt="Void Citadel rozpada się w łańcuchu wybuchów">

---

## Siege Spine <img src="media/badges/wkrotce.svg" height="18" alt="WKRÓTCE">

<img src="media/bosses/spine.png" width="100%" alt="Siege Spine: długi, segmentowy fioletowy kręgosłup z kolcami grzbietowymi, kulą generatora na każdym końcu i migoczącą linią pola pod spodem">

**Poziomy 3, 7 i 11.** Długi, segmentowy kręgosłup z kolcami grzbietowymi
i kopulastym działem oblężniczym pośrodku. Dryfuje przez ekran tam i z
powrotem.

- **Znak rozpoznawczy: pole siłowe.** Pod kręgosłupem biegnie migocząca linia
  w dwóch połowach; Twoje strzały zatrzymują się na niej i nic nie robią.
  Każdą połowę zasila kula generatora na jej końcu okrętu. Zniszcz generator,
  a jego połowa pola zawali się kolumna po kolumnie od strony generatora.
- **Za polem:** działa i lasery strzelają przez nie przez cały czas.
- **Lasery:**
  - Środkowe działo oblężnicze strzela od początku.
  - Na poziomie 7 dołącza do niego jeszcze jeden emiter laserowy, na
    poziomie 11 oba.
  - Najwyżej dwa lasery naraz nagrzewają się albo strzelają.
- **Ostatni bój:** salwy z każdej ocalałej broni, gdy padnie ostatni pancerz.
- **Walka:** na PILOT ok. 74 s na poziomie 3, 119 s na poziomie 7 i 124 s na
  poziomie 11 (63-101 s na ROOKIE, 97-150 s na ACE).

| Moduł | Liczba | Trafienia (1×) | Punkty |
| --- | ---: | ---: | ---: |
| Kula generatora | 2 | 13 | 50 |
| Działo | 4 | 9 | 50 |
| Działo oblężnicze (laser) | 1 | 16 | 80 |
| Emiter laserowy | 2 | 14 | 60 |
| Płyta pancerna | 4 | 7 | 20 |

<img src="media/bosses/spine-field.png" width="640" alt="Siege Spine z linią pola siłowego pod kręgosłupem i promieniem działa oblężniczego przechodzącym przez nią">

<img src="media/bosses/spine-force-field.gif" width="640" alt="Osiem sekund walki: strzały zatrzymują się na polu, działo oblężnicze strzela, a jedna połowa pola zawala się razem ze swoim generatorem">

*Niszczenie:*

<img src="media/bosses/spine-stage-2.png" width="100%" alt="Siege Spine bez jednego generatora i jego połowy pola">
<img src="media/bosses/spine-stage-3.png" width="100%" alt="Siege Spine bez całego pola">
<img src="media/bosses/spine-stage-4.png" width="100%" alt="Siege Spine w ostatnim boju, bez pancerza">
<img src="media/bosses/spine-stage-5.png" width="100%" alt="Siege Spine rozpada się w łańcuchu wybuchów">

---

## Bastion <img src="media/badges/wkrotce.svg" height="18" alt="WKRÓTCE">

<img src="media/bosses/bastion.png" width="100%" alt="Bastion: pomarańczowo-czerwona forteca z okrągłym hangarem i czerwono-żółtym rdzeniem reaktora pośrodku, opancerzonymi zatokami dział obok i szynami z działkami wychodzącymi poza obie krawędzie">

**Poziomy 4, 8 i 12; ostatni z czterech.** Wisi nieruchomo. W jego środku jest
okrągły hangar z rdzeniem reaktora, a z bramy u jego stóp startuje eskorta.

- **Znak rozpoznawczy: szyny i zatoki.** Obok hangaru stoją dwa działa
  laserowe, każde w opancerzonej zatoce. Twoje strzały odbijają się od
  pancerza zatoki, a działo i tak strzela spod niego. Na zewnątrz każdego
  działa biegnie szyna z działkami, która wychodzi poza krawędź ekranu.
- **Szyny się przesuwają.**
  - Zniszcz przednie działko szyny, a cała szyna przesunie się o krok do
    środka.
  - **Pierwsze przesunięcie** otwiera zatokę po tej stronie: działo robi się
    żółte i teraz da się je trafić.
  - **Drugie przesunięcie** wsuwa opancerzoną stopę szyny przed działo.
    Zakrytego działa nie da się już uszkodzić, a ono strzela dalej spod stopy
    aż do końca walki.
  - Dopóki zatoka jest otwarta, działko, którego zniszczenie by ją zakryło,
    mruga.
  - **Otwórz pancerz działa, a potem zniszcz je, zanim szyna się zamknie.**
- **Brama** jest zamknięta, dopóki każde działo i każde działko szyny nie
  zostanie zniszczone albo zakryte. Wtedy otwiera się z błyskiem i dźwiękiem.
  Rozbij ją, a eskorta ustanie i rdzeń za nią będzie Twój. Szyny nigdy nie
  zakrywają hangaru.
- **Lasery:** strzelają oba działa, każde po swojemu.
- **Ostatni bój:** gdy padnie brama, rdzeń strzela salwami.
- **Walka:** na PILOT ok. 79 s na poziomie 4, 123 s na poziomie 8 i 148 s na
  poziomie 12 (66-118 s na ROOKIE, 107-166 s na ACE).

| Moduł | Liczba | Trafienia (1×) | Punkty |
| --- | ---: | ---: | ---: |
| Działko szyny | 6 | 16 | 40 |
| Działo laserowe (w zatoce) | 2 | 8 | 80 |
| Brama hangaru | 1 | 24 | 60 |
| Rdzeń reaktora (salwy) | 1 | 79 | 99 |

<img src="media/bosses/bastion-beams.png" width="640" alt="Bastion, oba działa laserowe strzelają promieniami prosto w dół">

<img src="media/bosses/bastion-rails.gif" width="640" alt="Dziesięć sekund walki: działko szyny pada, szyna przesuwa się do środka i otwiera zatokę; strzelają oba działa; szyna przesuwa się znowu">

*Niszczenie:*

<img src="media/bosses/bastion-stage-2.png" width="100%" alt="Bastion po pierwszym przesunięciu prawej szyny">
<img src="media/bosses/bastion-stage-3.png" width="100%" alt="Bastion z obiema szynami wsuniętymi do końca">
<img src="media/bosses/bastion-stage-4.png" width="100%" alt="Bastion ze zniszczoną bramą i odsłoniętym rdzeniem">
<img src="media/bosses/bastion-stage-5.png" width="100%" alt="Bastion rozpada się w łańcuchu wybuchów">

---

*Jak powstały obrazy:*

- Każdy obraz to klatka gry uruchomionej w Atari800 (PAL, PILOT):
  - Blockade Breaker na poziomie 1, sprzed trzech spotkań (wszystkie sześć
    działek stoi);
  - pozostali trzej bossowie w wersjach przeglądowych, które zaczynają się od
    bossa.
- Klatki są powiększone ośmiokrotnie, z zachowanym kształtem piksela Atari w
  PAL, i pokazane przez filtr ekranu kineskopowego.
- Narzędzia są w `scripts/pages/`; z której klatki pochodzi każdy obraz,
  zapisuje `scripts/pages/stills.json`.
