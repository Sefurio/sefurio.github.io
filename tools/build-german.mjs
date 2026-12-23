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
  ['<a href="#projects">Projects</a>', '<a href="#projects">Projekte</a>'],
  ['<section id="projects" class="wrap" aria-label="Projects">', '<section id="projects" class="wrap" aria-label="Projekte">'],
  ['<a href="#contributions">Contributions</a>', '<a href="#contributions">Beiträge</a>'],
  [' alt="Illustrated ink-style portrait of Sefu with a shaved head, black sunglasses, a tattooed neck and a black hoodie, over red technical sketch lines."', ' alt="Illustriertes Porträt von Sefu im Tuschestil mit rasiertem Kopf, schwarzer Sonnenbrille, tätowiertem Hals und schwarzem Hoodie vor roten technischen Skizzenlinien."'],
  ['<p class="role">AI engineering in whatever programming language fits the job.</p>', '<p class="role">AI Engineering in der Programmiersprache, die gebraucht wird.</p>'],
  ['<p class="lead">I build tools with AI agents and fix bugs in the open-source projects I use daily.</p>', '<p class="lead">Ich baue Tools mit KI-Agenten und behebe Bugs in Open-Source-Projekten, die ich täglich nutze.</p>'],
  ['>Sefurio on GitHub<', '>Sefurio auf GitHub<'],
  ['<a href="#projects">See the work</a>', '<a href="#projects">Zu den Projekten</a>'],
  ['Germany (CET/CEST)', 'Deutschland (MEZ/MESZ)'],
  ['data-play="Play animation"', 'data-play="Animation starten"'],
  ['>Pause animation<', '>Animation anhalten<'],

  // Swiftpath
  ['>Swiftpath computes fast routes to get a character to a higher level in World of Warcraft: Forever. It reads terrain, buildings and water from the installed game, builds a 3D navmesh (a map of every surface you can walk on) with Recast and Detour, and searches for a fast order of tasks.<', '>Swiftpath berechnet Routen, mit denen man in World of Warcraft: Forever schnell im Level steigt. Die Engine liest Gelände, Gebäude und Wasser aus dem installierten Spiel, baut mit Recast und Detour ein 3D-Navmesh (eine Karte aller begehbaren Flächen) und sucht eine schnelle Aufgaben-Reihenfolge.<'],
  ['>Polestar project handoff notes<', '>Übergabe ans Projekt Polestar<'],
  ['>Open source under GPL-3.0 and no longer developed. Built partly on data and code from another project, Polestar, and free for Polestar and everyone else to reuse.<', '>Open Source unter GPL-3.0, nicht mehr in Entwicklung. Swiftpath baut teils auf Daten und Code des Projekts Polestar auf und ist für Polestar und alle anderen frei nutzbar.<'],
  ['role="img" aria-label="3D navmesh of a small island, showing a route from a plateau down a one-way drop to a goal below the cliff."', 'role="img" aria-label="3D-Navmesh einer kleinen Insel mit einer Route von einem Plateau über einen Sprung nach unten zu einem Ziel unter der Klippe."'],
  ['>Reverse route<', '>Route umkehren<'],
  ['>Move goal<', '>Ziel versetzen<'],
  ['<p>Synthetic terrain with simplified Swiftpath rules. <span id="hint" hidden>Click or tap anywhere to move the goal.</span></p>', '<p>Künstliche Insel mit vereinfachten Swiftpath-Regeln. <span id="hint" hidden>Für ein neues Ziel aufs Gelände klicken oder tippen.</span></p>'],
  ['</i>Walkable, up to 45°<', '</i>Begehbar, bis 45°<'],
  ['</i>Steep, 45–50°<', '</i>Steil, 45–50°<'],
  ['</i>Downhill only, 50–70°<', '</i>Nur abwärts, 50–70°<'],
  ['</i>Blocked<', '</i>Gesperrt<'],
  ['</i>Swim<', '</i>Schwimmen<'],

  // Stages of the scroll scene, before the diagram because the titles are the same
  ['<li><h3>Game data parser</h3><div><p>Terrain, buildings and water from the game</p><p class="tag">Rust</p></div></li>', '<li><h3>Spieldaten-Parser</h3><div><p>Gelände, Gebäude und Wasser aus dem Spiel</p><p class="tag">Rust</p></div></li>'],
  ['<li><h3>3D navmesh</h3><div><p>Slopes, water, elevators and one-way drops</p><p class="tag">C++ and Rust</p></div></li>', '<li><h3>3D-Navmesh</h3><div><p>Hänge, Wasser, Aufzüge und Sprünge nach unten</p><p class="tag">C++ und Rust</p></div></li>'],
  ['<li><h3>Route solver</h3><div><p>Annealing with a task and combat simulator</p><p class="tag">Rust</p></div></li>', '<li><h3>Routen-Solver</h3><div><p>Annealing mit Aufgaben- und Kampfsimulator</p><p class="tag">Rust</p></div></li>'],
  ['<li><h3>In-game extension</h3><div><p>Route guides and an arrow pointing the way</p><p>Compact travel map for live in-game routing</p><p class="tag">Lua</p></div></li>', '<li><h3>Spiel-Erweiterung</h3><div><p>Routen-Anleitungen und Pfeil zum nächsten Ziel</p><p>Kompakte Karte fürs Live-Routing im Spiel</p><p class="tag">Lua</p></div></li>'],
  ['<li><h3>Desktop app</h3><div><p>Session stats from saved extension data</p><p class="tag">Tauri, Rust, Svelte</p></div></li>', '<li><h3>Desktop-App</h3><div><p>Statistiken pro Sitzung aus der Erweiterung</p><p class="tag">Tauri, Rust, Svelte</p></div></li>'],

  // Diagram
  ['>Swiftpath pipeline<', '>Swiftpath-Pipeline<'],
  ['>The game data parser reads terrain, buildings and water from the installed game. C++ with Recast and Detour builds the 3D navmesh, and Rust adds one-way drops. The route solver uses walking times from the 3D navmesh, runs simulated annealing with a task and combat simulator, and writes route guides for the in-game extension. A compact travel map goes straight from the 3D navmesh to the in-game extension for live routing. The desktop app reads saved extension data and shows session stats.<', '>Der Spieldaten-Parser liest Gelände, Gebäude und Wasser aus dem installierten Spiel. C++ mit Recast und Detour baut das 3D-Navmesh, und Rust ergänzt Sprünge nach unten. Der Routen-Solver nutzt Laufzeiten des 3D-Navmesh für Simulated Annealing mit Aufgaben- und Kampfsimulator und schreibt Anleitungen für die Spiel-Erweiterung. Eine kompakte Karte geht direkt vom 3D-Navmesh zur Spiel-Erweiterung fürs Live-Routing. Die Desktop-App liest gespeicherte Daten der Spiel-Erweiterung und zeigt Statistiken pro Sitzung.<'],
  ['>Game data parser<', '>Spieldaten-Parser<'],
  ['>Terrain, buildings and<', '>Gelände, Gebäude und<'],
  ['>water from the game<', '>Wasser aus dem Spiel<'],
  ['>3D navmesh<', '>3D-Navmesh<'],
  ['>Slopes, water, elevators<', '>Hänge, Wasser, Aufzüge<'],
  ['>and one-way drops<', '>und Sprünge nach unten<'],
  ['>C++ and Rust<', '>C++ und Rust<'],
  ['>Route solver<', '>Routen-Solver<'],
  ['>Annealing with a task<', '>Annealing mit Aufgaben-<'],
  ['>and combat simulator<', '>und Kampfsimulator<'],
  ['>In-game extension<', '>Spiel-Erweiterung<'],
  ['>Route guides and an<', '>Routen-Anleitungen und<'],
  ['>arrow pointing the way<', '>Pfeil zum nächsten Ziel<'],
  ['>Desktop app<', '>Desktop-App<'],
  ['>Session stats from<', '>Statistiken pro Sitzung<'],
  ['>saved extension data<', '>aus der Erweiterung<'],
  ['>Compact travel map for live in-game routing<', '>Kompakte Karte fürs Live-Routing im Spiel<'],
  ['<p class="checked">Compared with routes walked in the live game, navmesh paths differ in length by a median of about <b>1.2%</b> in one starting region (56 stretches) and about <b>8%</b> across five more regions (149 stretches). <a', '<p class="checked">Verglichen mit live im Spiel gelaufenen Routen liegt die Längenabweichung der Navmesh-Wege im Median bei etwa <b>1,2 %</b> in einem Startgebiet (56 Strecken) und etwa <b>8 %</b> in fünf weiteren Gebieten (149 Strecken). <a'],
  ['>Measurements and unchecked regions<', '>Messwerte und ungeprüfte Gebiete<'],

  // Contributions
  ['>Open-source contributions<', '>Open-Source-Beiträge<'],
  ['<p>While working with <a href="https://github.com/rlaope/oh-my-hermes">an open source extension for an AI agent</a>, I reported or fixed bugs. The three fixes were merged through <a href="https://github.com/rlaope/oh-my-hermes/pull/4090">#4090</a>, where the maintainer bundled them and added one more commit to complete them.</p>', '<p>Bei der Arbeit mit <a href="https://github.com/rlaope/oh-my-hermes">einer Open-Source-Erweiterung für einen KI-Agenten</a> habe ich Fehler gemeldet oder behoben. Der Maintainer bündelte und mergte die drei Fixes in <a href="https://github.com/rlaope/oh-my-hermes/pull/4090">#4090</a> und vervollständigte sie mit einem Commit.</p>'],
  [', merged<br>from issue <a', ', gemergt<br>aus Issue <a'],
  ['>Disabled agent skills were still recommended<', '>Deaktivierte Skills wurden trotzdem empfohlen<'],
  ['>Hints added to the prompt still suggested skills that were disabled in the agent.<', '>Hinweise im Prompt schlugen weiterhin Skills vor, die im Agenten deaktiviert waren.<'],
  ['>Hints now skip every skill that is disabled in the agent.<', '>Die Hinweise lassen jetzt alle im Agenten deaktivierten Skills weg.<'],
  ['>Installed AI provider plugin went unrecognized<', '>Installiertes KI-Provider-Plugin blieb unerkannt<'],
  ['>A provider plugin for cloud models was treated as a local model with a reduced toolset.<', '>Ein Plugin für Cloud-Modelle wurde als lokales Modell behandelt und bekam weniger Tools.<'],
  ['>It is recognized by its real provider name and keeps the full cloud toolset.<', '>Es wird an seinem echten Provider-Namen erkannt und behält alle Cloud-Tools.<'],
  ['>Cleanup command could hit the wrong profile<', '>Cleanup konnte im falschen Profil löschen<'],
  ['>Running cleanup on one profile could delete skills from another.<', '>Der Cleanup-Befehl für ein Profil konnte Skills aus einem anderen löschen.<'],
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
      <li><a href="https://github.com/rhgo1749/hermes-antigravity-acp/issues/272">A startup bug in an AI provider plugin after a fresh install</a> was fixed in v0.13.8.</li>
      <li><a href="https://github.com/rlaope/oh-my-hermes/issues/4078">Skill groups that saved no prompt space</a> were addressed by the maintainer in <a href="https://github.com/rlaope/oh-my-hermes/pull/4095">#4095</a>.</li>
    </ul>
  </div>`, `<div class="split also">
    <h3>Außerdem gemeldet</h3>
    <ul>
      <li><a href="https://github.com/rhgo1749/hermes-antigravity-acp/issues/272">Ein Startfehler in einem KI-Provider-Plugin nach frischer Installation</a> wurde in v0.13.8 behoben.</li>
      <li><a href="https://github.com/rlaope/oh-my-hermes/issues/4078">Skill-Gruppen, die keinen Platz im Prompt sparten</a>, hat der Maintainer in <a href="https://github.com/rlaope/oh-my-hermes/pull/4095">#4095</a> angepasst.</li>
    </ul>
  </div>`],
  ['>In progress: Kraftkern<', '>In Arbeit: Kraftkern<'],
  ['<p class="prose">Kraftkern is a strength-training app that works offline and shows the muscles you train in 3D. It uses a Rust core and a Flutter interface. The code is private.</p>', '<p class="prose">Kraftkern ist eine App fürs Krafttraining mit Rust-Kern und Flutter-Oberfläche. Sie läuft offline und zeigt die trainierten Muskeln in 3D. Der Code ist privat.</p>'],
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
