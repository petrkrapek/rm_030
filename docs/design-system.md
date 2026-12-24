# Design systém Release Manageru

Platí pro webové rozhraní i PDF report. Hodnoty jsou ve `web/src/tokens.css`, komponenty ve `web/src/ui.jsx` a `web/src/style.css`, opakované texty ve `web/src/copy.js`.

## Hlavní myšlenka

Aplikace odpovídá na otázku, co ještě brání nasazení verze. Nadpis Přehledu ji proto rovnou zodpoví větou, například „Nasazení brání 3 blokry“.

**Barva znamená stav.** Zelená, červená, oranžová a šedá patří výsledkům testů. Petrolejová označuje ovládací prvky a probíhající testování. Ikony skupin, avatary a ostatní prvky jsou neutrální.

Pravidlo ztělesňuje chameleon. Sedí na ukazateli průběhu tam, kam testování došlo, a barví se podle stavu otevřených verzí.

| Stav | Kdy | Barva |
|---|---|---|
| `fail` | otevřená verze má blokr | červená |
| `unable` | bez blokru, některé testy jsou po termínu | oranžová |
| `run` | bez blokru, testuje se v termínu | petrolejová |
| `pass` | vše otestováno bez blokru, nebo je verze nasazená | zelená |
| `pending` | verze je zamítnutá nebo stažená | šedá |

Stav vždy říká i nadpis. Chameleon je pro čtečky obrazovky skrytý. Aplikace jen popisuje stav, o nasazení rozhodují lidé. Nepište proto „Verzi lze nasadit“.

## Tokeny

### Barvy

| Token | Hodnota | Použití |
|---|---|---|
| `--ink` | `#12303b` | text |
| `--ink-soft` | `#48606a` | vedlejší text |
| `--line`, `--line-strong` | `#d2dcdf`, `#738790` | dělicí linky, obrysy ovládacích prvků |
| `--canvas`, `--surface`, `--sunken` | `#eff3f3`, `#ffffff`, `#f5f8f8` | pozadí stránky, panel, vložená plocha |
| `--accent` | `#0a5a78` | tlačítka, odkazy, fokus, otevřená verze |
| `--pass` | `#4a9a34` | úspěšný |
| `--fail` | `#cc2f3f` | neúspěšný, blokr |
| `--unable` | `#bf7a00` | nelze otestovat, rozpor |
| `--pending` | `#738790` | neprovedený |

Každý stav má tři odstíny. Základní je do grafů a ikon, `-text` na písmo a `-tint` pod písmo. Text má na svém podkladu kontrast nejméně 5,4 : 1, grafika a obrysy nejméně 3,1 : 1.

### Písmo

Atkinson Hyperlegible Next, licence OFL, soubory jsou součástí sestavení. Písmo je navržené pro čitelnost a zřetelně odlišuje podobné znaky, což se hodí u čísel verzí a přihlašovacích jmen.

| Token | Velikost | Použití |
|---|---|---|
| `--text-s` | 13 px | popisky, štítky, nápovědy; menší písmo nepoužívejte |
| `--text-m` | 15 px | běžný text |
| `--text-l` | 18 px | nadpisy sekcí a dialogů |
| `--text-xl` | 24 px | čísla verzí |
| `--text-2xl` | 38 px, na mobilu 30 px | nadpis stránky |

Tři řezy: `--regular`, `--medium` a `--bold`.

### Rozestupy a tvar

- Rozestupy `--s1` až `--s7`: 4, 8, 12, 16, 24, 32 a 48 px.
- Zaoblení `--radius-s` pro štítky, `--radius-m` pro ovládací prvky a panely, `--radius-l` pro dialogy.
- Výška ovládacích prvků `--control`: 40 px, na mobilu 44 px.
- Stín `--shadow-float` mají jen dialogy a oznámení. Panely odděluje linka.

## Komponenty

| Komponenta | Varianty | Poznámka |
|---|---|---|
| Tlačítko | výchozí, `primary`, `danger`, `pass`, `fail`, `plain`, `link`, `icon` | V jedné oblasti nejvýše jedno `primary`. `danger` jen pro nevratný krok s následky. |
| `Input`, `SelectField` | `hint`, `area` | Popisek je nad polem. Pravidla patří do `hint`, ne do popisku ani placeholderu. |
| `SearchBox` | – | `label` slouží jako placeholder i název pro čtečky. |
| `FilePicker` | – | České tlačítko a seznam vybraných souborů místo vzhledu prohlížeče. |
| `Outcome`, `VersionStatus` | podle stavu | Barva, ikona a slovo. Nikdy jen barva. |
| `Bar` | malý, větev v Přehledu | Neprovedené testy jsou prázdný obrys, takže průběh je čitelný i bez barev. |
| `Note` | `info`, `warn` | Souvislost před rozhodnutím. |
| `Empty` | s akcí, bez akce | Co chybí, proč a jak pokračovat. |
| `Dialog` | běžný, `wide` | Název říká, čeho se týká. Escape se vrátí o krok zpět, fokus se vrátí na místo otevření. |

### Výsledek testu

Volby výsledku drží u spodního okraje dialogu, takže jsou při čtení kroků stále vidět. „Úspěšný“ a „Nelze otestovat“ se zapíšou jedním klepnutím. „Neúspěšný“ nejdřív otevře pole pro odkaz na helpdesk a označení blokru.

### Nová komponenta

1. Ověřte, že nestačí některá z existujících.
2. Použijte tokeny. Novou barvu přidejte jen pro nový stav.
3. Doplňte stav hover, fokus, neaktivní, prázdný a chybový.
4. Přidejte řádek do tabulky výše.

## Texty

Pište jako kolega, který zná systém. Vykejte, používejte činný rod a běžná slova. Tlačítka a nadpisy začínají velkým písmenem, zbytek je malý. Vyhněte se tvarům s lomítkem, například „schválil/a“.

### Slovník

| Používáme | Nepoužíváme |
|---|---|
| Přehled | Dashboard |
| administrátor | správce |
| zapsat výsledek | potvrdit test |
| blokr | kritická chyba, blokující závada |
| zapnout dvojí kontrolu | aktivovat |
| report | export, sestava |
| přírůstková verze | patch, hotfix |

### Vzory

| Situace | Pravidlo | Příklad |
|---|---|---|
| Tlačítko | sloveso a předmět | Založit verzi |
| Oznámení | stejné sloveso jako tlačítko | Verze 681 založena |
| Potvrzení | otázka, následek, konkrétní volby | Archivovat skupinu? / Ponechat skupinu / Archivovat skupinu |
| Chyba | co se stalo a co dál, bez omluvy | Test mezitím někdo změnil. Načtěte aktuální data a zkuste to znovu. |
| Prázdný stav | proč je prázdno a co s tím | Nový test se tu objeví, jakmile administrátor založí verzi, která zahrnuje vaši skupinu. |
| Čas | kolik zbývá, přesný termín v detailu | zbývá 15 h |

V dialogu, který něco ruší, nesmí být tlačítko „Zrušit“ i ve významu zavřít. Použijte „Ponechat“.

Pro počty volejte `plural()`, aby seděly tvary 1 test, 2 testy, 5 testů.

Názvy událostí v historii ukládá server a některé podle nich řídí PDF. Měňte jen jejich zobrazení v `eventLabel`.

## Audit při zavedení, prosinec 2026

| Oblast | Před | Po |
|---|---|---|
| Různé barvy zapsané přímo v `style.css` | 62 | 4 |
| Velikosti písma | 14, nejmenší 10 px | 5, nejmenší 13 px |
| Řezy písma | 20 | 3 |
| Vlastní proměnné | 4 | celá sada v `tokens.css` |

Opravené nedostatky:

- Vyhledávání a filtry neměly název pro čtečky, tlačítko mobilní nabídky také ne.
- Stavy se v tabulce lišily jen barvou tečky.
- Skupiny byly seznam tlačítek, teď jsou skutečná tabulka.
- Archivace měla ikonu koše, i když nic nemaže.
- Oznámení se schovávalo pod otevřeným dialogem.
- Po zavření dialogu se ztrácel fokus.
- Výpadek sítě ukázal anglickou hlášku prohlížeče.
- Průběh se mohl zaokrouhlit na 100 %, i když některý test zbýval.

Otevřené body:

- Tmavý režim zatím není. Tokeny ho umožňují, chybí ověřené hodnoty.
- Vzhled hlídá jen ruční kontrola. Pomohly by automatické snímky obrazovek.
