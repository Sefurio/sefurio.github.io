// Writes de/index.html from index.html. Run it last, after build-mesh.mjs and build-diagram.py.
// Every entry must match, and tests/german.test.mjs fails if any text stays English by accident.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const GERMAN = [
  // Head
  ['<html lang="en">', '<html lang="de">'],
  ['<title>Sefu (@Sefurio): AI engineering and open-source fixes</title>', '<title>Sefu (@Sefurio): AI Engineering und Open-Source-Fixes</title>'],
  ['<meta name="description" content="Sefu builds tools with AI agents, in whatever programming language fits the problem, and fixes bugs in open-source projects."', '<meta name="description" content="Sefu baut Tools mit KI-Agenten, wählt die Programmiersprache je nach Aufgabe und behebt Bugs in Open-Source-Projekten."'],
  ['<meta property="og:description" content="AI engineering in whatever programming language fits, plus bug fixes in open-source projects."', '<meta property="og:description" content="AI Engineering mit der passenden Programmiersprache, dazu Bugfixes in Open-Source-Projekten."'],
  ['<meta property="og:image:alt" content="Illustrated ink-style portrait of Sefu in black sunglasses and a black hoodie, next to the name Sefu."', '<meta property="og:image:alt" content="Illustriertes Porträt von Sefu im Tuschestil mit schwarzer Sonnenbrille und schwarzem Hoodie neben dem Namen Sefu."'],
  ['<link rel="canonical" href="https://sefurio.github.io/">', '<link rel="canonical" href="https://sefurio.github.io/de/">'],
  ['<meta property="og:url" content="https://sefurio.github.io/">', '<meta property="og:url" content="https://sefurio.github.io/de/">'],
  ['<meta property="og:locale" content="en_US">', '<meta property="og:locale" content="de_DE">'],
  ['assets/og.jpg', 'assets/og-de.jpg'],

  // Header
  ['<a class="lang" href="de/" lang="de" hreflang="de">Deutsch</a>', '<a class="lang" href="../?en" lang="en" hreflang="en">English</a>'],
  ['>Skip to content<', '>Zum Inhalt<'],
  ['<nav aria-label="Sections"', '<nav aria-label="Abschnitte"'],
  ['>How I work<', '>So arbeite ich<'],
  ['<a href="#contributions">Contributions</a>', '<a href="#contributions">Beiträge</a>'],
  [' alt="Illustrated ink-style portrait of Sefu with a shaved head, black sunglasses, a tattooed neck and a black hoodie, over red technical sketch lines."', ' alt="Illustriertes Porträt von Sefu im Tuschestil mit rasiertem Kopf, schwarzer Sonnenbrille, tätowiertem Hals und schwarzem Hoodie vor roten technischen Skizzenlinien."'],
  ['<p class="role">AI engineering in whatever programming language fits the job.</p>', '<p class="role">AI Engineering in der Programmiersprache, die gebraucht wird.</p>'],
  ['<p class="lead">I build tools with AI agents and fix bugs in the open-source projects I use daily.</p>', '<p class="lead">Ich baue Tools mit KI-Agenten und behebe Bugs in Open-Source-Projekten, die ich täglich nutze.</p>'],
  ['>Sefurio on GitHub<', '>Sefurio auf GitHub<'],
  ['<a href="#swiftpath">See the work</a>', '<a href="#swiftpath">Zu den Projekten</a>'],
  ['Germany (CET/CEST)', 'Deutschland (MEZ/MESZ)'],
  ['data-play="Play animation"', 'data-play="Animation starten"'],
  ['>Pause animation<', '>Animation anhalten<'],

  // How I work
  ['>Repro first<', '>Erst reproduzieren<'],
  ['>Before writing a fix, I pin down exact repro steps and the line that causes the bug.<', '>Vor jedem Fix stehen die genauen Repro-Schritte und die Zeile fest, die den Bug auslöst.<'],
  ['>Repro steps in #272<', '>Repro-Schritte in #272<'],
  ['>Positive and negative tests<', '>Positive und negative Tests<'],
  ['>One test shows the fix works, and another shows untouched cases still behave the same.<', '>Ein Test zeigt, dass der Fix greift, und ein zweiter, dass unbetroffene Fälle unverändert bleiben.<'],
  ['>Both test types in #4081<', '>Beide Testarten in #4081<'],
  ['>Separate review<', '>Separates Review<'],
  ['>Every diff gets a separate review before I open a pull request, and the description states what was not tested.<', '>Vor jedem Pull Request bekommt der Diff ein separates Review, und im Pull Request steht, was nicht getestet wurde.<'],
  ['>What #4082 left untested<', '>Was in #4082 ungetestet blieb<'],

  // Swiftpath
  ['>Swiftpath computes fast leveling routes for World of Warcraft: Forever 1.60.1. It reads terrain, buildings and water from the game client, builds a 3D navmesh with Recast and Detour, and searches for a fast quest order.<', '>Swiftpath berechnet schnelle Leveling-Routen für World of Warcraft: Forever 1.60.1. Die Engine liest Gelände, Gebäude und Wasser aus dem Spiel-Client, baut daraus mit Recast und Detour ein 3D-Navmesh und sucht eine schnelle Quest-Reihenfolge.<'],
  ['>Handoff notes for Polestar<', '>Übergabe-Doku für Polestar<'],
  ['>Open source under GPL-3.0 and no longer developed. Built partly on Polestar’s data and code, free for Polestar and everyone else to reuse.<', '>Open Source unter GPL-3.0, nicht mehr in Entwicklung. Swiftpath baut teils auf Daten und Code von Polestar auf und darf von Polestar und allen anderen frei genutzt werden.<'],
  ['role="img" aria-label="3D navmesh of a small island, showing a route from a plateau down a one-way drop to a goal below the cliff."', 'role="img" aria-label="3D-Navmesh einer kleinen Insel mit einer Route von einem Plateau über einen Sprung nach unten zu einem Ziel unter der Klippe."'],
  ['>Reverse route<', '>Route umkehren<'],
  ['>Move goal<', '>Ziel versetzen<'],
  ['<p>Synthetic terrain with simplified Swiftpath rules. <span id="hint" hidden>Click or tap anywhere to move the goal.</span></p>', '<p>Künstliche Insel mit vereinfachten Swiftpath-Regeln. <span id="hint" hidden>Für ein neues Ziel aufs Gelände klicken oder tippen.</span></p>'],
  ['</i>Walkable, up to 45°<', '</i>Begehbar, bis 45°<'],
  ['</i>Steep, 45–50°<', '</i>Steil, 45–50°<'],
  ['</i>Downhill only, 50–70°<', '</i>Nur abwärts, 50–70°<'],
  ['</i>Blocked<', '</i>Gesperrt<'],
  ['</i>Swim<', '</i>Schwimmen<'],

  // Diagram
  ['>Swiftpath pipeline<', '>Swiftpath-Pipeline<'],
  ['>The client parser reads terrain, buildings and water from the installed game client. C++ with Recast and Detour builds the 3D navmesh, and Rust adds one-way drops. The route solver uses walking times from the 3D navmesh, runs simulated annealing with a quest and combat simulator, and writes leveling guides for the Swiftpath addon. A compact travel map goes straight from the 3D navmesh to the Swiftpath addon for live in-game routing. The desktop app reads saved addon data and shows session stats.<', '>Der Client-Parser liest Gelände, Gebäude und Wasser aus dem installierten Spiel-Client. C++ mit Recast und Detour baut daraus das 3D-Navmesh, und Rust ergänzt Sprünge nach unten. Der Routen-Solver kombiniert Laufzeiten aus dem 3D-Navmesh mit Annealing und einem Quest- und Kampfsimulator und schreibt Leveling-Guides fürs Swiftpath-Addon. Eine kompakte Karte geht direkt vom 3D-Navmesh ans Swiftpath-Addon fürs Live-Routing im Spiel. Die Desktop-App liest die Addon-Daten und zeigt Session-Statistiken.<'],
  ['>Client parser<', '>Client-Parser<'],
  ['>Terrain, buildings and<', '>Gelände, Gebäude und<'],
  ['>water from the client<', '>Wasser aus dem Client<'],
  ['>3D navmesh<', '>3D-Navmesh<'],
  ['>Slopes, water, elevators<', '>Hänge, Wasser, Aufzüge<'],
  ['>and one-way drops<', '>und Sprünge nach unten<'],
  ['>C++ and Rust<', '>C++ und Rust<'],
  ['>Route solver<', '>Routen-Solver<'],
  ['>Annealing with a quest<', '>Annealing mit Quest-<'],
  ['>and combat simulator<', '>und Kampfsimulator<'],
  ['>Swiftpath addon<', '>Swiftpath-Addon<'],
  ['>Leveling guides and<', '>Leveling-Guides und<'],
  ['>waypoint arrow in-game<', '>Waypoint-Pfeil im Spiel<'],
  ['>Desktop app<', '>Desktop-App<'],
  ['>Session stats from<', '>Session-Statistiken aus<'],
  ['>saved addon data<', '>den Addon-Daten<'],
  ['>Terrain, buildings and water from the client<', '>Gelände, Gebäude und Wasser aus dem Client<'],
  ['>Slopes, water, elevators and one-way drops<', '>Hänge, Wasser, Aufzüge und Sprünge nach unten<'],
  ['>Annealing with a quest and combat simulator<', '>Annealing mit Quest- und Kampfsimulator<'],
  ['>Leveling guides and waypoint arrow in-game<', '>Leveling-Guides und Waypoint-Pfeil im Spiel<'],
  ['>Session stats from saved addon data<', '>Session-Statistiken aus den Addon-Daten<'],
  ['>Compact travel map for live in-game routing<', '>Kompakte Karte fürs Live-Routing im Spiel<'],
  ['<p class="checked">Compared against live in-game walk traces, where 1.0 means the same length, navmesh paths have a median length ratio of <b>1.012</b> in Durotar and <b>1.080</b> across five more areas. <a', '<p class="checked">Verglichen mit live im Spiel aufgezeichneten Traces (1,0 heißt gleich lang) liegt das Längenverhältnis im Median bei <b>1,012</b> in Durotar und <b>1,080</b> über fünf weitere Gebiete. <a'],
  ['>Measurements and unvalidated areas<', '>Messwerte und ungeprüfte Gebiete<'],

  // Contributions
  ['>Open-source contributions<', '>Open-Source-Beiträge<'],
  ['<p>I use Hermes Agent with <a href="https://github.com/rlaope/oh-my-hermes">oh-my-hermes</a> every day, and when something breaks I report it or send a fix. The three fixes below were merged through <a href="https://github.com/rlaope/oh-my-hermes/pull/4090">#4090</a>, where the maintainer bundled them and added one more commit to complete them.</p>', '<p>Ich nutze Hermes Agent mit <a href="https://github.com/rlaope/oh-my-hermes">oh-my-hermes</a> täglich. Geht etwas kaputt, melde ich es oder schicke direkt einen Fix. Die drei Fixes unten wurden über <a href="https://github.com/rlaope/oh-my-hermes/pull/4090">#4090</a> gemergt, zusammen mit einem eigenen Commit des Maintainers, der sie vervollständigt.</p>'],
  [', merged<br>from issue <a', ', gemergt<br>aus Issue <a'],
  ['>Disabled skills were still recommended<', '>Deaktivierte Skills wurden weiter empfohlen<'],
  ['>Skills disabled in Hermes still appeared in the prompt hints.<', '>In Hermes deaktivierte Skills tauchten weiter in den Prompt-Hinweisen auf.<'],
  ['>Hints now skip every skill that is disabled in Hermes.<', '>Die Hinweise lassen jetzt alle in Hermes deaktivierten Skills weg.<'],
  ['>Installed provider plugin went unrecognized<', '>Installiertes Provider-Plugin blieb unerkannt<'],
  ['>The Antigravity plugin was treated as a local model with a reduced toolset.<', '>Das Antigravity-Plugin wurde als lokales Modell behandelt und bekam weniger Tools.<'],
  ['>It is recognized by its real provider name and keeps the full cloud toolset.<', '>Es wird an seinem echten Provider-Namen erkannt und behält alle Cloud-Tools.<'],
  ['>Cleanup command could hit the wrong profile<', '>Cleanup konnte im falschen Profil löschen<'],
  ['>Running cleanup on one profile could delete skills from another.<', '>Ein Cleanup für ein Profil konnte Skills aus einem anderen löschen.<'],
  ['>The command refuses before touching anything and prints the exact flag to pass.<', '>Der Befehl bricht vor jeder Änderung ab und gibt genau das nötige Flag aus.<'],
  ['>Show change<', '>Änderung zeigen<'],
  ['aria-label="Excerpt from src/', 'aria-label="Auszug aus src/'],
  ['>Full diff<', '>Ganzer Diff<'],

  // Problem and fix pictures
  ['>Skill: on<', '>Skill aktiv<'],
  ['>Skill: off<', '>Skill inaktiv<'],
  ['>Hints<', '>Hinweise<'],
  ['>Local model<', '>Lokales Modell<'],
  ['>reduced toolset<', '>weniger Tools<'],
  ['>full toolset<', '>alle Tools<'],
  ['>work profile<', '>Arbeitsprofil<'],
  ['>Work<', '>Arbeit<'],
  ['>Personal<', '>Privat<'],
  ['role="img" aria-label="Arrows from Skill: on and Skill: off both point to Hints."', 'role="img" aria-label="Der aktive und der inaktive Skill führen beide zu den Hinweisen."'],
  ['role="img" aria-label="Only the arrow from Skill: on points to Hints."', 'role="img" aria-label="Nur der aktive Skill führt zu den Hinweisen."'],
  ['role="img" aria-label="The plugin points to Local model with a reduced toolset."', 'role="img" aria-label="Das Plugin führt zum lokalen Modell mit weniger Tools."'],
  ['role="img" aria-label="The plugin points to Cloud with the full toolset."', 'role="img" aria-label="Das Plugin führt zur Cloud mit allen Tools."'],
  ['role="img" aria-label="Cleanup targeting the work profile hits the personal profile instead."', 'role="img" aria-label="Der Cleanup fürs Arbeitsprofil trifft stattdessen das Privatprofil."'],
  ['role="img" aria-label="The command stops before reaching either profile."', 'role="img" aria-label="Der Befehl bricht ab, bevor er eines der Profile erreicht."'],

  // Rest
  [`<div class="split also">
    <h3>Also reported</h3>
    <ul>
      <li><a href="https://github.com/rhgo1749/hermes-antigravity-acp/issues/272">A startup bug in the provider plugin after a fresh install</a> was fixed in v0.13.8.</li>
      <li><a href="https://github.com/rlaope/oh-my-hermes/issues/4078">Skill groups that saved no prompt space</a> were addressed by the maintainer in <a href="https://github.com/rlaope/oh-my-hermes/pull/4095">#4095</a>.</li>
    </ul>
  </div>`, `<div class="split also">
    <h3>Außerdem gemeldet</h3>
    <ul>
      <li><a href="https://github.com/rhgo1749/hermes-antigravity-acp/issues/272">Ein Startfehler im Provider-Plugin nach frischer Installation</a> wurde in v0.13.8 behoben.</li>
      <li><a href="https://github.com/rlaope/oh-my-hermes/issues/4078">Skill-Gruppen, die keinen Platz im Prompt sparten</a>, hat der Maintainer in <a href="https://github.com/rlaope/oh-my-hermes/pull/4095">#4095</a> angepasst.</li>
    </ul>
  </div>`],
  ['>In progress: Kraftkern<', '>In Arbeit: Kraftkern<'],
  ['<p class="prose">Kraftkern is an offline-first strength-training app with a Rust core, a Flutter UI and a 3D view of the muscles being trained. The code is private.</p>', '<p class="prose">Kraftkern ist eine Offline-first-App fürs Krafttraining mit Rust-Kern, Flutter-UI und einer 3D-Ansicht der trainierten Muskeln. Der Code ist privat.</p>'],
  ['>More on GitHub<', '>Mehr auf GitHub<'],
  ['<p class="small">No cookies, no tracking, no ads.</p>', '<p class="small">Keine Cookies, kein Tracking, keine Werbung.</p>'],
];

export function germanPage(english) {
  // The language check belongs to the English page only: whoever opens /de/ wants German.
  let page = english.replace(/<script id="language">[\s\S]*?<\/script>\n/, '');
  for (const [from, to] of GERMAN) {
    if (!page.includes(from)) throw new Error(`No longer in index.html: ${from}`);
    page = page.replaceAll(from, to);
  }
  return page.replace(/(["\s,])assets\//g, '$1../assets/');
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const root = new URL('../', import.meta.url);
  mkdirSync(new URL('de/', root), { recursive: true });
  writeFileSync(new URL('de/index.html', root), germanPage(readFileSync(new URL('index.html', root), 'utf8')));
}
