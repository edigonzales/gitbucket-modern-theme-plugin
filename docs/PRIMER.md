# Primer im optionalen Entwicklungslabor

Für das reguläre P3-Image gilt die [Build-Anleitung](../README.md). Primer funktioniert dort direkt und folgt der Systemeinstellung. Diese Seite beschreibt das getrennte Vergleichslabor für die Entwicklung.

[Labor](http://localhost:18085/__theme/lab.html#repo) · [Baum.ili](http://localhost:18085/__theme/lab.html#baum) · [Administration](http://localhost:18085/__theme/lab.html#admin) · [Prüfbericht](PRIMER_REVIEW.md)

## Start und Rückweg

Die drei Checkouts liegen nebeneinander. Für das Labor eine eigene Shell verwenden. Für die Oberfläche genügen Git und Docker Compose. Im Workspace ausführen.

```sh
cd gitbucket-infra
export COMPOSE_FILE=compose.yaml:compose.lab.yaml
export GITBUCKET_PORT=18085
docker compose config --quiet
docker compose up -d --build --wait
./scripts/seed.sh
./scripts/smoke-test.sh
open http://localhost:18085/__theme/lab.html
```

Für die Demo bei Bedarf zuerst [direkt anmelden](http://localhost:18085/signin). Die synthetischen Konten stehen im [Infra-README](../../gitbucket-infra/README.md). Für die Diskussionen und Entwürfe dient mira, für die Administration root. Auf [Repository](http://localhost:18085/__theme/lab.html#repo), [Issues](http://localhost:18085/__theme/lab.html#issues), [Detail](http://localhost:18085/__theme/lab.html#issue), [New Issue](http://localhost:18085/__theme/lab.html#new) oder [Diff](http://localhost:18085/__theme/lab.html#diff) **Primer** wählen und **Light**, **Dark** oder **System** einstellen. Mit **Hide controls** lässt sich die Leiste einklappen. **Original** zeigt dieselbe Installation ohne Zusatztheme. **Reset** löscht die lokale Wahl und stellt Neutral wieder her. Schliessen des Labors beendet die Vorschau. Direkte Links und neue Tabs verwenden die serverweite Vorgabe.

Das Profil Original auf [8081](http://localhost:8081/datenwerkstatt/civic-data) hat ein eigenes Volume. Bei Bedarf in infra in einer separaten Shell ohne Laborvariablen mit `docker compose --profile original up -d gitbucket-original` und bei fehlenden Demo-Daten mit `./scripts/seed-original.sh` vorbereiten. Bei paralleler Anmeldung getrennte Browserprofile verwenden. Cookies für localhost gelten portübergreifend. Die Portvariablen heissen GITBUCKET_PORT und GITBUCKET_ORIGINAL_PORT. Ein laufendes Demo-System mit vorhandenen Daten braucht keinen erneuten Seed.

Caddy liefert den schreibgeschützten Mount von src/theme unter /__theme/ mit no-store. Bei leerem Bind-Mount nach einem macOS-Branchwechsel Pfad und THEME_DIR prüfen, `curl -I http://localhost:18085/__theme/modern.css` und analog primer/theme.css testen und bei Bedarf nur `docker compose restart caddy` ausführen. CSS speichern und die Seite nach Sicherung offener Eingaben neu laden. Kein Neustart für einen Variantenwechsel.

**Initialisiertes Volume** · init-theme respektiert vorhandenes userDefinedCss und die einmalige Markierung. Das Labor erwartet den reinen Neutral-Import. Bei eigener oder leerer Vorgabe bleibt die native Seite sichtbar. Für einen unabhängigen Versuch ein eigenes Compose-Projekt mit freiem Port verwenden. Kein Volume löschen.

## Viewer in der lokalen Demo

[Plugin-Anleitung](../../gitbucket-interlis-plugin/README.md) für JDK 25, Node 22/24 und Compiler-Artefakte beachten. Ziel mit `docker compose ps` prüfen. Vor einer Aktualisierung im Plugin-Checkout die vorhandene Version und die Konfiguration ausserhalb von Repository und Webroot sichern. Beispiel für die belegte Standardinstanz mit beiden Dateien.

```sh
cd ../gitbucket-interlis-plugin
container=gitbucket-lab-gitbucket-1
backup=$(mktemp -d "$HOME/gitbucket-interlis-backup.XXXXXX")
docker cp "$container:/var/lib/gitbucket/plugins/gitbucket-interlis-plugin.jar" "$backup/"
docker cp "$container:/var/lib/gitbucket/interlis-settings.json" "$backup/"
shasum -a 256 "$backup"/*
```

Bei Erstinstallation können beide Dateien fehlen. Eine unbekannte Version zuerst zuordnen. Nur für die vorgesehene Testinstanz auf 18085 fortfahren.

```sh
./build.sh
(cd viewer && npx playwright install chromium)
tests/verify.sh
./install-local.sh gitbucket-lab-gitbucket-1
PORT=18085 tests/seed-local.sh
docker logs --tail 40 gitbucket-lab-gitbucket-1
```

Nach dem Laden des Plugins die [Plugin-Liste](http://localhost:18085/admin/plugins) und [Baum.ili](http://localhost:18085/__theme/lab.html#baum) prüfen. Anschliessend im Infra-Checkout in derselben Shell `./scripts/smoke-test.sh --primer` ausführen. Die eigenständigen Tests im Viewer-Repository setzen die früheren Ports und Schriftarten voraus. Für das reguläre Image dient `npm run test:image` im Theme-Checkout.

Für das Plugin-Rollback nur den Zielcontainer stoppen, gesicherte Dateien an ihre ursprünglichen Pfade mit ursprünglichen Rechten zurückkopieren, Zielcontainer starten und Liste, Log und Modell prüfen. Bei Erstinstallation das neue JAR aus dem Plugin-Verzeichnis verschieben. Die Theme-Rückkehr ist davon unabhängig.

## Ladeweg und Vertrag

GitBucket 4.48.0 liefert Bootstrap 3.4.1, AdminLTE 2.4.2, Icon-Fonts und eigene Regeln. Auf der Demo erscheint Neutral zweimal, inline und über /user.css. [lab.js](../src/theme/lab.js) kontrolliert beide Importregeln per CSSOM im gleichursprünglichen Frame. Es deaktiviert sie lokal für Original und nach erfolgreichem Laden für Primer. Zusätzliche Benutzerregeln führen zum Abbruch mit Hinweis. Die Vorschau verwaltet genau einen Link und stellt Attribute und Stylesheet-Zustand wieder her. Beim Dokumentwechsel wird die Wahl erneut angewendet. Die Leiste speichert nur Variante und Modus in gitbucket.preview. Ohne Storage bleibt die Wahl im aktuellen Laborfenster. Startziele sind fest definiert. Der Frame nutzt die normale Sitzung. Keine geänderten GitBucket-Sicherheitsheader.

Der Frame kann vor seinem load-Ereignis kurz Neutral zeigen. Bei defektem Primer-Import bleibt die Seite nutzbar. Nur der Wechsel im geladenen Dokument bewahrt Formulardaten. Die Kürzel wie #baum sind Startlinks. Bei manuell geändertem Fragment im selben Tab bleibt das offene Dokument bis zum Neuladen erhalten. Fokus folgt der Bedienung der Leiste. Bei unterschiedlicher Seitenhöhe begrenzt der Browser Scrollpositionen auf den verfügbaren Bereich.

[theme.css](../src/theme/primer/theme.css) lädt lokale Tokens vor shell, controls, content, compact und plugins. Shell begrenzt die Inhaltsbreite und erhält AdminLTE-Navigation. Controls behandelt Zustände, content die fachlichen GitBucket-Ansichten und compact die Umbrüche. Höhere Spezifität und einzelne wichtige Regeln überstimmen Bootstrap, AdminLTE-Statusklassen oder Inline-Positionen. Die wenigen eigenen Rollen unter `--gbp-` steuern Kopfzeile, Seitenabstand und kontrastverstärkte primäre Aktionen. System verwendet data-color-mode=auto mit data-light-theme=light und data-dark-theme=dark sowie der Media Query von Primer. Explizite Modi setzen light oder dark. Native Controls folgen color-scheme.

[plugins.css](../src/theme/primer/components/plugins.css) übersetzt nur auf interlis-viewer und interlis-admin die bestehende Schnittstelle. Neue Komponenten lesen diese Rollen mit lokalen Defaults und kapseln ihre Selektoren unter dem jeweiligen Host.

| Aufgabe | Host-Rollen mit Präfix --gbm- | Primer |
|---|---|---|
| Papier, Panel, Schrift, Kanten | surface, surface-subtle, text, text-secondary, border-subtle | bgColor, fgColor, borderColor |
| Auswahl und Fokus | selection-fg, selection-bg, focus-ring | accent, focus-outline-color |
| Diagnose | warning-fg, error-fg | attention, danger |
| Quelltext | code-keyword, code-type, code-string, code-number, code-comment | prettylights keyword, entity, string, constant, comment |

SVG übernimmt seine Werte über die Diagrammvariablen. [source.css](../src/theme/primer/components/source.css) legt für INTERLIS und die reguläre P3-Quellcodeansicht 12 px Schriftgrösse, 20 px Zeilenhöhe und 16 px Abstand nach der Zeilennummer fest. Bei `any-pointer: coarse` bleiben die Zeilenlinks 24 px hoch. Der Viewer besitzt die Geometrie, Selektion, Diagnose und Druckpalette. Neue Komponenten auch ohne Host und mit wechselnder Ladereihenfolge testen. Neutral folgt weiterhin [dem bisherigen Vertrag](DESIGN_SYSTEM_GITBUCKET.md).

Die drei INTERLIS-Ansichten behalten ihre Fragmentlinks und `aria-current`. [plugins.css](../src/theme/primer/components/plugins.css) setzt die aktive Linie auf die Trennlinie. Bis 480 px **Viewerbreite** entfallen die drei Tab-Symbole gemeinsam und die Beschriftungen dürfen innerhalb der Spalten umbrechen. In der Quellcodeansicht entfallen die Tab-Symbole bereits bis 550 px. Der Kopierknopf zeigt bis 760 px nur das Symbol und behält seine zugängliche Beschriftung. Die Vollbild- und Kopiersymbole sitzen am Button, weil der Viewer beim Umschalten dessen Text und Kindelemente ersetzt.

## Assets, Update und Prüfung

[Primitives](https://github.com/primer/primitives) 11.10.1 und [Octicons](https://github.com/primer/octicons) 19.44.0 sind exakt fixierte Entwicklungsabhängigkeiten. [Generator](../scripts/primer-assets.mjs) und Lockfile bestimmen die Auswahl. Aus dist/css kommen base/size und base/typography, functional/size, spacing, typography und themes/light und dark. Für direkte Links ohne Modusattribut ergänzt der Generator einen Light-Selektor sowie den Dark-Selektor innerhalb von `prefers-color-scheme: dark`. Der Generator bettet die ausgewählten SVGs aus `build/svg` als lokale Masken in `icons.css` ein. Die Zuordnung folgt der jeweiligen Aktion. GitBucket verwendet beispielsweise dieselbe alte Klasse für Desktop-Klonen und den INTERLIS-Export. Im Primer-Theme erhalten diese Aktionen `desktop-download` und `download`. Andere Glyphen bleiben bei GitBuckets Octicons und Font Awesome. Die Systemschrift stammt vom Gerät. Beide MIT-Texte liegen bei [den Laufzeitdateien](../src/theme/primer/vendor/primer/). [Primer React](https://github.com/primer/react) 38.50.0 und [Primer CSS](https://github.com/primer/css) 22.3.5 dienten dem Vergleich. axe-core wird nur für Tests lokal geladen.

Für Updates Paketversionen, engines, Lizenz, Exportpfade, Modusselektoren und geänderte Rollen prüfen. Mit `npm install -D --save-exact` nur die beiden gewählten Versionen aktualisieren. `npm run primer:assets` zweimal ausführen, Dateihashes vergleichen und Lockfile, SVG-, CSS- und Lizenzdiff prüfen. Änderungen zusammen einchecken. Für den Normalbetrieb sind alle Dateien vorhanden.

Im Theme-Checkout mit beiden laufenden Instanzen und aktuellem Viewer auf 18085 ausführen.

```sh
export GITBUCKET_URL=http://localhost:18085
npm ci
npm run test:install
npm run primer:check
npm run test:primer
npm run primer:report
npx playwright install webkit
npx playwright test tests/primer/visual.spec.ts --browser=webkit
node scripts/design-system.mjs --check
npx playwright test tests/design-system.spec.ts
```

GITBUCKET_URL und GITBUCKET_ORIGINAL_URL überschreiben die lokalen Testziele. [Reportvorlage](../tests/primer/report.html) und Tests sind versioniert. Lokal primer-report/index.html öffnen, Ansichten und beide Seiten wählen, per Klick in Originalgrösse prüfen. Messungen in measurements.json und axe-Befunde in axe.json liegen daneben. Nur mit synthetischen Demo-Einstellungen erzeugen. Keine Browserdaten oder Bilder veröffentlichen. Neutral mit `npm run test:theme` separat in einer Arbeitskopie gegen ein isoliertes Demo-Volume prüfen. Diese Suite betätigt das globale Adminfeld und schreibt Screenshots.

## Übertragbarkeit auf Redmine

Wiederverwendbar sind das geprüfte Tokenpaket, SVGs samt Lizenzen, Farbmodusattribute, Messverfahren und der Bildvergleich. Redmine braucht eigene Selektoren, Navigation, Rollen, Formulare und Testdaten. Erst dessen native Einbindung prüfen. Die doppelte CSS-Injektion, AdminLTE, Caddy-Pfade und der INTERLIS-Adapter sind GitBucket-spezifisch.
