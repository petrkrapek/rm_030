# Release Manager

Česká interní aplikace pro testování verzí NIS Chameleon. Spravuje lokální účty, skupiny, testovací scénáře a fronty testerů. Přehled ukazuje nejnovější hlavní verzi i souběžné opravy. PDF obsahuje celý příslušný cyklus testování.

## Spuštění v Dockeru

Potřebujete Docker s Compose v2. Při prvním sestavení se stahují základní obrazy a balíčky. Samotná aplikace používá lokální soubory včetně písem a ke svému běhu nepotřebuje internet.

```sh
git clone https://github.com/petrkrapek/rm_030.git
cd rm_030
cp .env.example .env
```

V souboru `.env` nastavte `RM_ADMIN_PASSWORD` na jedinečné heslo o 12 až 256 znacích. Pokud heslo obsahuje znak dolaru nebo mezeru, uzavřete ho do jednoduchých uvozovek. Soubor nesdílejte. V Linuxu doporučujeme omezit přístup příkazem `chmod 600 .env`.

```sh
docker compose up -d --build
docker compose ps
```

Otevřete [localhost na portu 3000](http://127.0.0.1:3000) a přihlaste se jako **admin**. První spuštění vytvoří účet administrátora s rolí testera, oprávněním měnit výsledky a prázdnou databází. Bez počátečního hesla se prázdná instalace nespustí.

Po přihlášení klikněte na své jméno a změňte si heslo. Potom můžete z `.env` odstranit hodnotu `RM_ADMIN_PASSWORD` a znovu vytvořit kontejner příkazem `docker compose up -d --force-recreate`. Heslo v prostředí slouží pouze k inicializaci. Změna této proměnné neobnoví heslo existujícího účtu. Pro zastupitelnost založte dalšího administrátora.

### Instalace z hotového obrazu

Máte-li dodaný archiv pro Linux amd64, uložte ho vedle `compose.yaml` a připravte `.env` podle postupu výše. Místo sestavení použijte následující příkazy.

```sh
docker load -i release-manager-1.0-linux-amd64.tar.gz
docker compose up -d --no-build --pull never
```

### Interní síť a provoz

- Compose přednastavuje `RM_BIND=127.0.0.1` a `RM_PORT=3000`. Port je dostupný jen z hostitele. Pro intranet použijte interní reverzní proxy s HTTPS na témže serveru a omezte zdrojové adresy firewallem na povolené sítě. Aplikaci nevystavujte veřejně.
- Při HTTPS nastavte `RM_SECURE_COOKIE=1`. Limit těla požadavku na proxy nastavte alespoň na 27 MiB. Na přímém lokálním HTTP ponechte výchozí hodnotu 0.
- SQLite včetně obrázků a historie je ve svazku `database` pod cestou `/data/rm.sqlite`. Používejte jeden kontejner a lokální souborový systém. Pro zastavení použijte `docker compose down` bez přepínače `-v`, který by smazal také data. Zachovejte název projektu Compose, aby se použil stejný svazek.
- Aplikace sama nemaže staré verze a neprovádí zálohy. PDF vzniká v paměti až při stažení. Snímky patří do výsledků, v PDF jsou textové záznamy a odkazy na helpdesk.
- Prohlížení logů zajišťuje `docker compose logs --tail=100 rm`. Aktualizaci ze zdrojů provedete pomocí `git pull --ff-only` a `docker compose up -d --build`.
- Hesla jsou uložena jako solené hashe scrypt. Přihlášení používá serverové relace s platností 12 hodin. Deset chybných pokusů za pět minut dočasně omezí přihlašování daným jménem. Změna hesla ruší ostatní relace.

## První testování

1. V **Uživatelích** založte testery, případně dohled a druhého administrátora. Role lze kombinovat. Právo měnit zapsané výsledky je samostatné. Administrátor obnoví heslo v detailu uživatele a může účet deaktivovat.
2. Ve **Skupinách** přiřaďte hlavního testera a nejméně jeden zástup. Ve **Scénářích** vyplňte název, co se ověřuje, kroky a očekávaný výsledek. Tester smí přidávat scénáře ve svých skupinách.
3. V **Přehledu** založte hlavní verzi s unikátním třímístným číslem. Testeři ve své frontě uvidí testy otevřených verzí. Časy odpovídají pásmu Evropa/Praha, termín je přesně 48 hodin od založení. Přehled se během prohlížení bez otevřeného dialogu obnovuje po 30 sekundách.
4. V **Moje fronta** otevřete scénář. Zapište volitelnou poznámku, případně přiložte nejvýše pět snímků ve formátu PNG, JPEG nebo WebP, každý do 5 MiB a 25 megapixelů. Používejte jen testovací databázi, bez údajů skutečných pacientů. Výsledek platí pro celý scénář. Při neúspěchu je nutný odkaz HTTP nebo HTTPS na požadavek v helpdesku. Tester určí, zda jde o blokr.
5. U přírůstkové verze vyberte hlavní verzi. V seznamu se zaškrtnou její aktuální blokry. Výběr lze změnit po skupinách i jednotlivě. Každá oprava má vlastní číslo, termín a výsledky.
6. V **Přehledu** nebo ve **Verzích** otevřete detail verze. Administrátor a dohled mohou stáhnout souhrnný report. Administrátor po ústním schválení zvolí **Uzavřít verzi → Nasazená** a vyplní jméno schvalovatele a datum. Další konečné stavy jsou zamítnutá a stažená. Všechny tři stavy uzamykají zápisy. Před uzavřením aplikace ukáže počty blokrů a nedokončených testů. Rozhodnutí zůstává na odpovědných osobách.

## Dvojí kontrola a historie

Administrátor otevře detail verze, vybere skupinu a zapne dvojí kontrolu pro celou skupinu. Pro jeden scénář použije tlačítko **Zapnout dvojí kontrolu** v detailu testu. V obou případech se nastavení vztahuje pouze na danou verzi. V detailu testu lze delegovat neobsazenou pozici na jiný aktivní účet.

Bez dvojí kontroly může test provést hlavní tester nebo kterýkoli jeho zástup. S dvojí kontrolou je potřeba potvrzení hlavního testera a jednoho zástupu, vždy dvou různých osob. Dokud oba nepotvrdí výsledek, API, historie, snímky a PDF skryjí první výsledek všem, včetně administrátora. Zůstává vidět jméno a čas. Při dodatečné aktivaci nelze vzít zpět informace, které někdo přečetl nebo stáhl před aktivací.

Rozdílný výsledek nebo rozdílné označení blokru znamená rozpor. Hlavní tester najde rozhodnutí ve frontě a přijme jeden ze záznamů. Zastupuje-li hlavního testera delegovaný uživatel, rozhoduje oficiální zástup, který test provedl. Při delegování obou pozic rozhoduje první oficiální zástup. Nevyřešený rozpor je v přehledu vedený jako nedokončený. Oprava výsledku ruší předchozí rozhodnutí a při trvajícím rozporu je potřeba rozhodnout znovu.

Každý zápis se ověřuje na serveru. Souběžné změny stejného testu se nepřepisují. Historie zachovává autora změny, čas i původní hodnoty. U upraveného výsledku zůstává jméno a čas skutečného provedení.

## Rozsah a archivace

- Nejnovější hlavní verzi určuje pořadí založení. Přehled zahrnuje také její přírůstkové verze. Každé opakování scénáře v další verzi se počítá samostatně. Administrátor najde starší verze v části **Verze**.
- Nový scénář vstoupí do všech otevřených hlavních verzí a těch otevřených oprav, které už zahrnují jeho skupinu. Archivace záznam vyřadí z budoucích výběrů. Rozsah již založených verzí a jejich výsledky zůstávají zachovány.
- Helpdesk se pouze odkazuje. Aplikace neposílá upozornění a neřídí schvalování ani nasazení.

## Vývoj a ověření

Vzhled, komponenty a pravidla pro texty popisuje [design systém](docs/design-system.md).

Použité technologie zahrnují Python 3.12, Flask, Gunicorn, SQLite, ReportLab, React a Vite. Pro lokální spuštění testů použijte samostatné prostředí.

```sh
python3 -m venv .venv
.venv/bin/pip install -r requirements-test.txt
.venv/bin/python -m pytest -q
cd web
npm ci
npm run build
cd ..
```

Volitelná ukázka po sestavení rozhraní se spustí příkazem `.venv/bin/gunicorn --bind 127.0.0.1:3100 preview:app`. Má vlastní databázi `data/demo.sqlite` a automaticky přihlásí administrátora. Po odhlášení nabízí fiktivní účty. Nikdy ji nezpřístupňujte mimo soukromé testovací prostředí. Provozní obraz Dockeru ukázkový vstupní bod ani ukázková data neobsahuje.

Licence písem a knihoven rozhraní najdete v adresářích `fonts` a `licenses`.
