# P2 · Prüfbericht für GitBucket und INTERLIS

Stand 29. Dezember 2026 · [Einrichtung und Rückweg](PRIMER.md) · [Labor](http://localhost:8080/__theme/lab.html#repo)

## Plan, Ausgangslage und Phasenreviews

Alle drei Arbeitsbäume waren auf main sauber, einschliesslich unversionierter Dateien. Lokaler Arbeitsbranch jeweils codex/p2-gitbucket-primer. Vergleichsbasis für alle Diffs und Nachtests.

| Repository | Ausgangscommit |
|---|---|
| gitbucket-infra | 62a94776436cfe6b8beb3a101fd2af48ad441ef9 |
| gitbucket-modern-theme-plugin | 763681a4338dc31d4d012233fac3ef1edd486093 |
| gitbucket-interlis-plugin | 12ea9b6e1b00941de84b2bf44e6e7bb0293d7fd3 |

| Phase | Arbeit und überprüftes Ergebnis | Review |
|---|---|---|
| P2.0 | Bestehende Dienste, Mount, Init, HTML, Rollen, Plugin, Logs und Testmodelle inventarisiert. 20 Baseline-Bilder. JAR und Einstellungen beider Instanzen gesichert, Ausgangsbuild integriert geprüft. | Getrennte Volumes, Konten und Browserkontexte. Kollidierende Cookies und instabile Layoutmessung reproduziert. |
| P2.1 | Exakte Pakete, Tokens, SVG und MIT-Texte versioniert. Hostrollen mit unabhängigen Fallbacks. | Erzeugung zweimal bytegleich. HTTP/MIME, Lockfile und aufgelöste Variablen geprüft. Standalone-SVG mit beiden Ladereihenfolgen. |
| P2.2 | Gleichursprünglichen Frame vorab getestet. Native Doppel-Injektion erkannt. Entwurf, Query und Fragment, Viewer-Auswahl, Baum-Suche, Pan und Zoom geprüft. | Zwei Wechselzyklen, zweiter Kontext, echte Anmeldung im Frame, direkter Tab, Reload, fehlende Ressourcen und blockierter Speicher. Kein neuer Analyseaufruf oder Worker beim Farbwechsel. Siehe R01. |
| P2.3 | Shell, Tabellen, Diskussionen, Erfassung und Diff auf Light abgestimmt. Viewer, Katalog, Source und Admin real auf 8080 geprüft. | Schriftgrade und Abstände nachgemessen. Weisse Tabellenflächen, schwache Dateipfade, klickbare Ziele und Syntax korrigiert. |
| P2.4 | Dark und System auf denselben Komponenten und dem laufenden SVG geprüft. | Alle drei Einstellungen mit heller und dunkler Präferenz, dynamische Änderung und Reload. Kontrastkorrekturen an Diff, Toolbar und Status. |
| P2.5 | Zuerst Gesamtbreite, Dichte und Hierarchie, danach Schrift, Ausrichtung, Icons und Interaktionszustände verglichen. | 9 Motive × 4 Varianten. Revision, Rollen, SVG-Transformation, Bildmasse, Dekodierung, Tausch und Zoom geprüft. |
| P2.6 | Reale Kerntests, Plugin-Workflows, WebKit, axe und schmale Ansichten. | Fehlerfälle nachgestellt, Messungen nach Laden der Schriften und Übergänge wiederholt. Verbleibende Semantikbefunde siehe B01. |
| P2.7 | Betrieb, direkte Einbindung, Rückkehr, gemeinsame Rollen und Redmine-Grenzen dokumentiert. | Drei READMEs und AGENTS, vier bestehende Skills, keine Skill-Kopien. Separater Neuaufbau, Neustart und Import-Rückweg getestet. |

### Laufzeit und Beweismittel

GitBucket 4.48.0 mit dem offiziellen WAR unter Java 25.0.5.1. Caddy auf 127.0.0.1:8080, Original direkt auf 127.0.0.1:8081. Die Hauptinstanz nutzt den lesenden Mount und behält Neutral. Im Head wurden unter anderem Bootstrap 3.4.1, AdminLTE 2.4.2, Octicons 4.4, Font Awesome, GitBucket und Tipped sowie der Inline-Import und /user.css festgestellt. Das Framing funktionierte ohne Änderung an CSP oder Schutzheadern. Getrennte Sessions sind nötig. Ein Aufruf von 8081 im selben Profil konnte die Anmeldung auf 8080 verdrängen.

Lokale Baselines und Logs liegen im privaten Arbeitsverzeichnis ausserhalb der Repos (pre und finalpost). Neutral 8080 und Original 8081 jeweils als mira und für Admin als root, 1440 × 900, nach document.fonts.ready. Von 20 Bildern waren 18 bytegleich. Ausschliesslich im Katalog gab es auf 8080 eine Pixelspalte bei x=1390, y=292–321 und auf der unveränderten 8081 eine Pixelzeile bei y=278, x=1096–1209. Keine verschobenen Inhalte oder Bedienunterschiede. Keine geänderte Toleranz oder überschriebene Baseline. modern.css, lokale Fonts und generierter Katalog blieben unverändert.

| SHA-256 | Objekt |
|---|---|
| e53cc69ef160d0872cca1c638158a727d5a56a2f8404ac337ea2c143834a1be0 | modern.css lokal und über HTTP |
| 729af0697c92624740f201946e529ad62f62237882b50506fb174f81658740ac | JAR vor P2 auf beiden Ports, weiterhin auf 8081 |
| b8fc835e2401870c202fa013473d1513ff724af40b2b56ba0f7abd29536713ee | letzter Build und Installation in gitbucket-dev-gitbucket-1 |
| 1750d9ffe8bf1b3d59ab3b23592e6d60d0c0ef734ae7aa36dd2aa2cc21e4193e | interlis-settings.json auf beiden Instanzen vor und nach den Tests |
| 504ab25ba5046b667b7dbd62825a05cedcf8ae3746dae22e73d4fe16807860ee | gitbucket.conf auf 8080 vor und nach den Tests |

Plugin-Liste und PluginWatchThread geprüft. viewer.css, viewer.js und worker.js aus dem JAR stimmen jeweils per SHA-256 mit den Antworten unter /plugin-assets/interlis/ überein. Der gleiche aktuelle Plugin-Stand wurde in allen vier Varianten auf 8080 geprüft. Die 8081-Referenz hatte schon einen Viewer. Keine Installation dort. Das Demo-Modell verwendet die Revision 32c83a79b6fdf2039fee5594fbe7a6fff533c3cb. Zusätzlich wurden das fehlerhafte model/parcels.ili und isolierte vollständige und partielle Compiler-Ausgaben geprüft.

### Plugin-Inventar

Zeilen im Ausgangsstand des Plugin-Repositorys. Der bisherige Neutral-Vertrag S01–S14 bleibt gültig. Die [Zuordnung für Primer](../src/theme/primer/plugins.css) liegt ausschliesslich beim Theme.

| Ort | Einordnung |
|---|---|
| plugin/src/main/scala/Plugin.scala 24–26, 44–47, 94–103 | Renderer, lokale Assets, Light DOM, Menü und serverseitig geschützte Administration. Unverändert. |
| viewer/src/viewer.css 1–24, 44, 76–85, 392–395, 736–760, 799–930 | Oberflächen, Fallbacks, Fokus, Tabs, Overlay, Bootstrap-Elemente, Disabled und Metadaten. Keine globale Stiländerung durch das Plugin. |
| viewer/src/viewer.css 299–351 | Drei feste Syntaxwerte und weisser Hintergrund waren die Lücke. Papier und Syntax übernehmen Rollen mit bisherigen Defaults. Schlüsselwörter zusätzlich fett. |
| viewer/src/viewer.css 566–583, 695–718 und viewer/src/diagram.css 1–26 | SVG-Flächen, Linien, Marker, Auswahl, Textkontur und innenliegender Tastaturfokus folgen CSS-Variablen. |
| viewer/src/diagram/interactive.ts 68, 89, 120 | Radius und Marker-Geometrie sowie funktionale Schwarz-Weiss-Maske beibehalten. |
| viewer/src/diagram/export.ts 34, 51–61 und download.ts 106–178 | Inline-Stile im Export, druckbare helle Palette, Beschriftungen, Warnung und Trenner explizit geregelt. Ohne Blatt bleibt der Download transparent. |
| plugin/src/main/resources/ili/catalogue.css | Eigenständige Offline-Ausgabe mit eigener Palette. Kein dynamischer Host. |

## Referenz und visueller Vergleich

Öffentlich und ohne Anmeldung am 29.12.2026 in Chromium 161.0.8219.4 auf macOS ARM, 1440 × 900, 100 %, en-US, Light. Playwright 1.66.1 mit Node 22.23.1. GitHub liefert öffentlich einen schwarzen Marketing-Header. Dark orientiert sich an den offiziellen Dark-Primitives. Keine private oder angemeldete GitHub-Referenz. Der New-Issue-Vergleich verwendet die öffentliche Komponentenreferenz. Die Repository-Referenz zeigte für einzelne Commit-Metadaten noch Ladeplatzhalter. Keine typografische Ableitung aus Platzhaltern.

| Ansicht / Quelle | GitHub bzw. Ziel | Original / Neutral | Primer und Entscheidung |
|---|---|---|---|
| [Repository](https://github.com/edigonzales/interlis-compiler), Weiterleitung von interlis-java | Body 14/21 px, 400, #1f2328. Dateizeile 41 px, Einzug 16 px. | Body 14/20 und 16/24. Dateizellen 37 und 39 px. | Body 14/21, 400, #1f2328. Zeile 41 px. System-Stack ohne externe Mona-Sans-Datei, daher kleine Laufweitenunterschiede. |
| [Navigation](https://github.com/primer/react) | Öffentlich 68 px. Ziel helle Produktshell um 64 px mit 16-px-Icons. | 50 und 56 px. | Kopfbereich 65 px inkl. Rahmen. Sidebar bleibt wegen vorhandener AdminLTE-Navigation vertikal. Inhalt bei 1440 px 1210 px breit, auf grossen Geräten maximal 1344 px. |
| [Issues](https://github.com/primer/react/issues) | Titel 16/24 px, 500 | 16,8/24, 700 und 15/21, 600 | 16/24, 500. Filter und Prioritäten bleiben in der bestehenden Tabellenstruktur. Weniger Einträge durch die kleine Demo. |
| [Issue-Detail](https://github.com/primer/react/issues/9422) | 32/40 px, 400. Kommentare in kompakter Textgrösse. | Kommentar 14/20 und 16/24 | Titel 32/40, 400. Kommentare 14/21. Die Panelstruktur und Reihenfolge der Metadaten folgen GitBucket. |
| [Eingabe](https://primer.style/product/components/text-input/) | Ziel 32 px, Radius 6 px | Suchfeld 34/0 und 36/4 px | Suche und Titel 32/6 px, Buttons regulär 32 px. Write/Preview und bestehende Upload-Steuerung bleiben erhalten. |
| [PR-Diff](https://github.com/primer/react/pull/9513/files) | Titel 32/40, 400. Ziel kompakte, getrennte Zeilen- und Nummernflächen. | Neutral 13/20 px im Diff | Code 12/20 px, Plus und Minus neben der Farbfläche, lokales Scrollen. GitBuckets Hunk- und Review-Markup bleibt sichtbar. |
| [Primer](https://primer.style/) und bisheriger Viewer | Keine direkte GitHub-Entsprechung für UML und Katalog | Source 13/20, helle Druckfarben | Source 13/24, UML-Titel 15/21, 600. Geometrie erhalten. Tabellen im Katalog scrollen bei Bedarf separat. |

Die Weboberfläche verwendet 1-px-Rahmen und die Primer-Flächen #ffffff / #f6f8fa bzw. #0d1117 / #151b23. Auf den Grundflächen ergeben sich für regulären Text 15,80:1 und 17,39:1, für Metadaten 6,11:1 und 6,50:1. Starke Eingaberahmen auf der gedämpften Fläche erreichen 3,24:1 und 3,26:1. Die Markenfarben von Benutzerdaten und Avataren bleiben erhalten. Beliebige benutzerdefinierte Labelkombinationen sind nicht vollständig prüfbar. Der separate Ace-Editor behält seine auswählbare Farbgebung. Die helle Darstellung im Editor kann in Dark sichtbar bleiben.

## Gesamtreview

Nach P2.7 getrennt aus Architektur-, Engineering- und UI-Sicht geprüft. Vier unabhängige Read-only-Reviews betrafen Architektur und Lizenzen, Gestaltung, Funktion und Accessibility sowie das Zusammenspiel mit INTERLIS. Grundlage waren die vollständigen Diffs gegen die Ausgangscommits, die installierten Dateien, reale Screenshots und die Tests. Die folgenden Tabellen führen gleichartige Hinweise aus den Phasen und dem Gesamtreview zusammen.

T steht für gitbucket-modern-theme-plugin, V für gitbucket-interlis-plugin und I für gitbucket-infra. Schweregrade beziehen sich auf die Auswirkung vor der Korrektur.

| ID / Schwere | Repo und Fundstelle | Reproduktion, Erwartung und Beobachtung | Korrektur, Nachtest und Status |
|---|---|---|---|
| R01 Hoch | V viewer/src/viewer.ts, ResizeObserver | In Baum.ili zoomen und verschieben, dann Neutral → Light. Ein Fit bei neuem Innenabstand verlor die Position. Die erste Korrektur nur über Fensterbreite liess beim Öffnen der Sidebar rund 90 px rechts verschwinden. Die Paneelbreite unterscheidet sich je Theme um 2 px. | Verfügbare Breite ausserhalb des gepolsterten Inhalts beobachten, 2 px Skin-Differenz im GitBucket-Container ignorieren. Standalone beobachtet weiterhin den Host. Echte Zoom- und Pan-Änderungen vor dem Wechsel belegt. SVG-Transformation nach Transition identisch, Zeichnung nach Sidebar-Wechsel im sichtbaren Bereich. Behoben. |
| R02 Mittel | T primer/plugins.css, Source L5 | MANDATORY TEXT*80 in Light. Unterschiedliche Rollen hatten für Typ und Literal denselben Farbwert. | Entity statt entityTag für Typen, drei gemessene Farben und Gewicht 700 in beiden Modi und vier Sprachen. Behoben. |
| R03 Mittel | T primer/content.css und plugins.css | Dateipfad und Diffstat zu blass, Kommentaraktion und Source-Zeilenlinks unter Zielgrösse. | Muted-Token und 24-px-Ziele. Axe-Nachtest ohne diese Befunde. Behoben. |
| R04 Niedrig | T primer/shell.css, Kopfzeile | In Dark waren beide Menükeile durch inline black fast unsichtbar. | Farbvererbung für caret, beide Menüs per Tastatur in Dark geöffnet und geschlossen. Behoben. |
| R05 Mittel | T primer/controls.css, Danger Zone | Für 14-px-Text mindestens 4,5:1 erforderlich. Danger auf der Standard-Buttonfläche in Dark erreichte rechnerisch 4,44:1. | Eigene Primer-Buttonrollen für Ruhe, Hover und Aktiv. Text auf #212830 jetzt 4,82:1. Danger Zone ohne Auslösen einer Aktion betrachtet. Behoben. |
| R06 Mittel | T lab.html und lab.js | Skript blockieren. Bei fehlender Initialisierung blieb ein leerer Frame mit funktionslosen Controls. | Statischer Direktlink und Hinweis bis zum Start. Abbruchtest navigiert erfolgreich zur nativen Seite. Behoben. |
| R07 Mittel | T scripts/primer-assets.mjs und I seed/smoke_test.py | Bei Verlust einer einzelnen SVG-Maske konnte beispielsweise die Kopieraktion vollständig leer erscheinen. | Original-SVGs verlustfrei in die lokale icons.css integriert. Masken und Glyphenersatz laden gemeinsam. CSS-Ausfall stellt Neutral mit Hinweis wieder her. Maskenwert, HTTP und Fehlerfall geprüft. Behoben. |
| R08 Mittel | T tests/primer/workflows.spec.ts und switch.spec.ts | Automatisches Fokussieren belegte die Tabreihenfolge nicht. Katalog, Source und kompakte Detailansicht waren zu schwach geprüft. | Tab und Rückweg mit sichtbarem Fokus, Auswahl, markierte Zeile, Suchtext und sichtbarer Eintrag, offenes Panel bei 390 px und Diagnose in beiden Modi ergänzt. Behoben. |
| R09 Niedrig | T tests/theme.spec.ts und V viewer/test.cjs | Bei bewegter Sidebar wechselten die Koordinaten zwischen Messungen. Vor dem Schriftladen ergab eine Quellzeile 21 statt 20 px. | Avatar und Container im selben Frame messen, Transitionen und Font-Bereitschaft abwarten. Gleiche Sollwerte. Neutral-Einzeltest dreimal und volle Legacy-Suite, Plugin-Nachtest bestanden. Behoben. |
| R10 Mittel | T Tests für Navigation, Report und Sprachvarianten | Bei Wechsel des Fragments ohne Dokumentwechsel falsches Motiv möglich. Direkt nach Resize oder Navigation teils noch Neutral oder Zwischenbreite. Back des Hauptfensters wartete auf falsches Dokument. | Separate Dokumentaufrufe im Report, Prüfung der aufgelösten Werte und der tatsächlichen Geometrie, history.back im Frame. Interaktiver Report und Tastaturpfad bestanden. Behoben. |
| R11 Niedrig | T lab.js, Open directly | Beim Wechsel per Viewer-Fragment blieb das alte Linkziel stehen. Die native erste Login-Weiterleitung kann eine Sitzungskennung im Pfad enthalten. | Direktziel bei Bedienung aktualisieren und Pfadkennung entfernen. Login im Frame, Weiterleitung zu New Issue und direkter neuer Tab mit Neutral geprüft. Behoben. |
| R12 Hoch | V viewer/src/diagram/interactive.ts, WebKit | Von Files zu Baum.ili wechseln. In einzelnen Läufen blieb trotz erfolgreicher Analyse die Zeichenfläche leer. Das Abschalten der Neutral-Regeln während einer OpenMono-Anfrage konnte das einzelne fonts.load dauerhaft offen lassen. Die Messung blockierte vor dem ELK-Aufruf. | Auf die angeforderten Schriften oder die Bereitschaft des aktiven Schriftsatzes warten, dann die aktuellen Fonts für die Messung lesen. Ein Test hält die TTF-Antwort bis zum Wechsel zurück. Vor der Korrektur in WebKit reproduzierbar rot, danach Chromium, WebKit und Firefox grün. Zweimal alle vier WebKit-Tests bestanden. Behoben. |
| R13 Niedrig | T tests/primer/visual.spec.ts, verzögerte Schrift | In einem Chromium-Lauf blockierte die absichtlich angehaltene Schrift den load-Handler des Frames selbst. Der Test wartete dann vor dem eigentlichen Umschaltvorgang. | Die echte Diagrammantwort erst nach dem Frame-Start freigeben, danach die Schrift wie bisher bis zum Farbwechsel verzögern. Keine Zeitpauschale. Gezielter Nachtest in Chromium, WebKit und Firefox erfolgreich. Behoben. |

### Verbleibende Grenzen

| ID / Schwere | Repo und Ansicht | Reproduktion, Erwartung und Beobachtung | Behandlung und Nachtest |
|---|---|---|---|
| B01 Mittel, Bestand | GitBucket Issue #1, T tests/primer/quality.spec.ts | axe findet drei Checkboxen ohne zugehörige Beschriftung unter .task-list-item-checkbox und einen Link ohne Namen unter .markdown-anchor-link. Betroffen sind Original, Light und Dark. | Semantik erfordert eine Korrektur im GitBucket-HTML. Die CSS-Varianten belassen die DOM-Struktur. Vier betroffene Knoten pro Primer-Modus im Nachtest, kein neuer schwerer Befund. Offen im Bestand. |
| B02 Niedrig | T lab.js, Navigation | Beim Laden im Dark-Modus kann vor dem Frame-load oder bei langsamer CSS-Antwort kurz die helle native Seite erscheinen. | Statisches Labor hält die Anwendung sichtbar. Der Wechsel im selben Dokument benötigt keinen Reload. Bei Ausfall eines Imports erscheint der Rückfallhinweis. Grenze akzeptiert. |
| B03 Niedrig | T lab.js, Startlinks und Scrollen | Ein im laufenden Tab geändertes Startfragment lädt keine neue Ansicht. Bei 100 px Scrollhöhe erlaubte Original in der getesteten UML-Ansicht nur 83 px. | Startlinks in neuem Tab öffnen oder erst nach Sichern neu laden. Browser begrenzt Scrollen auf die Seitenhöhe. Bei gemeinsamen 60 px blieb die Position über den gesamten Zyklus stabil. Keine erzwungene Navigation. |
| B04 Mittel, Bestand | I Original-Profil | Abwechselnde Anmeldung auf localhost:8080 und :8081 kann die erste Sitzung ersetzen. | Getrennte Profile verwenden. Kontrolltest mit separaten Browserkontexten erfolgreich. Cookie-Grenze des Hosts bleibt. |

## Testumfang und zweite Durchsicht

- Die getrennte Compose-Demo primer-check auf 18080 wurde mit eigenem Volume aufgebaut und befüllt. Der native Light-Import ergab 14/21 px mit dem Primer-Systemstack. Neutral wurde zurückgestellt, GitBucket neu gestartet und mit 23 Checks geprüft. Danach wurde nur dieses Hilfsprojekt gestoppt. Sein Volume blieb erhalten. Auf den beiden Hauptinstanzen wurden weder Volumes noch Benutzer zurückgesetzt.
- Die Legacy-Suite lief in einer separaten Arbeitskopie mit den ursprünglichen Testdateien und der korrigierten Geometriemessung. Der erste Lauf erreichte 42/43. Die drei gezielten Wiederholungen und der nächste vollständige Lauf mit 43/43 bestanden. Die sechs Offline-Tests sind darin enthalten und wurden zusätzlich im frischen Checkout ausgeführt. Katalogprüfung mit 109 globalen Rollen, 115 Deklarationen und 15 Kontrastpaaren.
- Die Hauptdemo bestand die Smoke-Tests mit 23/23 und 29/29 einschliesslich der optionalen Assets und des eingebauten Renderers. Die CSS- und Skriptantworten wurden auf Status, MIME und Cacheverhalten geprüft. Alle 11 aus icons.css dekodierten SVGs entsprechen den Originaldateien von Octicons. Ein frisches Git-Archiv mit npm ci bestand den Asset- und Dokumentationscheck. Keine neuen Produktabhängigkeiten.
- Für die fünf Kernansichten umfasst ein Chromium-Lauf 70 Kombinationen von Light und Dark mit 320, 390, 768, 1024, 1280, 1440 und 2048 CSS-Pixeln. Getestet wurden Seitenausdehnung, notwendiges internes Scrollen, Konsole, HTTP-Fehler und ausgehende Browseranfragen. Weitere Sichtprüfungen umfassten Dashboard, Login, Suche, Profil, Einstellungen, PR-Konversation, Java-Quelltext, Editor, Danger Zone sowie die unteren Bereiche von README, Diskussion und Diff. Kein destruktiver Button wurde ausgelöst.
- Vergrösserung der Basisschrift auf 200 %, unabhängiger Chromium-Browserzoom per tabs.setZoom auf 200 % im temporären Profil (1440 → 720 CSS-px, kein Seitenüberlauf), reduzierte Bewegung sowie Reflow bei 320 px. Filter → Diskussion → Entwurf → Markdown-Preview → zurück → Menü und Modal per Tastatur. Inhalte wurden nicht veröffentlicht.
- axe-core 4.14.1 lokal, 27 Prüfungen über neun Ansichten mit WCAG-A/AA-Tags bis einschliesslich 2.2 AA. Gezählt wurden betroffene Knoten pro Regel und Ansicht, keine eindeutigen Defekttypen. Original 119, Primer Light 4, Primer Dark 4. Alle vier Plugin-Ansichten und vier der fünf Kernansichten in beiden Primer-Modi ohne gemeldeten Verstoss. B01 bleibt. Die Zahlen sind kein vollständiger WCAG-Nachweis.
- Der Offline-Report prüft 36 echte PNGs, den richtigen Modus per CSSOM, Vergleichsseiten, Zoom und Escape. Alle Varianten pro Motiv nutzen dasselbe offene Dokument. Die Dateiliste wird zusätzlich innerhalb jedes Browsers nach einer Wechselrunde pixelgenau verglichen. Kein Schwellenwert und keine Freigabe neuer Baselines. Die Aufnahmen hängen bei relativen Zeitangaben und Systemschriften von Zeitpunkt und Plattform ab.
- Die Plugin-Prüfung umfasste TypeScript, Java-Integration mit zwölf parallelen Anfragen, isolierten Viewer, beide realen GitBucket-Installationen, Fehlerfälle, Auswahl, Sprachwahl DE/EN/FR/IT, Export, API und Admin-Validierung. Das Plugin bleibt eigenständig. Die Anzeige der Compilerdiagnosen folgt weiterhin Deutsch bzw. Englisch mit englischem Fallback für Französisch und Italienisch.
- Nicht geprüft wurden echtes Safari, Screenreader, vollständige AT- und WCAG-Konformität, alle Dialoge und Editor-Skins, Passwortmanager-Autofill, jede mögliche Nutzerfarbe, Produktionslast, Produktionsdaten und eine tatsächliche Rückinstallation des alten JARs. Firefox deckte nur den verzögerten Schriftwechsel ab. Die Redmine-Anbindung wurde nicht begonnen.

### Prüfung der Korrekturen

Beim zweiten Review wurden die geänderten Dateien aller drei Checkouts einschliesslich der neuen Laufzeitdateien und der Änderungen an bestehenden Tests nochmals mit der Basis verglichen. Im Theme sind Primer Primitives, Octicons, object-assign und axe-core ausschliesslich Entwicklungsabhängigkeiten. Die beiden MIT-Texte sind enthalten. Der Asset-Check lehnt fehlende, veraltete und zusätzliche Dateien ab. Keine Screenshots, Zugangsdaten, Archive oder generierten Testprofile im Diff. GitBucket-WAR, Sicherheitsheader, Initialisierung, Demo-Seed, Compiler und Berechtigungsprüfung blieben unverändert. Auf 8080 antworten die direkte Anwendung, das Demo-Repository, Baum.ili, Labor und beide CSS-Einstiege mit HTTP 200. Auf 8081 ist Original erreichbar.

Die letzte Verifikation verglich die Dateien aus viewer/build, dem installierten Build und den HTTP-Antworten byteweise. Der zweite JAR-Build kann wegen Archivzeitstempeln eine neue Prüfsumme erhalten. Die Installation erfolgte nach dem letzten Build erneut. Der integrierte Browsertest auf 8080 und der Report wurden anschliessend wiederholt. Der letzte Vergleich mit den Vorher-Aufnahmen bestätigte dieselben beiden schmalen Rasterabweichungen im Katalog. Der geschützte Sicherungsordner liegt ausserhalb der drei Repositories und des ausgelieferten Theme-Verzeichnisses.

### Abnahme

Nach den letzten Korrekturen bestanden zwei vollständige Chromium-Läufe direkt hintereinander mit jeweils 23/23 (52,0 und 48,7 Sekunden), WebKit zweimal mit je 4/4 und der gezielte Schriftwechsel in drei Browsern mit 3/3. Das umfasst teilweise dieselben Tests. Report 1/1. Keine Wiederholungsautomatik bei Fehlern. Keine offenen Blocker oder hohen Befunde. Für den lokalen P2-Umfang abgenommen mit den ausgewiesenen Grenzen B01–B04.
