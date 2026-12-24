"""Synthetic data for a separate, explicitly enabled demo installation."""

import json
import time
from werkzeug.security import generate_password_hash

GROUPS = [
    (
        "Ambulance",
        "Příjem pacienta|Vyhledání karty|Objednání na vyšetření|Zápis anamnézy|Ambulantní zpráva|Změna pojišťovny",
        22,
        16,
        1,
        1,
    ),
    (
        "Hospitalizace",
        "Příjem na oddělení|Překlad mezi odděleními|Propouštěcí zpráva|Zápis vizity|Rezervace lůžka",
        18,
        12,
        2,
        1,
    ),
    (
        "Laboratoře",
        "Laboratorní žádanka|Příjem vzorku|Zápis nálezu|Autorizace výsledku|Tisk štítku",
        16,
        12,
        1,
        0,
    ),
    (
        "Medikace",
        "Ordinace léčiva|Podání dávky|Kontrola interakcí|Tisk medikačního listu|Vystavení eReceptu",
        15,
        11,
        1,
        1,
    ),
    (
        "Radiologie",
        "Žádanka na RTG|Objednání CT|Popis vyšetření|Přenos snímku do PACS",
        12,
        10,
        0,
        0,
    ),
    (
        "Vykazování péče",
        "Zápis výkonu|Kontrola dávek|Export pro pojišťovnu|Oprava diagnózy",
        13,
        9,
        1,
        0,
    ),
    (
        "Operační sály",
        "Rezervace sálu|Operační protokol|Záznam anestezie|Plánování zákroku",
        10,
        8,
        0,
        1,
    ),
    (
        "Zdravotnická dokumentace",
        "Elektronický podpis|Tisk dokumentace|Archivace zprávy|Přístup k dokumentaci",
        10,
        6,
        0,
        0,
    ),
]
PEOPLE = [
    "Pavel Kolář",
    "Jana Nováková",
    "Martin Dvořák",
    "Eva Svobodová",
    "Tomáš Černý",
    "Lucie Horáková",
    "David Procházka",
    "Klára Veselá",
    "Jan Jelínek",
    "Lenka Malá",
]


def seed(db):
    q = db.execute
    base = int(time.time()) - 32 * 3600
    pw = generate_password_hash("Chameleon123!")
    for i, name in enumerate(PEOPLE, 1):
        q(
            "INSERT INTO users(name,login,password,roles,editable) VALUES(?,?,?,?,?)",
            (
                name,
                "admin" if i == 1 else ("dohled" if i == 10 else f"tester{i}"),
                pw,
                "admin,tester" if i == 1 else ("viewer" if i == 10 else "tester"),
                int(i == 1),
            ),
        )
    for i, offset in enumerate([0, 18, 26]):
        q(
            "INSERT INTO versions(number,parent,created) VALUES(?,?,?)",
            (str(678 + i), 1 if i else None, base + offset * 3600),
        )

    def add(vid, sid, uid, outcome, blocking, idx, dual=False):
        tid = q(
            "INSERT INTO tasks(vid,sid,dual) VALUES(?,?,?)", (vid, sid, int(dual))
        ).lastrowid
        if outcome == "pending":
            return
        failed = outcome == "fail"
        stamp = base + ([0, 18, 26][vid - 1] * 3600) + 300 + idx * 309
        r = dict(
            uid=uid,
            slot=1,
            name=PEOPLE[uid - 1],
            time=stamp,
            outcome=outcome,
            blocker=blocking,
            hd="https://helpdesk.example.org/ticket/" + str(3100 + tid)
            if failed
            else "",
            note="Po uložení se změna neprojeví."
            if failed
            else ("Chybí testovací data." if outcome == "unable" else ""),
            files=[],
        )
        q("INSERT INTO results VALUES(?,?,?,?)", (tid, 1, uid, json.dumps(r)))
        q(
            "INSERT INTO history(tid,slot,actor,created,action,old,new) VALUES(?,?,?,?,?,?,?)",
            (tid, 1, uid, stamp, "Potvrzení testu", "null", json.dumps(r)),
        )

    fixes = []
    for gid, (name, names, count, passed, failed, unable) in enumerate(GROUPS, 1):
        lead = gid + 1
        backups = [1] if gid in (1, 2) else [2] if gid != 3 else [3]
        q(
            "INSERT INTO groups(name,lead,backups) VALUES(?,?,?)",
            (name, lead, json.dumps(backups)),
        )
        titles = names.split("|")
        for idx in range(count):
            label = titles[idx % len(titles)]
            action = [
                "nový záznam",
                "úprava",
                "kontrola oprávnění",
                "kontrola výstupu",
            ][idx // len(titles)]
            title = label + " – " + action
            sid = q(
                "INSERT INTO scenarios(gid,name,description,steps,expected) VALUES(?,?,?,?,?)",
                (
                    gid,
                    title,
                    f"Ověřte funkci „{label}“ v modulu {name}.",
                    f"1. Otevřete modul {name} v testovací databázi.\n2. Vyberte testovací záznam.\n3. Proveďte operaci „{action}“ a ověřte stav po obnovení.",
                    "Stav záznamu odpovídá provedené operaci a oprávněním uživatele.",
                ),
            ).lastrowid
            state = (
                "pass"
                if idx < passed
                else "fail"
                if idx < passed + failed
                else "unable"
                if idx < passed + failed + unable
                else "pending"
            )
            blocking = state == "fail" and idx == passed and gid <= 3
            add(1, sid, lead, state, blocking, idx, idx == count - 1 and gid in [1, 3])
            if blocking or idx == 1 and gid <= 5:
                fixes.append((sid, lead))
    for i, (sid, lead) in enumerate(fixes):
        add(2 + i % 2, sid, lead, "pass" if i < 5 else "pending", False, i)
