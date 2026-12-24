import os
import re
import io
import json
import time
import sqlite3
import secrets
import hashlib
from datetime import date
from pathlib import Path
from urllib.parse import urlsplit

from flask import Flask, request, g, jsonify, send_from_directory, send_file
from werkzeug.security import generate_password_hash, check_password_hash
from werkzeug.exceptions import HTTPException
from PIL import Image, UnidentifiedImageError

ROOT = Path(__file__).parent
app = Flask(__name__, static_folder=None)
app.config.update(
    DATABASE=os.getenv("RM_DB", str(ROOT / "data/rm.sqlite")),
    DEMO=False,
    MAX_CONTENT_LENGTH=27 * 1024 * 1024,
)
ROLES = ["admin", "tester", "viewer"]
OUTCOMES = ["pass", "fail", "unable"]
TTL = 12 * 3600


def now():
    return int(time.time())


def db():
    if "db" not in g:
        g.db = sqlite3.connect(app.config["DATABASE"], timeout=12)
        g.db.row_factory = sqlite3.Row
        g.db.execute("PRAGMA foreign_keys=ON")
    return g.db


def run(query, *args):
    return db().execute(query, args)


def rows(query, *args):
    return [dict(row) for row in run(query, *args)]


def one(query, *args):
    row = run(query, *args).fetchone()
    require(row is not None, "Záznam se nenašel. Načtěte aktuální data.", 404)
    return dict(row)


def init():
    Path(app.config["DATABASE"]).parent.mkdir(exist_ok=True, parents=True)
    db().executescript((ROOT / "schema.sql").read_text())
    run("BEGIN IMMEDIATE")
    expected_mode = "demo" if app.config["DEMO"] else "production"
    run("INSERT OR IGNORE INTO installation VALUES(1,?)", expected_mode)
    if one("SELECT mode FROM installation WHERE id=1")["mode"] != expected_mode:
        raise RuntimeError("Ukázková a provozní databáze musí být oddělené.")
    if not run("SELECT 1 FROM users").fetchone():
        if app.config["DEMO"]:
            from demo import seed

            seed(db())
        else:
            password = os.getenv("RM_ADMIN_PASSWORD", "")
            if not 12 <= len(password) <= 256:
                raise RuntimeError(
                    "Při prvním spuštění nastavte RM_ADMIN_PASSWORD (12–256 znaků)."
                )
            run(
                "INSERT INTO users(login,name,password,roles,editable) VALUES(?,?,?,?,1)",
                "admin",
                "Administrátor",
                generate_password_hash(password),
                "admin,tester",
            )
    db().commit()


@app.teardown_appcontext
def close(exc):
    if "db" in g:
        g.db.close()


class Invalid(Exception):
    def __init__(self, msg, status):
        self.msg, self.status = msg, status


def require(
    ok, msg="K této akci nemáte oprávnění. Požádejte administrátora.", status=403
):
    if not ok:
        raise Invalid(msg, status)


def valid(ok, msg="Zkontrolujte zadané hodnoty."):
    require(ok, msg, 400)


@app.errorhandler(Invalid)
def invalid(e):
    return jsonify(error=e.msg), e.status


@app.errorhandler(sqlite3.IntegrityError)
def duplicate(e):
    return jsonify(
        error="Stejný název, číslo nebo přihlašovací jméno už existuje. Zvolte jiné."
    ), 409


@app.errorhandler(HTTPException)
def http_error(e):
    return jsonify(
        error="Přílohy jsou příliš velké. Jeden snímek může mít nejvýše 5 MB."
        if e.code == 413
        else "Požadavek se nepodařilo zpracovat. Obnovte stránku a zkuste to znovu."
    ), e.code


def field(key, limit=150, optional=False):
    v = g.data.get(key, "")
    valid(
        isinstance(v, str)
        and (optional or v.strip())
        and len(v) <= limit
        and not re.search(r"[\x00-\x08\x0b\x0c\x0e-\x1f]", v),
        "Vyplňte všechna povinná pole a zkraťte příliš dlouhé texty.",
    )
    return v.strip()


def integer(v):
    valid(type(v) is int and 0 < v < 2**53)
    return v


def ids(key):
    v = g.data.get(key, [])
    valid(isinstance(v, list))
    return list(dict.fromkeys(integer(i) for i in v))


def password():
    v = g.data.get("password")
    valid(isinstance(v, str) and 12 <= len(v) <= 256, "Heslo musí mít 12 až 256 znaků.")
    return generate_password_hash(v)


def admin():
    return "admin" in g.user["roles"]


def can_report():
    return admin() or "viewer" in g.user["roles"]


def profile(u):
    return dict(
        id=u["id"],
        name=u["name"],
        login=u["login"],
        roles=u["roles"].split(","),
        editable=bool(u["editable"]),
        active=bool(u["active"]),
    )


def session_for(uid):
    g.new_token = secrets.token_urlsafe(36)
    run("DELETE FROM sessions WHERE expires<=? OR token=?", now(), g.token)
    run("INSERT INTO sessions VALUES(?,?,?)", digest(g.new_token), uid, now() + TTL)


def digest(s):
    return hashlib.sha256(s.encode()).hexdigest()


@app.before_request
def auth():
    if not request.path.startswith("/api/"):
        return
    g.token = digest(request.cookies.get("rm", ""))
    if request.method == "POST":
        require(request.headers.get("X-RM") == "1")
        run("BEGIN IMMEDIATE")
        if request.mimetype == "multipart/form-data":
            try:
                g.data = json.loads(request.form.get("data", "{}"))
            except ValueError:
                valid(False)
        else:
            g.data = request.get_json()
        valid(isinstance(g.data, dict))
        if request.path in ["/api/login", "/api/logout"]:
            return
    else:
        run("BEGIN")
    u = run(
        "SELECT users.* FROM users JOIN sessions ON uid=id WHERE token=? AND expires>? AND active=1",
        g.token,
        now(),
    ).fetchone()
    if (
        not u
        and request.path == "/api/state"
        and app.config["DEMO"]
        and "rm" not in request.cookies
    ):
        u = run("SELECT * FROM users WHERE id=1 AND active=1").fetchone()
        if u:
            session_for(1)
    if not u:
        return jsonify(
            error="Přihlášení vypršelo. Přihlaste se znovu.", demo=app.config["DEMO"]
        ), 401
    g.user = profile(u)
    g.uid = u["id"]


@app.after_request
def finish(r):
    if "db" in g and r.status_code < 400:
        db().commit()
        if "new_token" in g:
            r.set_cookie(
                "rm",
                g.new_token,
                max_age=TTL,
                httponly=True,
                samesite="Lax",
                secure=os.getenv("RM_SECURE_COOKIE") == "1",
            )
    r.headers["X-Content-Type-Options"] = "nosniff"
    r.headers["Cache-Control"] = "no-store"
    r.headers["Referrer-Policy"] = "no-referrer"
    r.headers["Content-Security-Policy"] = (
        "default-src 'self'; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'; object-src 'none'"
    )
    return r


@app.post("/api/login")
def login():
    name = field("login", 64).lower()
    value = g.data.get("password")
    valid(isinstance(value, str) and len(value) <= 256)
    run("DELETE FROM attempts WHERE created<?", now() - 300)
    require(
        run("SELECT count(*) FROM attempts WHERE login=?", name).fetchone()[0] < 10,
        "Příliš mnoho neúspěšných pokusů. Zkuste to znovu za pět minut.",
        429,
    )
    u = run("SELECT * FROM users WHERE login=? AND active=1", name).fetchone()
    if not u or not check_password_hash(u["password"], value):
        run("INSERT INTO attempts VALUES(?,?)", name, now())
        db().commit()
        raise Invalid("Nesprávné jméno nebo heslo.", 401)
    run("DELETE FROM attempts WHERE login=?", name)
    session_for(u["id"])
    return {}


@app.post("/api/logout")
def logout():
    run("DELETE FROM sessions WHERE token=?", g.token)
    g.new_token = "out"
    return {}


@app.post("/api/password")
def change_password():
    old = g.data.get("old")
    valid(
        isinstance(old, str)
        and check_password_hash(
            one("SELECT password FROM users WHERE id=?", g.uid)["password"], old
        ),
        "Současné heslo nesouhlasí. Zadejte ho znovu.",
    )
    run("UPDATE users SET password=? WHERE id=?", password(), g.uid)
    run("DELETE FROM sessions WHERE uid=?", g.uid)
    session_for(g.uid)
    return {}


@app.post("/api/users")
def user():
    require(admin())
    d = g.data
    uid = d.get("id")
    roles = d.get("roles")
    valid(
        isinstance(roles, list) and roles and all(x in ROLES for x in roles),
        "Vyberte alespoň jednu roli.",
    )
    login = field("login", 64).lower()
    valid(
        re.fullmatch(r"[a-z0-9._@-]+", login),
        "Přihlašovací jméno může obsahovat jen písmena bez diakritiky, čísla a znaky . _ @ -",
    )
    active = int(d.get("active", True) is True)
    vals = (
        field("name"),
        login,
        ",".join(roles),
        int(d.get("editable") is True),
        active,
    )
    if uid is None:
        run(
            "INSERT INTO users(name,login,roles,editable,active,password) VALUES(?,?,?,?,?,?)",
            *vals,
            password(),
        )
    else:
        integer(uid)
        valid(
            uid != g.uid or ("admin" in roles and active),
            "Vlastní účet musí zůstat aktivní s rolí Administrátor. Změnit to může jiný administrátor.",
        )
        if "tester" not in roles or not active:
            for grp in groups(True):
                if (
                    grp["archived"]
                    and not run(
                        """SELECT 1 FROM tasks t JOIN versions v ON v.id=t.vid
                    JOIN scenarios s ON s.id=t.sid WHERE s.gid=? AND v.status='open'""",
                        grp["id"],
                    ).fetchone()
                ):
                    continue
                valid(
                    uid not in [grp["lead"], *grp["backups"]],
                    "Uživatel testuje ve skupině "
                    + grp["name"]
                    + ". Nejdřív změňte její obsazení.",
                )
        if not active:
            valid(
                not run(
                    """SELECT 1 FROM tasks t JOIN versions v ON v.id=t.vid
              WHERE v.status='open' AND ? IN (delegate1,delegate2)""",
                    uid,
                ).fetchone(),
                "Uživatel má delegovaný test v otevřené verzi. Nejdřív změňte delegování.",
            )
        run(
            "UPDATE users SET name=?,login=?,roles=?,editable=?,active=? WHERE id=?",
            *vals,
            uid,
        )
        if d.get("password"):
            run("UPDATE users SET password=? WHERE id=?", password(), uid)
            run("DELETE FROM sessions WHERE uid=?", uid)
            if uid == g.uid:
                session_for(uid)
        if not active:
            run("DELETE FROM sessions WHERE uid=?", uid)
    return {}


def groups(all_groups=False):
    result = rows(
        "SELECT * FROM groups"
        + ("" if all_groups else " WHERE archived=0")
        + " ORDER BY id"
    )
    for grp in result:
        grp["backups"] = json.loads(grp["backups"])
    return result


def group_by(gid):
    grp = one("SELECT * FROM groups WHERE id=? AND archived=0", integer(gid))
    grp["backups"] = json.loads(grp["backups"])
    return grp


def member(grp):
    return "tester" in g.user["roles"] and g.uid in [grp["lead"], *grp["backups"]]


@app.post("/api/groups")
def group():
    require(admin())
    lead = integer(g.data.get("lead"))
    backups = ids("backups")
    valid(
        backups and lead not in backups,
        "Vyberte alespoň jeden zástup jiný než hlavní tester.",
    )
    for uid in [lead, *backups]:
        valid(
            "tester"
            in one("SELECT roles FROM users WHERE active=1 AND id=?", uid)[
                "roles"
            ].split(",")
        )
    if "id" in g.data:
        grp = group_by(g.data["id"])
        run(
            "UPDATE groups SET lead=?,backups=? WHERE id=?",
            lead,
            json.dumps(backups),
            grp["id"],
        )
        for t in task_list("v.status='open' AND s.gid=?", grp["id"]):
            if t["dual"] and len(t["results"]) < 2:
                validate_pair(t)
    else:
        run(
            "INSERT INTO groups(name,lead,backups) VALUES(?,?,?)",
            field("name"),
            lead,
            json.dumps(backups),
        )
    return {}


@app.post("/api/archive")
def archive():
    require(admin())
    key = integer(g.data.get("id"))
    if g.data.get("type") == "group":
        run("UPDATE groups SET archived=1 WHERE id=?", key)
        run("UPDATE scenarios SET archived=1 WHERE gid=?", key)
    else:
        run("UPDATE scenarios SET archived=1 WHERE id=?", key)
    return {}


@app.post("/api/scenarios")
def scenario():
    grp = group_by(g.data.get("gid"))
    require(admin() or member(grp))
    sid = run(
        "INSERT INTO scenarios(gid,name,description,steps,expected) VALUES(?,?,?,?,?)",
        grp["id"],
        field("name"),
        field("description", 4000),
        field("steps", 8000),
        field("expected", 4000),
    ).lastrowid
    run(
        """INSERT INTO tasks(vid,sid,dual)
        SELECT v.id,?,EXISTS(SELECT 1 FROM controls WHERE vid=v.id AND gid=?)
        FROM versions v WHERE v.status='open' AND (v.parent IS NULL OR EXISTS(
        SELECT 1 FROM tasks t JOIN scenarios s ON t.sid=s.id WHERE t.vid=v.id AND s.gid=?))""",
        sid,
        grp["id"],
        grp["id"],
    )
    return {}


@app.post("/api/versions")
def version():
    require(admin())
    number = field("number", 3)
    valid(
        re.fullmatch("[0-9]{3}", number),
        "Číslo verze musí mít tři číslice, například 678.",
    )
    parent = g.data.get("parent")
    live = {s["id"] for s in rows("SELECT id FROM scenarios WHERE archived=0")}
    if parent is not None:
        one("SELECT id FROM versions WHERE id=? AND parent IS NULL", integer(parent))
        cases = set(ids("cases"))
        valid(
            cases and cases <= live,
            "Vyberte alespoň jeden scénář. Archivované scénáře použít nejde.",
        )
    else:
        cases = live
    valid(cases, "Verzi nejde založit bez scénářů. Nejdřív nějaký přidejte.")
    vid = run(
        "INSERT INTO versions(number,parent,created) VALUES(?,?,?)",
        number,
        parent,
        now(),
    ).lastrowid
    db().executemany(
        "INSERT INTO tasks(vid,sid) VALUES(?,?)", [(vid, s) for s in sorted(cases)]
    )
    return dict(id=vid)


@app.post("/api/close")
def close_version():
    require(admin())
    status = field("status")
    valid(status in ("deployed", "rejected", "withdrawn"))
    approver = approved = None
    if status == "deployed":
        approver = field("approver")
        approved = field("approved")
        try:
            valid(re.fullmatch(r"[0-9]{4}-[0-9]{2}-[0-9]{2}", approved))
            date.fromisoformat(approved)
        except ValueError:
            valid(False, "Zadejte platné datum schválení.")
    cur = run(
        """UPDATE versions SET status=?,approver=?,approved=?,closed_by=?,closed=?
        WHERE id=? AND status='open'""",
        status,
        approver,
        approved,
        g.uid,
        now(),
        integer(g.data.get("id")),
    )
    valid(cur.rowcount, "Verzi už někdo uzavřel. Načtěte aktuální data.")
    return {}


def task_list(where, *args):
    tasks = rows(
        """SELECT t.*,s.gid,v.status AS state,v.created AS started,v.number,
        m.lead,m.backups,m.name AS group_name,s.name,s.description,s.steps,s.expected
        FROM tasks t JOIN versions v ON v.id=t.vid JOIN scenarios s ON s.id=t.sid
        JOIN groups m ON m.id=s.gid WHERE """
        + where
        + " ORDER BY t.vid,s.gid,t.sid",
        *args,
    )
    if not tasks:
        return []
    by_id = {t["id"]: t for t in tasks}
    for t in tasks:
        t.update(backups=json.loads(t["backups"]), results=[], decision=None)
    keys = ",".join(str(k) for k in by_id)
    for r in run(f"SELECT tid, data FROM results WHERE tid IN ({keys}) ORDER BY slot"):
        by_id[r["tid"]]["results"].append(json.loads(r["data"]))
    for r in run(f"SELECT * FROM decisions WHERE tid IN ({keys})"):
        by_id[r["tid"]]["decision"] = json.loads(r["data"])
    for t in tasks:
        summarize(t)
    return tasks


def pair(t):
    slots = {r["slot"]: r["uid"] for r in t["results"]}
    first = [slots.get(1) or t["delegate1"] or t["lead"]]
    second = (
        [slots[2]]
        if 2 in slots
        else ([t["delegate2"]] if t["delegate2"] else t["backups"])
    )
    return first, second


def validate_pair(t):
    a, b = pair(t)
    valid(
        set(b) - set(a),
        "Dvojí kontrola vyžaduje dvě různé osoby. Zkontrolujte delegování a obsazení skupiny.",
    )


def summarize(t):
    t["dual"] = bool(t["dual"])
    rs = t["results"]
    t["blind"] = bool(t["dual"] and len(rs) < 2)
    t["conflict"] = len({(r["outcome"], r["blocker"]) for r in rs}) > 1
    t["resolve_by"] = t["backups"][0] if t["delegate1"] else t["lead"]
    if (
        t["delegate1"]
        and not t["delegate2"]
        and len(rs) == 2
        and rs[1]["uid"] in t["backups"]
    ):
        t["resolve_by"] = rs[1]["uid"]
    selected = None
    if rs and not t["blind"]:
        if t["conflict"]:
            if t["decision"]:
                selected = rs[t["decision"]["slot"] - 1]
        else:
            selected = rs[0]
    t["outcome"] = selected["outcome"] if selected else "pending"
    t["blocker"] = bool(selected and selected["blocker"])
    t["late"] = (
        t["state"] == "open"
        and t["outcome"] == "pending"
        and now() > t["started"] + 172800
    )
    t["slot"] = None
    t["can_resolve"] = False
    if t["state"] != "open":
        return
    t["can_resolve"] = bool(
        t["conflict"] and not t["decision"] and g.uid == t["resolve_by"]
    )
    if g.uid in [r["uid"] for r in rs]:
        return
    if not t["dual"]:
        if not rs and (g.uid == t["delegate1"] if t["delegate1"] else member(t)):
            t["slot"] = 1 if g.uid in (t["lead"], t["delegate1"]) else 2
        return
    a, b = pair(t)
    used = [r["slot"] for r in rs]
    if 1 not in used and g.uid in a:
        t["slot"] = 1
    elif 2 not in used and g.uid in b and g.uid not in a:
        t["slot"] = 2


def public(t):
    if t["blind"]:
        t["results"] = [
            dict(
                slot=r["slot"],
                uid=r["uid"],
                name=r["name"],
                time=r["time"],
                hidden=True,
            )
            for r in t["results"]
        ]
    return t


def task(tid, write=True):
    ts = task_list("t.id=?", integer(tid))
    require(ts, "Test se nenašel. Načtěte aktuální data.", 404)
    t = ts[0]
    if write:
        require(
            t["state"] == "open", "Verze je uzavřená, výsledky už nejde měnit.", 409
        )
        require(
            t["revision"] == g.data.get("revision"),
            "Test mezitím někdo změnil. Načtěte aktuální data a zkuste to znovu.",
            409,
        )
    return t


def log(t, action, slot=None, old=None, new=None):
    run(
        "INSERT INTO history(tid,slot,actor,created,action,old,new) VALUES(?,?,?,?,?,?,?)",
        t["id"],
        slot,
        g.uid,
        now(),
        action,
        json.dumps(old),
        json.dumps(new),
    )
    run("UPDATE tasks SET revision=revision+1 WHERE id=?", t["id"])


@app.post("/api/dual")
def dual():
    require(admin())
    if "gid" in g.data:
        vid, gid = integer(g.data.get("vid")), integer(g.data["gid"])
        ts = task_list("t.vid=? AND s.gid=? AND v.status='open'", vid, gid)
        valid(ts, "Skupina v této verzi nemá žádný test nebo je verze uzavřená.")
        run("INSERT OR IGNORE INTO controls VALUES(?,?)", vid, gid)
    else:
        ts = [task(g.data.get("id"))]
    for t in ts:
        if not t["dual"]:
            validate_pair(t)
            run("UPDATE tasks SET dual=1 WHERE id=?", t["id"])
            log(t, "Aktivace dvojí kontroly")
    return {}


@app.post("/api/delegate")
def delegate():
    require(admin())
    t = task(g.data.get("id"))
    slot = g.data.get("slot")
    valid(type(slot) is int and (slot == 1 or (t["dual"] and slot == 2)))
    valid(
        not any(r["slot"] == slot for r in t["results"])
        and (t["dual"] or not t["results"]),
        "Test už má zapsaný výsledek, delegovat ho nejde.",
    )
    uid = g.data.get("uid")
    if uid is not None:
        one("SELECT id FROM users WHERE id=? AND active=1", integer(uid))
        valid(
            uid != t["lead"] if slot == 1 else uid != t["backups"][0],
            "Tento člověk test provádí i bez delegování. Zvolte Podle obsazení skupiny.",
        )
    key = "delegate" + str(int(slot))
    old = t[key]
    t[key] = uid
    if t["dual"]:
        validate_pair(t)
    run(f"UPDATE tasks SET {key}=? WHERE id=?", uid, t["id"])
    log(t, "Delegování", slot, old, uid)
    return {}


def attachments(t, old):
    keep = ids("keep")
    previous = {f["id"]: f for f in old["files"]} if old else {}
    uploads = request.files.getlist("images")
    valid(
        set(keep) <= set(previous) and len(keep) + len(uploads) <= 5,
        "K výsledku jde přiložit nejvýše 5 snímků.",
    )
    files = [previous[i] for i in keep]
    for upload in uploads:
        raw = upload.read()
        valid(len(raw) <= 5 * 1024 * 1024, "Jeden snímek může mít nejvýše 5 MB.")
        try:
            with Image.open(io.BytesIO(raw), formats=["JPEG", "PNG", "WEBP"]) as img:
                valid(
                    img.width * img.height <= 25000000,
                    "Snímek má příliš velké rozlišení. Povoleno je nejvýše 25 megapixelů.",
                )
                mime = img.get_format_mimetype()
                img.verify()
        except (
            UnidentifiedImageError,
            OSError,
            SyntaxError,
            ValueError,
            Image.DecompressionBombError,
        ):
            valid(
                False,
                "Soubor nejde přečíst jako obrázek. Přiložte PNG, JPEG nebo WebP.",
            )
        name = Path(upload.filename).name[:150] or "Snímek"
        fid = run(
            "INSERT INTO files(tid,name,mime,content) VALUES(?,?,?,?)",
            t["id"],
            name,
            mime,
            raw,
        ).lastrowid
        files.append(dict(id=fid, name=name))
    return files


def store_result(t, r, old, action):
    run(
        """INSERT INTO results(tid,slot,uid,data) VALUES(?,?,?,?)
        ON CONFLICT(tid,slot) DO UPDATE SET data=excluded.data""",
        t["id"],
        r["slot"],
        r["uid"],
        json.dumps(r),
    )
    log(t, action, r["slot"], old, r)
    if t["decision"]:
        run("DELETE FROM decisions WHERE tid=?", t["id"])
        log(t, "Zrušení rozhodnutí po změně výsledku", None, t["decision"])
    updated = task_list("t.id=?", t["id"])[0]
    if updated["conflict"]:
        log(t, "Rozpor dvojí kontroly", None, None, updated["results"])


@app.post("/api/result")
def result():
    d = g.data
    t = task(d.get("id"))
    slot = d.get("slot")
    valid(type(slot) is int and slot in (1, 2))
    old = next((r for r in t["results"] if r["slot"] == slot), None)
    if old:
        require(
            can_view(t)
            and g.user["editable"]
            and not t["blind"]
            and d.get("edit") is True
        )
    else:
        require(slot == t["slot"] and not d.get("edit"))
    outcome = field("outcome")
    valid(outcome in OUTCOMES)
    hd = ""
    if outcome == "fail":
        hd = field("hd", 1000)
        try:
            url = urlsplit(hd)
            valid(
                url.scheme in ("http", "https")
                and url.hostname
                and not re.search(r"[\s\\]", hd),
                "Vložte odkaz na požadavek v helpdesku. Musí začínat http:// nebo https://.",
            )
        except ValueError:
            valid(
                False,
                "Odkaz na helpdesk není platný. Zkopírujte celou adresu požadavku.",
            )
    r = dict(
        uid=old["uid"] if old else g.uid,
        name=old["name"] if old else g.user["name"],
        time=old["time"] if old else now(),
        slot=slot,
        outcome=outcome,
        hd=hd,
        blocker=outcome == "fail" and d.get("blocker") is True,
        note=field("note", 5000, True),
        files=attachments(t, old),
    )
    store_result(t, r, old, "Změna výsledku" if old else "Potvrzení testu")
    return {}


@app.post("/api/blocker")
def blocker():
    require(admin())
    t = task(g.data.get("id"))
    require(not t["blind"])
    old = next((r for r in t["results"] if r["slot"] == g.data.get("slot")), None)
    valid(old and old["outcome"] == "fail")
    store_result(
        t, dict(old, blocker=not old["blocker"]), old, "Překvalifikování blokru"
    )
    return {}


@app.post("/api/resolve")
def resolve():
    t = task(g.data.get("id"))
    require(t["can_resolve"])
    slot = g.data.get("slot")
    valid(type(slot) is int and slot in (1, 2))
    d = dict(
        slot=slot,
        uid=g.uid,
        name=g.user["name"],
        time=now(),
        note=field("note", 5000, True),
        outcome=t["results"][slot - 1]["outcome"],
        blocker=t["results"][slot - 1]["blocker"],
    )
    run("INSERT INTO decisions VALUES(?,?)", t["id"], json.dumps(d))
    log(t, "Rozhodnutí rozporu", slot, None, d)
    return {}


def history(tid):
    events = rows(
        """SELECT h.*,u.name FROM history h JOIN users u ON h.actor=u.id
        WHERE tid=? ORDER BY h.id""",
        tid,
    )
    for event in events:
        for key in ["old", "new"]:
            event[key] = json.loads(event[key])
    return events


def current():
    return run("SELECT max(id) FROM versions WHERE parent IS NULL").fetchone()[0]


def visibility():
    if admin():
        return "1", []
    vid = current()
    return "(v.id=? OR v.parent=? OR v.status='open')", [vid, vid]


def can_view(t):
    if admin() or t["vid"] == current():
        return True
    v = one("SELECT parent FROM versions WHERE id=?", t["vid"])
    return v["parent"] == current() or (
        t["state"] == "open"
        and (member(t) or g.uid in [t["delegate1"], t["delegate2"]])
    )


@app.get("/api/history/<int:tid>")
def audit(tid):
    t = task(tid, False)
    require(not t["blind"] and can_view(t))
    return jsonify(history(tid))


@app.get("/api/files/<int:fid>")
def file(fid):
    t = task(one("SELECT tid FROM files WHERE id=?", fid)["tid"], False)
    require(not t["blind"] and can_view(t))
    f = one("SELECT * FROM files WHERE id=?", fid)
    return send_file(
        io.BytesIO(f["content"]), mimetype=f["mime"], download_name=f["name"]
    )


@app.get("/api/state")
def state():
    people = [profile(x) for x in rows("SELECT * FROM users ORDER BY id")]
    if not admin():
        people = [dict(id=u["id"], name=u["name"]) for u in people]
    where, args = visibility()
    versions = rows(
        "SELECT v.* FROM versions v WHERE " + where + " ORDER BY id DESC", *args
    )
    active = current()
    allowed = {v["id"] for v in versions if v["id"] == active or v["parent"] == active}
    tasks = [
        public(t)
        for t in task_list(where, *args)
        if admin()
        or t["vid"] in allowed
        or member(t)
        or g.uid in (t["delegate1"], t["delegate2"])
    ]
    gs = [grp for grp in groups() if admin() or member(grp)]
    group_ids = {grp["id"] for grp in gs}
    cases = [
        s
        for s in rows("SELECT * FROM scenarios WHERE archived=0 ORDER BY gid,id")
        if s["gid"] in group_ids
    ]
    return dict(
        me=g.user,
        users=people,
        groups=gs,
        scenarios=cases,
        versions=versions,
        tasks=tasks,
        current=current(),
        demo=app.config["DEMO"],
        time=now(),
    )


@app.get("/api/report/<int:vid>")
def report(vid):
    require(can_report())
    main = one("SELECT * FROM versions WHERE id=? AND parent IS NULL", vid)
    versions = [main, *rows("SELECT * FROM versions WHERE parent=? ORDER BY id", vid)]
    tasks = [public(t) for t in task_list("v.id=? OR v.parent=?", vid, vid)]
    from report import render

    output = render(versions, tasks, history, now())
    return send_file(
        output,
        mimetype="application/pdf",
        as_attachment=True,
        download_name="RM-" + main["number"] + ".pdf",
    )


@app.get("/")
def index():
    return send_from_directory(ROOT / "web/dist", "index.html")


@app.get("/assets/<path:name>")
def assets(name):
    return send_from_directory(ROOT / "web/dist/assets", name)


if __name__ == "__main__":
    with app.app_context():
        init()
    app.run(host="0.0.0.0", port=int(os.getenv("PORT", "3000")))
