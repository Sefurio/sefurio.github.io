"""Draws the Swiftpath diagram and the problem and fix pictures into index.html.

Run after build-mesh.mjs: python3 tools/build-diagram.py
"""
import math
import random
import re
from pathlib import Path

PAGE = Path(__file__).resolve().parent.parent / "index.html"
html = PAGE.read_text()


def put(name, content):
    global html
    start, end = html.index(f"<!--{name}-->") + len(f"<!--{name}-->"), html.index(f"<!--/{name}-->")
    html = html[:start] + content + html[end:]


# ---- Swiftpath: five stages, each with its picture ----

TITLE = "Swiftpath pipeline"
DESC = (
    "The game data parser reads terrain, buildings and water from the installed game. C++ with Recast and Detour "
    "builds the 3D navmesh, and Rust adds one-way drops. The route solver uses walking times from the 3D navmesh, "
    "runs simulated annealing with a task and combat simulator, and writes route guides for the in-game extension. A "
    "compact travel map goes straight from the 3D navmesh to the in-game extension for live routing. The desktop app "
    "reads saved extension data and shows session stats."
)
STAGES = [
    ("points", "Game data parser", ["Terrain, buildings and", "water from the game"], "Rust"),
    ("mesh", "3D navmesh", ["Slopes, water, elevators", "and one-way drops"], "C++ and Rust"),
    ("route", "Route solver", ["Simulated annealing with a", "task and combat simulator"], "Rust"),
    ("arrow", "In-game extension", ["Route guides and an", "arrow pointing the way"], "Lua"),
    ("window", "Desktop app", ["Analysis of saved data", "from the game extension"], "Tauri, Rust, Svelte"),
]
ISLAND = "50 84 1000 450"
DRAWN = {
    "points": (ISLAND, '<use href="#points"/>'),
    "mesh": (ISLAND, '<use href="#mesh"/>'),
    "route": (ISLAND, '<use href="#mesh" opacity=".32"/><use href="#route"/>'),
    "arrow": (
        "0 0 224 124",
        '<path class="go dots" d="M112 62C140 44 158 46 184 28"/><circle class="end" cx="186" cy="27" r="7"/>'
        '<path class="tip" d="M0-30 20 24 0 13-20 24z" transform="translate(88 76) rotate(58)"/>',
    ),
    "window": (
        "0 0 224 124",
        '<rect class="line" x="46" y="20" width="132" height="88" rx="4"/><path class="line" d="M46 38H178"/>'
        '<path class="go" d="M64 92C78 66 92 58 106 70S122 98 138 88 146 62 162 58"/><circle class="start" cx="64" cy="92" r="5"/><circle class="end" cx="162" cy="58" r="5"/>',
    ),
}


def picture(kind, x, y, w, h):
    view, body = DRAWN[kind]
    return f'<svg class="mini" x="{x}" y="{y}" width="{w}" height="{h}" viewBox="{view}" aria-hidden="true">{body}</svg>'


def words(x, y, title, lines, tag):
    out = f'<text class="t" x="{x}" y="{y}">{title}</text>'
    out += "".join(f'<text class="s" x="{x}" y="{y + 25 + i * 20}">{line}</text>' for i, line in enumerate(lines))
    return out + f'<text x="{x}" y="{y + 75}">{tag}</text>'


def wire(path, key):
    return f'<path class="wire" d="{path}" marker-end="url(#{key})"/>'


def svg(cls, view, body, key):
    marker = (
        f'<defs><marker id="{key}" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="6.5" markerHeight="6.5" '
        'orient="auto-start-reverse"><path class="head" d="M0 0 10 5 0 10z"/></marker></defs>'
    )
    return (
        f'<svg class="{cls}" viewBox="{view}" role="img" aria-labelledby="{key}-t {key}-d">'
        f'<title id="{key}-t">{TITLE}</title><desc id="{key}-d">{DESC}</desc>{marker}{body}</svg>'
    )


def wide():
    w, gap, pic, h, out = 223, 41, 124, 240, ""
    for i, (kind, *text) in enumerate(STAGES):
        x = 1 + i * (w + gap)
        out += f'<rect class="box" x="{x}" y="1" width="{w}" height="{h}" rx="5"/>' + picture(kind, x, 4, w, pic) + words(x + 16, 154, *text)
        if i:
            out += wire(f"M{x - gap} 121H{x - 4}", "aw")
    mesh, addon = 1 + (w + gap) + w // 2, 1 + 3 * (w + gap) + w // 2
    out += wire(f"M{mesh} 241V286H{addon}V246", "aw")
    out += f'<text class="s" x="{(mesh + addon) // 2}" y="274" text-anchor="middle">Compact travel map for live in-game routing</text>'
    return svg("wide", "0 0 1281 288", out, "aw")


def tall():
    h, gap, out = 118, 28, ""
    for i, (kind, *text) in enumerate(STAGES):
        y = 1 + i * (h + gap)
        out += f'<rect class="box" x="1" y="{y}" width="358" height="{h}" rx="5"/>' + picture(kind, 6, y, 146, h) + words(164, y + 29, *text)
        if i:
            out += wire(f"M79 {y - gap}V{y - 4}", "at")
    return svg("tall", f"0 0 360 {len(STAGES) * (h + gap) - gap + 2}", out, "at")


mesh = html[html.index("<!--mesh-->") : html.index("<!--/mesh-->")]
points = sorted({(float(x), float(y)) for x, y in re.findall(r"[ML]([\d.]+) ([\d.]+)", mesh)})
dots = "".join(f"M{x:g} {y:g}h0" for x, y in points)
put("points", f'<path id="points" d="{dots}"/>')
put("arch", wide() + tall())


# ---- Problem and fix: where the route went, and where it goes now ----


def node(x, y, w, lines, cls=""):
    h = 22 + 18 * len(lines)
    top = y - h / 2
    out = f'<rect class="box {cls}" x="{x}" y="{top:g}" width="{w}" height="{h}" rx="4"/>'
    return out + "".join(f'<text class="{"s" if i or cls else ""}" x="{x + 12}" y="{top + 26 + i * 18:g}">{line}</text>' for i, line in enumerate(lines))


def go(x1, y1, x2, y2):
    mid = (x1 + x2) / 2
    return f'<path class="go" d="M{x1} {y1}C{mid:g} {y1} {mid:g} {y2} {x2} {y2}"/><circle class="start" cx="{x1}" cy="{y1}" r="5"/><circle class="end" cx="{x2}" cy="{y2}" r="5.5"/>'


def pic(label, body):
    return f'<svg class="pic" viewBox="0 0 340 128" role="img" aria-label="{label}">{body}</svg>'


skills = node(1, 28, 118, ["Skill: on"]) + node(1, 100, 118, ["Skill: off"], "off") + node(227, 64, 112, ["Hints"])
put("skills-problem", pic("Arrows from Skill: on and Skill: off both point to Hints.", skills + go(119, 28, 227, 56) + go(119, 100, 227, 72)))
put("skills-fix", pic("Only the arrow from Skill: on points to Hints.", skills + go(119, 28, 227, 64)))

plugin = node(1, 64, 118, ["Plugin", "acp://"]) + node(207, 31, 132, ["Local model", "reduced toolset"]) + node(207, 98, 132, ["Cloud", "full toolset"])
put("plugin-problem", pic("The plugin points to Local model with a reduced toolset.", plugin + go(119, 64, 207, 31)))
put("plugin-fix", pic("The plugin points to Cloud with the full toolset.", plugin + go(119, 64, 207, 98)))

profile = node(1, 64, 118, ["Cleanup", "work profile"]) + node(207, 28, 132, ["Work"]) + node(207, 100, 132, ["Personal"])
put("profile-problem", pic("Cleanup targeting the work profile hits the personal profile instead.", profile + go(119, 64, 207, 100)))
put("profile-fix", pic("The command stops before reaching either profile.", profile + go(119, 64, 160, 64) + '<path class="stop" d="M174 40V88"/>'))


# ---- Header: construction lines that carry the portrait's background on to the left ----


def sketch():
    rnd, out, cx, cy = random.Random(7), "", 640, 345

    def at(angle, r):
        return f"{cx + r * math.cos(angle):.0f} {cy + r * math.sin(angle):.0f}"

    # The name and the intro sit here, in the portrait's own coordinates. No line crosses them.
    def clear(angle, r, step):
        spots = ((cx + (r + step * k / 8) * math.cos(angle), cy + (r + step * k / 8) * math.sin(angle)) for k in range(9))
        return all(x > -120 or not 240 < y < 1240 for x, y in spots)

    for i in range(26):
        angle = math.radians(118 + i * 5.2 + rnd.uniform(-1.6, 1.6))
        r = rnd.uniform(560, 760)
        while r < 1500:
            step = rnd.uniform(60, 330)
            fade = rnd.uniform(.12, .5)
            if clear(angle, r, step):
                out += f'<path opacity="{fade:.2f}" d="M{at(angle, r)}L{at(angle, r + step)}"/>'
            r += step + rnd.uniform(90, 420)
    for r, a, b, o in ((700, 128, 176, .4), (712, 150, 232, .22), (905, 187, 238, .3), (905, 140, 157, .3), (1110, 205, 226, .3), (1330, 197, 216, .3)):
        a, b = math.radians(a), math.radians(b)
        out += f'<path opacity="{o}" d="M{at(a, r)}A{r} {r} 0 0 1 {at(b, r)}"/>'
    for _ in range(9):
        angle, r, w = math.radians(rnd.choice((rnd.uniform(120, 150), rnd.uniform(196, 236)))), rnd.uniform(640, 1300), rnd.uniform(.006, .016)
        x, y = cx + r * math.cos(angle), cy + r * math.sin(angle)
        if x < -120 and y < 1240 or x < 260 and y > 1100:
            continue
        out += f'<path class="solid" opacity="{rnd.uniform(.35, .8):.2f}" d="M{at(angle, r)}L{at(angle + w, r + 12)}L{at(angle + w * .8, r + 58)}L{at(angle, r + 40)}Z"/>'
    return out


put("lines", sketch())

PAGE.write_text(html)
