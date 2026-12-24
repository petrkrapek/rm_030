from datetime import datetime
from io import BytesIO
from pathlib import Path
from xml.sax.saxutils import escape, quoteattr
from zoneinfo import ZoneInfo
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.lib.colors import HexColor
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.pagesizes import A4
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, HRFlowable

FONTS = Path(__file__).parent / "fonts"
pdfmetrics.registerFont(TTFont("Regular", str(FONTS / "DejaVuSans.ttf")))
pdfmetrics.registerFont(TTFont("Bold", str(FONTS / "DejaVuSans-Bold.ttf")))
ZONE = ZoneInfo("Europe/Prague")
OUTCOME = {
    "pass": "Úspěšný",
    "fail": "Neúspěšný",
    "unable": "Nelze otestovat",
    "pending": "Neprovedeno",
}
STATUS = {
    "open": "Otevřená",
    "deployed": "Nasazená",
    "rejected": "Zamítnutá",
    "withdrawn": "Stažená",
}


def stamp(t):
    return datetime.fromtimestamp(t, ZONE).strftime("%d. %m. %Y %H:%M")


def result(r):
    return OUTCOME[r["outcome"]] + (" • BLOKR" if r.get("blocker") else "")


def render(versions, tasks, history, created):
    stream = BytesIO()
    title = "Report testování • NIS Chameleon " + versions[0]["number"]
    doc = SimpleDocTemplate(
        stream,
        pagesize=A4,
        leftMargin=40,
        rightMargin=40,
        topMargin=60,
        bottomMargin=48,
        title=title,
        author="Release Manager",
    )
    flow = []
    blue = "#225dd8"
    ink = "#172844"
    gray = "#52647a"

    def add(text, size=9, color=ink, bold=False, next_line=False, markup=False):
        style = ParagraphStyle(
            "text",
            fontName="Bold" if bold else "Regular",
            fontSize=size,
            leading=size * 1.45,
            textColor=HexColor(color),
            spaceAfter=4,
            keepWithNext=next_line,
            splitLongWords=True,
        )
        flow.append(
            Paragraph(text if markup else escape(text).replace("\n", "<br/>"), style)
        )

    def frame(c, d):
        c.setFillColor(HexColor(blue))
        c.setFont("Bold", 10)
        c.drawString(40, 807, "Release Manager   /   NIS Chameleon")
        c.setFont("Regular", 8)
        c.setFillColor(HexColor(gray))
        c.drawRightString(555, 807, "Vytvořeno " + stamp(created) + "  •  Praha")
        c.drawString(40, 26, title)
        c.drawRightString(555, 26, "Strana " + str(d.page))

    add("Report testování", 22, ink, True)
    add(
        "Hlavní verze "
        + versions[0]["number"]
        + "   /   Počet verzí "
        + str(len(versions))
        + "   /   Počet testů "
        + str(len(tasks)),
        11,
        blue,
    )
    add(
        "Časy jsou uvedeny v pásmu Evropa/Praha. Nedokončená dvojí kontrola nezveřejňuje první výsledek.",
        8,
        gray,
    )
    for v in versions:
        tests = [t for t in tasks if t["vid"] == v["id"]]
        flow.append(Spacer(1, 10))
        add(
            ("Přírůstková" if v["parent"] else "Hlavní")
            + " verze "
            + v["number"]
            + "  •  "
            + STATUS[v["status"]],
            15,
            blue,
            True,
            True,
        )
        add(
            f"Založeno {stamp(v['created'])}   /   Termín {stamp(v['created'] + 172800)}",
            9,
            gray,
            False,
            True,
        )
        if v["approver"]:
            add(
                "Nasazení schválil/a "
                + v["approver"]
                + " dne "
                + datetime.fromisoformat(v["approved"]).strftime("%d. %m. %Y"),
                10,
                ink,
                True,
            )
        add(
            "   /   ".join(
                f"{label} {sum(t['outcome'] == k for t in tests)}"
                for k, label in OUTCOME.items()
            ),
            9,
            ink,
            True,
        )
        group = None
        for t in tests:
            if group != t["gid"]:
                group = t["gid"]
                flow.append(Spacer(1, 7))
                add(t["group_name"], 12, ink, True, True)
            flow.append(
                HRFlowable(
                    width="100%", color=HexColor("#dde5ef"), spaceBefore=4, spaceAfter=6
                )
            )
            add(f"#{t['sid']}   {t['name']}", 10, ink, True, True)
            state = result(t)
            if t["conflict"] and not t["decision"]:
                state = "Rozpor • čeká na rozhodnutí"
            if t["late"]:
                state += " • po termínu"
            if t["dual"]:
                state += f"   /   Dvojí kontrola {len(t['results'])}/2"
            add(state, 9, "#bc3646" if t["blocker"] or t["late"] else blue, True)
            for r in t["results"]:
                add(
                    f"{r['name']}   •   {stamp(r['time'])}   •   "
                    + ("Výsledek skryt" if t["blind"] else result(r)),
                    9,
                    gray,
                )
                if not t["blind"]:
                    if r["note"]:
                        add("Poznámka – " + r["note"])
                    if r["hd"]:
                        add(
                            '<link color="#225dd8" href='
                            + quoteattr(r["hd"])
                            + ">Helpdesk – "
                            + escape(r["hd"])
                            + "</link>",
                            markup=True,
                        )
            if t["dual"] and not t["blind"]:
                for h in history(t["id"]):
                    if h["action"] == "Rozpor dvojí kontroly":
                        add(
                            "Rozpor – "
                            + " / ".join(
                                r["name"] + " • " + result(r) for r in h["new"]
                            ),
                            9,
                            "#ad5211",
                        )
                    if h["action"] == "Rozhodnutí rozporu":
                        r = h["new"]
                        add(
                            "Rozhodnutí – "
                            + r["name"]
                            + " • "
                            + stamp(r["time"])
                            + " • "
                            + result(r)
                            + " "
                            + r["note"],
                            9,
                            blue,
                            True,
                        )
                    if h["action"].startswith("Zrušení"):
                        add(h["action"] + " • " + stamp(h["created"]), 9, gray)
    doc.build(flow, onFirstPage=frame, onLaterPages=frame)
    stream.seek(0)
    return stream
