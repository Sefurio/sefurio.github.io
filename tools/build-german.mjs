// Writes de/index.html from index.html. Run it last, after build-mesh.mjs and build-diagram.py.
// Every entry must match, and tests/german.test.mjs fails if any text stays English by accident.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const HERMES = 'https://github.com/rlaope/oh-my-hermes', ACP = 'https://github.com/rhgo1749/hermes-antigravity-acp';

const GERMAN = [
  // Head
  ['<html lang="en">', '<html lang="de">'],
  ['<title>Sefu (@Sefurio): AI engineering and open-source fixes</title>', '<title>Sefu (@Sefurio): AI Engineering und Open-Source-Fixes</title>'],
  ['Sefu builds tools with AI agents, in whatever language the job needs, and fixes real-world bugs in open-source projects.', 'Sefu baut Werkzeuge mit KI-Agenten, in der Programmiersprache, die zur Aufgabe passt, und behebt echte Fehler in Open-Source-Projekten.'],
  ['AI engineering, in whatever language the job needs. Real-world bug fixes in open source.', 'AI Engineering, in der Programmiersprache, die zur Aufgabe passt. Echte Bugfixes in Open Source.'],
  ['<link rel="canonical" href="https://sefurio.github.io/">', '<link rel="canonical" href="https://sefurio.github.io/de/">'],
  ['<meta property="og:url" content="https://sefurio.github.io/">', '<meta property="og:url" content="https://sefurio.github.io/de/">'],
  ['<meta property="og:locale" content="en_US">', '<meta property="og:locale" content="de_DE">'],
  ['assets/og.jpg', 'assets/og-de.jpg'],
  ['Illustrated portrait of Sefu in black sunglasses and a black hoodie, next to the name Sefu.', 'Illustriertes Porträt von Sefu mit schwarzer Sonnenbrille und schwarzem Hoodie, daneben der Name Sefu.'],

  // Header
  ['Skip to content', 'Zum Inhalt'],
  ['aria-label="Sections"', 'aria-label="Abschnitte"'],
  ['>How I work<', '>So arbeite ich<'],
  ['<a href="#contributions">Contributions</a>', '<a href="#contributions">Beiträge</a>'],
  ['<a class="lang" href="de/" lang="de" hreflang="de">Deutsch</a>', '<a class="lang" href="../?en" lang="en" hreflang="en">English</a>'],
  ['Illustrated portrait of Sefu with a shaved head, black sunglasses, a tattooed neck and a black hoodie, in front of red technical sketch lines.', 'Illustriertes Porträt von Sefu mit rasiertem Kopf, schwarzer Sonnenbrille, tätowiertem Hals und schwarzem Hoodie vor roten technischen Skizzenlinien.'],
  ['>AI engineering, in whatever language the job needs.<', '>AI Engineering, in der Programmier&shy;sprache, die zur Aufgabe passt.<'],
  ['I build tools with AI agents and fix real-world bugs in the open source I use every day.', 'Ich baue Werkzeuge mit KI-Agenten und behebe echte Fehler in der Open-Source-Software, die ich täglich nutze.'],
  ['>Sefurio on GitHub<', '>Sefurio auf GitHub<'],
  ['>See the work<', '>Zu den Projekten<'],
  ['Germany (CET/CEST)', 'Deutschland (MEZ/MESZ)'],
  ['data-play="Play animation"', 'data-play="Animation starten"'],
  ['>Pause animation<', '>Animation anhalten<'],

  // How I work
  ['Repro first', 'Erst reproduzieren'],
  ['Before a fix, I have exact steps that trigger the bug and the line that causes it.', 'Vor einem Fix kenne ich die genauen Schritte, die den Fehler auslösen, und die Zeile, die ihn verursacht.'],
  ['The steps in #272', 'Die Schritte in #272'],
  ['Positive and negative tests', 'Positive und negative Tests'],
  ['One shows the fix works. One shows that cases it should not touch stay the same.', 'Einer zeigt, dass der Fix wirkt. Einer zeigt, dass Fälle, die er nicht betreffen soll, gleich bleiben.'],
  ['Both kinds in #4081', 'Beide Arten in #4081'],
  ['Independent review', 'Unabhängige Prüfung'],
  ['Before I open a pull request, the diff gets a separate review. The request says what was not tested.', 'Bevor ich einen Pull Request öffne, wird der Diff unabhängig geprüft. Im Pull Request steht, was nicht getestet wurde.'],
  ['What #4082 left untested', 'Was in #4082 ungetestet blieb'],

  // Swiftpath
  ['Swiftpath works out fast leveling routes for World of Warcraft: Forever 1.60.1. It reads the ground from the game client, builds a 3D navigation mesh with Recast and Detour, and searches for a fast quest order.', 'Swiftpath berechnet schnelle Level-Routen für World of Warcraft: Forever 1.60.1. Es liest das Gelände aus dem Spiel-Client, baut daraus mit Recast und Detour ein 3D-Navigationsnetz und sucht eine schnelle Reihenfolge für die Quests.'],
  ['Technical handoff notes', 'Technische Übergabe'],
  ['Open source, GPL-3.0. No longer developed. Built partly on Polestar’s data and code, and free for Polestar and anyone else to reuse.', 'Open Source, GPL-3.0. Wird nicht weiterentwickelt. Baut zum Teil auf Daten und Code von Polestar auf und darf von Polestar und allen anderen weitergenutzt werden.'],
  ['A 3D navigation mesh of a small island. A route leads from a plateau down a one-way drop to a goal below the cliff.', 'Ein 3D-Navigationsnetz einer kleinen Insel. Eine Route führt von einem Plateau mit einem Sprung nach unten zu einem Ziel unter der Klippe.'],
  ['>Reverse route<', '>Route umkehren<'],
  ['>Move goal<', '>Ziel versetzen<'],
  ['Synthetic terrain, simplified Swiftpath rules.', 'Künstliches Gelände, vereinfachte Swiftpath-Regeln.'],
  ['Click the terrain to move the goal.', 'Ein Klick ins Gelände versetzt das Ziel.'],
  ['Walkable, to 45°', 'Begehbar, bis 45°'],
  ['Steep, 45–50°', 'Steil, 45–50°'],
  ['Downhill only, 50–70°', 'Nur abwärts, 50–70°'],
  ['</i>Blocked<', '</i>Gesperrt<'],
  ['</i>Swim<', '</i>Schwimmen<'],

  // Diagram
  ['>Swiftpath architecture<', '>Aufbau von Swiftpath<'],
  ['The world reader takes terrain, buildings and water from the installed game client. From that, C++ with Recast and Detour builds a 3D navigation mesh, and Rust adds one-way drops. The route solver uses walking times from the mesh and writes the leveling guides for the Lua addon. A compact travel map also goes from the mesh to the addon, for routing in the game. The companion app reads what the addon saved and shows how each session went.', 'Der Weltdaten-Leser holt Gelände, Gebäude und Wasser aus dem installierten Spiel-Client. Daraus baut C++ mit Recast und Detour ein 3D-Navigationsnetz, Rust ergänzt Sprünge nach unten. Der Routenplaner nutzt die Laufzeiten aus dem Netz und schreibt die Level-Anleitungen für das Lua-Addon. Eine kompakte Reisekarte geht außerdem vom Netz an das Addon, für Routen im Spiel. Die Begleit-App liest, was das Addon gespeichert hat, und zeigt, wie jede Sitzung gelaufen ist.'],
  ['>World reader<', '>Weltdaten-Leser<'],
  ['>Reads terrain, buildings<', '>Liest Gelände, Gebäude<'],
  ['>and water from the game<', '>und Wasser aus dem Spiel<'],
  ['>3D navigation mesh<', '>3D-Navigationsnetz<'],
  ['>Slopes, water, elevators<', '>Hänge, Wasser, Aufzüge<'],
  ['>and one-way drops<', '>und Sprünge nach unten<'],
  ['>C++ and Rust<', '>C++ und Rust<'],
  ['>Route solver<', '>Routenplaner<'],
  ['>Annealing over a quest<', '>Annealing über Quest-<'],
  ['>and combat simulator<', '>und Kampfsimulator<'],
  ['>Swiftpath addon<', '>Swiftpath-Addon<'],
  ['>Guides and a waypoint<', '>Anleitungen und ein<'],
  ['>arrow inside the game<', '>Wegpfeil im Spiel<'],
  ['>Companion app<', '>Begleit-App<'],
  ['>Shows how each<', '>Zeigt, wie jede<'],
  ['>session went<', '>Sitzung gelaufen ist<'],
  ['>compact travel map, for routing in the game<', '>kompakte Reisekarte, für Routen im Spiel<'],
  ['Checked against recorded walks, where 1.0 means the same length: a median path-length ratio of <b>1.012</b> in Durotar and <b>1.080</b> across five more areas.', 'Verglichen mit aufgezeichneten Laufwegen, 1,0 heißt gleich lang: Das Verhältnis der Weglängen liegt im Median bei <b>1,012</b> in Durotar und bei <b>1,080</b> in fünf weiteren Gebieten.'],
  ['All measurements and open points', 'Alle Messwerte und offenen Punkte'],

  // Contributions
  ['>Open-source contributions<', '>Open-Source-Beiträge<'],
  [`I run Hermes Agent with <a href="${HERMES}">oh-my-hermes</a> every day. When something breaks, I report it or send the fix. These three were merged through <a href="${HERMES}/pull/4090">#4090</a>, with one more commit by the maintainer to complete them.`, `Ich nutze Hermes Agent mit <a href="${HERMES}">oh-my-hermes</a> jeden Tag. Geht etwas kaputt, melde ich es oder schicke gleich den Fix. Diese drei wurden über <a href="${HERMES}/pull/4090">#4090</a> übernommen, mit einem weiteren Commit des Maintainers, der sie vervollständigt.`],
  [', merged<br>from issue ', ', gemergt<br>aus Issue '],
  ['>Fix</h4>', '>Lösung</h4>'],
  ['Turned-off skills were still recommended', 'Abgeschaltete Skills wurden weiter empfohlen'],
  ['Skills switched off in Hermes still showed up in the hints.', 'In Hermes abgeschaltete Skills tauchten weiter in den Hinweisen auf.'],
  ['Hints leave out every skill Hermes has turned off.', 'Die Hinweise lassen jeden Skill weg, den Hermes abgeschaltet hat.'],
  ['An installed provider plugin went unseen', 'Ein installiertes Provider-Plugin blieb unerkannt'],
  ['The Antigravity plugin was mistaken for a local model.', 'Das Antigravity-Plugin wurde für ein lokales Modell gehalten.'],
  ['It is detected by its real name and keeps all cloud tools.', 'Es wird an seinem echten Namen erkannt und behält alle Cloud-Werkzeuge.'],
  ['A command could change the wrong profile', 'Ein Befehl konnte das falsche Profil ändern'],
  ['Cleaning up one profile could delete skills from another.', 'Das Aufräumen eines Profils konnte Skills eines anderen löschen.'],
  ['The command stops and prints the exact flag to use.', 'Der Befehl stoppt und nennt genau das nötige Flag.'],
  ['>Show the change<', '>Änderung zeigen<'],
  ['aria-label="Excerpt from ', 'aria-label="Auszug aus '],
  ['>Full diff<', '>Ganzer Diff<'],

  // Problem and fix pictures
  ['Both the active and the turned-off skill lead to the hints.', 'Der aktive und der abgeschaltete Skill führen beide zu den Hinweisen.'],
  ['Only the active skill leads to the hints.', 'Nur der aktive Skill führt zu den Hinweisen.'],
  ['>Skill, on<', '>Skill, an<'],
  ['>Skill, off<', '>Skill, aus<'],
  ['>Hints<', '>Hinweise<'],
  ['The plugin leads to the local model with a reduced toolset.', 'Das Plugin führt zum lokalen Modell mit weniger Werkzeugen.'],
  ['The plugin leads to the cloud with the full toolset.', 'Das Plugin führt zur Cloud mit allen Werkzeugen.'],
  ['>Local model<', '>Lokales Modell<'],
  ['>reduced toolset<', '>weniger Tools<'],
  ['>full toolset<', '>alle Tools<'],
  ['Cleaning up the work profile leads to the personal profile.', 'Das Aufräumen des Arbeitsprofils führt zum privaten Profil.'],
  ['The command stops before it reaches either profile.', 'Der Befehl stoppt, bevor er eines der Profile erreicht.'],
  ['>Clean up<', '>Aufräumen<'],
  ['>work profile<', '>Arbeitsprofil<'],
  ['>Work<', '>Arbeit<'],
  ['>Personal<', '>Privat<'],

  // Rest
  [`Also reported: <a href="${ACP}/issues/272">a provider plugin that could not start</a>, fixed in v0.13.8. <a href="${HERMES}/issues/4078">Skill groups that saved no prompt space</a>, built by the maintainer in <a href="${HERMES}/pull/4095">#4095</a>. <a href="${HERMES}/issues/4079">An iPhone view and macOS tool bridge</a>, not planned for now.`, `Außerdem gemeldet: <a href="${ACP}/issues/272">ein Provider-Plugin, das nicht starten konnte</a>, behoben in v0.13.8. <a href="${HERMES}/issues/4078">Skill-Gruppen, die keinen Platz im Prompt sparten</a>, vom Maintainer gebaut in <a href="${HERMES}/pull/4095">#4095</a>. <a href="${HERMES}/issues/4079">Eine iPhone-Ansicht und eine Tool-Brücke für macOS</a>, vorerst nicht geplant.`],
  ['Currently building: Kraftkern', 'Gerade in Arbeit: Kraftkern'],
  ['An offline-first strength-training app with a Rust core, a Flutter interface and a 3D view of the muscles being trained. The code is private.', 'Eine Krafttraining-App, die auch offline läuft, mit Rust-Kern, Flutter-Oberfläche und einer 3D-Ansicht der trainierten Muskeln. Der Code ist privat.'],
  ['Find me on GitHub', 'Zu meinem GitHub-Profil'],
  ['No cookies, no tracking, no ads.', 'Keine Cookies, kein Tracking, keine Werbung.'],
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
