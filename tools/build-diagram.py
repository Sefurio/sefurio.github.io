"""Draws the Swiftpath architecture diagram (wide and tall) into index.html.

Run: python3 tools/build-diagram.py
"""
from pathlib import Path

PAGE = Path(__file__).resolve().parent.parent / "index.html"
TITLE = "Swiftpath architecture"
DESC = (
    "The installed game client is read by the world reader, which hands geometry to the 3D navigation mesh. "
    "The mesh is built in two passes: C++ with Recast and Detour for slopes, water and elevators, then one-way drops "
    "that Rust finds and C++ adds. The mesh feeds the pathfinder, whose walking times go to the route solver, which "
    "produces 49 leveling guides for the Lua addon. The mesh also feeds a compact travel map for routing in the game. "
    "The addon saves data that the companion app reads. Only with consent, the companion sends measurements to a "
    "telemetry receiver."
)


def m(text):
    return f'<tspan class="m">{text}</tspan>'


def box(x, y, w, h, title, lines, tags, cls="", pad=18):
    out = f'<rect class="box {cls}" x="{x}" y="{y}" width="{w}" height="{h}" rx="5"/>'
    out += f'<text class="t" x="{x + pad}" y="{y + 32}">{title}</text>'
    for i, line in enumerate(lines):
        out += f'<text class="s" x="{x + pad}" y="{y + 57 + i * 20}">{line}</text>'
    for i, tag in enumerate(tags):
        out += f'<text x="{x + pad}" y="{y + h - 16 - (len(tags) - 1 - i) * 20}">{tag}</text>'
    return out


def wire(path, key):
    return f'<path class="wire" d="{path}" marker-end="url(#{key})"/>'


def note(x, y, text):
    return f'<text class="s" x="{x}" y="{y}">{text}</text>'


def mini(x, y, w, h, view):
    return (
        f'<svg class="mini" x="{x}" y="{y}" width="{w}" height="{h}" viewBox="{view}" '
        'preserveAspectRatio="xMidYMid slice" aria-hidden="true"><use href="#mesh"/><use href="#route"/></svg>'
    )


def svg(cls, view, body, key):
    marker = (
        f'<defs><marker id="{key}" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="6.5" markerHeight="6.5" '
        'orient="auto-start-reverse"><path class="head" d="M0 0 10 5 0 10z"/></marker></defs>'
    )
    return (
        f'<svg class="{cls}" viewBox="{view}" role="img" aria-labelledby="{key}-t {key}-d">'
        f'<title id="{key}-t">{TITLE}</title><desc id="{key}-d">{DESC}</desc>{marker}{body}</svg>'
    )


def mesh_text(x, y):
    return (
        f'<text class="t" x="{x}" y="{y}">3D navigation mesh</text>'
        f'<text class="s" x="{x}" y="{y + 28}">Pass 1: slopes, water, elevators</text><text x="{x}" y="{y + 48}">C++, Recast and Detour</text>'
        f'<text class="s" x="{x}" y="{y + 80}">Pass 2: one-way drops off ledges</text><text x="{x}" y="{y + 100}">Rust finds them, C++ adds them</text>'
        f'<text class="s" x="{x}" y="{y + 132}">{m(".navmesh")} and {m(".wrng")} per continent</text>'
    )


def wide():
    k = "aw"
    b = box(1, 196, 196, 128, "Game client", ["CASC and DB2 files,", "read-only"], ["1.60.1"], "src")
    b += wire("M197 260H246", k)
    b += box(250, 196, 196, 128, "World reader", ["Reads terrain,", "buildings and water"], [f"{m('wr-world')}, Rust"])
    b += wire("M446 260H495", k)
    b += '<rect class="box" x="499" y="92" width="312" height="336" rx="5"/>' + mini(500, 93, 310, 150, "270 108 640 310") + mesh_text(517, 278)
    b += wire("M811 170H838V65H860", k) + wire("M811 350H860", k)
    b += box(864, 1, 186, 128, "Pathfinder", ["Walking times and", "distance tables"], [f"{m('wr-nav')}, Rust"])
    b += wire("M1050 65H1076", k)
    b += box(1080, 1, 199, 148, "Route solver", ["Annealing over a quest", "and combat simulator"], [m("wr-search, wr-sim"), "Rust"])
    b += wire("M1180 149V273", k) + note(1194, 216, "49 guides")
    b += box(864, 286, 186, 128, "Travel map", ["Compact version for", "routing in the game"], [f"{m('reisekarte')}, Rust"])
    b += wire("M1050 350H1076", k)
    b += box(1080, 277, 199, 146, "Swiftpath addon", ["Guides, waypoint arrow", "and routing in the game,", "plus session records"], ["Lua 5.1"])
    b += wire("M1180 423V506", k) + note(1194, 470, "saved data")
    b += box(1080, 510, 199, 128, "Companion app", ["Shows how each", "session went"], ["Tauri, Rust, Svelte"])
    b += wire("M1080 574H815", k) + note(893, 560, "only with consent")
    b += box(499, 510, 312, 128, "Telemetry receiver", ["Stores no raw IP addresses,", "drops duplicates"], ["Cloudflare Worker"])
    return svg("wide", "0 0 1280 639", b, k)


def tall():
    k, p = "at", 14
    b = box(1, 1, 358, 90, "Game client", ["CASC and DB2 files, read-only, 1.60.1"], [], "src", p)
    b += wire("M180 91V116", k)
    b += box(1, 120, 358, 108, "World reader", ["Reads terrain, buildings and water"], [f"{m('wr-world')}, Rust"], pad=p)
    b += wire("M180 228V253", k)
    b += '<rect class="box" x="1" y="257" width="358" height="324" rx="5"/>' + mini(2, 258, 356, 140, "180 108 788 310") + mesh_text(1 + p, 432)
    b += wire("M87 581V606", k) + wire("M273 581V606", k)
    b += box(1, 610, 172, 128, "Pathfinder", ["Walking times and", "distance tables"], [f"{m('wr-nav')}, Rust"], pad=p)
    b += box(187, 610, 172, 148, "Travel map", ["Compact version", "for routing in", "the game"], [f"{m('reisekarte')}, Rust"], pad=p)
    b += wire("M87 738V763", k)
    b += box(1, 767, 172, 168, "Route solver", ["Annealing over a", "quest and combat", "simulator"], [m("wr-search"), f"{m('wr-sim')}, Rust"], pad=p)
    b += wire("M87 935V974", k) + note(101, 960, "49 guides")
    b += wire("M273 758V974", k)
    b += box(1, 978, 358, 128, "Swiftpath addon", ["Guides, waypoint arrow and routing", "in the game, plus session records"], ["Lua 5.1"], pad=p)
    b += wire("M180 1106V1145", k) + note(194, 1131, "saved data")
    b += box(1, 1149, 358, 108, "Companion app", ["Shows how each session went"], ["Tauri, Rust, Svelte"], pad=p)
    b += wire("M180 1257V1296", k) + note(194, 1282, "only with consent")
    b += box(1, 1300, 358, 108, "Telemetry receiver", ["No raw IP addresses, no duplicates"], ["Cloudflare Worker"], pad=p)
    return svg("tall", "0 0 360 1409", b, k)


html = PAGE.read_text()
start, end = html.index("<!--arch-->") + len("<!--arch-->"), html.index("<!--/arch-->")
PAGE.write_text(html[:start] + wide() + tall() + html[end:])
