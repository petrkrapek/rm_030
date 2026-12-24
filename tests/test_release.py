import io
import json

import pytest
from PIL import Image
from pypdf import PdfReader

import app as rm

PASSWORD = "TestovaciHeslo123!"


def post(c, path, code=200, **body):
    r = c.post("/api/" + path, json=body, headers={"X-RM": "1"})
    assert r.status_code == code, (path, r.status_code, r.data)
    return r.json


def login(name):
    c = rm.app.test_client()
    post(c, "login", login=name, password=PASSWORD)
    return c


def state(c):
    return c.get("/api/state").json


def task(c):
    return state(c)["tasks"][0]


def save(c, action, code=200, **body):
    t = task(c)
    post(c, action, code, id=t["id"], revision=t["revision"], **body)


def pdf(c):
    r = c.get("/api/report/1")
    assert r.status_code == 200
    return " ".join(p.extract_text() for p in PdfReader(io.BytesIO(r.data)).pages)


@pytest.fixture()
def clients(tmp_path, monkeypatch):
    monkeypatch.setenv("RM_ADMIN_PASSWORD", PASSWORD)
    rm.app.config.update(DATABASE=str(tmp_path / "rm.sqlite"), DEMO=False, TESTING=True)
    with rm.app.app_context():
        rm.init()
    a = login("admin")
    for name in ["lead", "backup", "delegate", "viewer"]:
        post(
            a,
            "users",
            name=name,
            login=name,
            password=PASSWORD,
            roles=["viewer" if name == "viewer" else "tester"],
        )
    post(a, "groups", lead=2, backups=[3], name="Lékaři")
    post(
        a,
        "scenarios",
        gid=1,
        name="Příjem",
        steps="Krok",
        expected="OK",
        description="Popis",
    )
    post(a, "versions", number="678")
    return [a, *map(login, ["lead", "backup", "delegate", "viewer"])]


def test_double_and_lock(clients):
    a, l, b, d, v = clients
    save(
        b,
        "result",
        slot=2,
        outcome="fail",
        blocker=True,
        hd="https://hd.example/10",
        note="TAJNÉ",
    )
    save(a, "dual")
    assert task(l)["slot"] == 1 and task(l)["outcome"] == "pending"
    for c in clients:
        assert "TAJNÉ" not in str(state(c))
        assert not task(c)["blocker"]
        assert c.get("/api/history/1").status_code == 403
    assert "TAJNÉ" not in pdf(v)
    save(b, "result", 403, slot=1, outcome="pass")
    save(a, "delegate", slot=1, uid=4)
    save(l, "result", 403, slot=1, outcome="pass")
    save(d, "result", slot=1, outcome="pass")
    assert task(b)["can_resolve"] and task(d)["conflict"]
    save(d, "resolve", 403, slot=1)
    save(b, "resolve", slot=2, note="Přijato")
    assert task(a)["blocker"]
    post(a, "versions", number="679", parent=1, cases=[1])
    post(a, "versions", number="680", parent=1, cases=[1])
    post(
        a, "close", id=1, status="deployed", approver="Jan Čech", approved="2026-12-24"
    )
    for action in ["result", "delegate", "blocker", "dual", "resolve"]:
        save(a, action, 409, slot=1)
    content = pdf(v)
    for word in ["Jan Čech", "TAJNÉ", "Přijato", "Rozpor", "679", "680", "BLOKR"]:
        assert word in content


def test_permissions_history_and_race(clients):
    a, l, b, d, v = clients
    post(b, "versions", 403, number="999")
    post(b, "archive", 403, id=1, type="group")
    post(v, "groups", 403, name="x")
    assert l.get("/api/report/1").status_code == 403
    save(d, "result", 403, slot=1, outcome="pass")
    save(l, "result", 400, slot=1, outcome="fail")
    save(l, "result", 400, slot=1, outcome="fail", hd="javascript:void(0)")
    save(l, "result", slot=1, outcome="fail", hd="https://hd/12", note="původní")
    post(b, "result", 409, id=1, revision=0, slot=2, outcome="pass")
    save(b, "result", 403, slot=2, outcome="pass")
    save(l, "result", 403, slot=1, edit=True, outcome="pass")
    save(a, "blocker", slot=1)
    save(a, "result", slot=1, edit=True, outcome="pass")
    h = a.get("/api/history/1").json[-1]
    assert (
        h["old"]["note"] == "původní"
        and h["old"]["blocker"]
        and h["actor"] == 1
        and h["new"]["uid"] == 2
    )
    assert task(l)["outcome"] == "pass"
    post(a, "close", id=1, status="withdrawn")
    save(a, "result", 409, slot=1, outcome="pass")


def test_scope_and_deadline(clients, monkeypatch):
    a, l, b, d, v = clients
    post(a, "versions", 400, number="01")
    post(a, "versions", 409, number="678")
    post(a, "versions", number="679", parent=1, cases=[1])
    post(a, "dual", gid=1, vid=1)
    p = dict(name="Druhý", description="x", steps="x", expected="ok", gid=1)
    post(d, "scenarios", 403, **p)
    post(l, "scenarios", **p)
    assert [t["dual"] for t in state(b)["tasks"]] == [1, 1, 0, 0]
    later = rm.now() + 172802
    monkeypatch.setattr(rm, "now", lambda: later)
    a = login("admin")
    assert all(t["late"] for t in state(a)["tasks"])
    post(a, "archive", type="scenario", id=1)
    post(a, "versions", number="681")
    assert len(state(a)["tasks"]) == 5
    assert state(a)["current"] == 3
    assert "Příjem" in pdf(a)
    post(a, "archive", type="group", id=1)
    assert not state(a)["scenarios"] and len(state(a)["tasks"]) == 5


def test_image_hiding(clients):
    a, l, b, d, v = clients
    image = io.BytesIO()
    Image.new("RGB", (3, 3)).save(image, "PNG")
    image.seek(0)
    data = dict(id=1, revision=0, slot=1, outcome="pass")
    r = l.post(
        "/api/result",
        data={"data": json.dumps(data), "images": (image, "tajny.png")},
        headers={"X-RM": "1"},
    )
    assert r.status_code == 200
    assert a.get("/api/files/1").mimetype == "image/png"
    save(a, "dual")
    assert b.get("/api/files/1").status_code == 403
    assert "tajny.png" not in str(state(b))
    save(b, "result", slot=2, outcome="pass")
    assert a.get("/api/files/1").status_code == 200 and task(b)["outcome"] == "pass"


def test_account_security(clients):
    a, l, b, d, v = clients
    assert rm.app.test_client().get("/api/state").status_code == 401
    assert a.post("/api/versions", json={"number": "900"}).status_code == 403
    post(a, "users", 400, login="user", name="user", password="short", roles=["tester"])
    post(l, "password", 400, old=PASSWORD, password="short")
    post(l, "password", old=PASSWORD, password=PASSWORD + "##")
    post(
        a,
        "users",
        id=2,
        name="Nový",
        login="lead",
        password=PASSWORD,
        roles=["tester"],
        editable=True,
    )
    assert l.get("/api/state").status_code == 401
    assert state(login("lead"))["me"]["editable"]
    post(a, "users", 400, id=1, name="x", login="admin", roles=["tester"])
