# GitBucket und Plugins · Umsetzungsleitfaden

Dieser Leitfaden gilt für Datenwerkstatt Neutral. Für Light, Dark, System und die Anbindung an INTERLIS gilt zusätzlich die separate [Primer-Anleitung](PRIMER.md).

**Fassung 1.0 · GitBucket 4.48.0 · Bootstrap 3.4.1 · AdminLTE 2.4.2**

Dieser Leitfaden konkretisiert den [verbindlichen Standard](DESIGN_SYSTEM.md) für das [Theme](../src/theme/modern.css). [Offline-Vorschau](design-system.html) · [Alle Variablen](#variablen) · [Plugin-Beispiel](#plugin) · [Prüfverfahren](#pflege)

Die Basis ist [1d6cc89](https://github.com/edigonzales/gitbucket-modern-theme-plugin/tree/1d6cc8914801e0bbf6ee667d3991332349d1331c). Im administrativen Feld für eigenes CSS lädt `@import url(/__theme/modern.css);` das Theme. Die Oberfläche benötigt keinen Build. Das Theme überschreibt Regeln der Anwendung. Der isolierte Wert einer Variablen erklärt deshalb allein noch keine tatsächlich sichtbare Grösse.

<a id="nachweise"></a>

## 1. Von der Regel zum Prüffall

Die Kennungen stammen aus dem gemeinsamen Standard. Die Links zeigen die zugehörige CSS-Stelle. Für Interaktionen und DOM-Prüfungen gelten die [Playwright-Fälle](../tests/theme.spec.ts). Die Matrix nennt die Abnahme pro Oberfläche. Rollen für neue Plugins gelten auch dann, wenn ein altes GitBucket-Template abweicht.

| Regel | Oberfläche und Quelle | Prüfanweisung und erwartetes Ergebnis |
|---|---|---|
| S01 | [Kopf und Inhalt](../src/theme/modern.css#L358), [Seitenleiste](../src/theme/modern.css#L724) | Dashboard aufrufen. Kopf 56 px, Logo und Text dunkel auf `#f3f5f7`. Sidebar 232 px. Menü einklappen und die Icon-Achse mit dem Logo vergleichen. |
| S02 | [Farben und Aliase](../src/theme/modern.css#L76) | Auf der Anmeldeseite Text, Platzhalter, Feldkante und Fokus vor Weiss mit der Kontrasttabelle abgleichen. |
| S03 | [Schriften](../src/theme/modern.css#L15), [Listentitel](../src/theme/modern.css#L2715), [Code](../src/theme/modern.css#L3477) | Feed 14 px, Issue-Link 15 px mit Gewicht 600, README-Lesetext 16 px, Quelltext 13 px OpenMono. Geladene Dateien im Netzwerk prüfen. |
| S04 | [Panels](../src/theme/modern.css#L2175), [Commit](../src/theme/modern.css#L3538) | Commit und Diff öffnen. Genau eine Kante um Kopf und Inhalt. Code-Innenfläche ohne zweiten Rahmen. |
| S05 | [Buttons](../src/theme/modern.css#L1115), [Gruppen](../src/theme/modern.css#L1327) | Bei feinem Zeiger Speichern 36 px und Patch 32 px messen. Patch bleibt 8 px von Unified/Split entfernt. Zwischen den Modi bleibt eine Linie. |
| S06 | [Fokus](../src/theme/modern.css#L353), [Felder](../src/theme/modern.css#L1989) | Mit Tab auf Link und Suche gehen. Am Link gilt `--gbm-focus-ring` (Fokusring `#0b5fff`, 3 px, Abstand 2 px). Am Suchfeld gilt auch per Tab `--gbm-action-bg` (`#2b5c8a`, 3 px, Versatz −1 px). Feldbreite vor und nach Fokus vergleichen. |
| S07 | [Beschriftungen](../src/theme/modern.css#L1808), [Auswahl](../src/theme/modern.css#L1844), [Fehler](../src/theme/modern.css#L2098) | Neues Repository und Einstellungen öffnen. Caption-Abstand 8 px, Checkbox 16 bzw. 20 px, Textabstand 8 px. Fehler 13 px, Gewicht 500. Auf das Label klicken. |
| S08 | [Meldungen](../src/theme/modern.css#L2338), [Badges](../src/theme/modern.css#L1576), [Farbkorrektur](../src/theme/modern.css#L2930) | Einstellungen speichern, Hinweis im Dateifinder vergleichen. Erfolg grün, Information blau. Label-Farben und mehrstellige Zähler testen. |
| S09 | [Dropdown](../src/theme/modern.css#L1757), [Facebox](../src/theme/modern.css#L4176) | Watch und Fork öffnen. Bei 390 px bleiben Optionen und Schliessen im Fenster. Tastatur separat testen. |
| S10 | [Tabs](../src/theme/modern.css#L1503), [Zähler](../src/theme/modern.css#L823) | PR-Tabs durchlaufen. Aktiver Reiter hat eine blaue Linie. Eingeklappte Zähler wachsen bei 1, 12 und 123 nach links. |
| S11 | [Tabellen](../src/theme/modern.css#L2458), [Verwaltung](../src/theme/modern.css#L2604) | Branches, Labels, Priorities, Milestones und Nutzerliste ansehen. Keine wechselnden Streifen. Zeilenaktionen und Titel bleiben erreichbar. |
| S12 | [Diff](../src/theme/modern.css#L3659), [Blame](../src/theme/modern.css#L3901) | Unified und Split wechseln. Auf dem Telefon Code nach rechts scrollen. Bei Blame bleibt der Autor sichtbar und die Oberkanten von Annotation und erster zugehöriger Codezeile weichen höchstens 1 px voneinander ab. |
| S13 | [Spalten](../src/theme/modern.css#L400), [Mobil](../src/theme/modern.css#L4484), [Zeigertyp](../src/theme/modern.css#L4819) | Ränder bei 390, 768 und 1440 px mit 16, 20 und 28 px vergleichen. Dokumentbreite höchstens Fensterbreite, horizontales Scrollen lokal. |
| S14 | [Generator](../scripts/design-system.mjs), [Offline-Test](../tests/design-system.spec.ts) | Den Prüfablauf am Ende ausführen. Markdown, Vorlage und HTML müssen zusammenpassen. |

## 2. Anwendungsspezifische Entscheidungen

### Kopf, Sidebar und Dashboard

- Die Wortmarke verwendet Inter 800. Die Kopfsuche hat eine weisse Fläche mit dunkler Schrift. Auf Telefonen bleiben Menü, Marke und Konto in einer Zeile. Unter 768 px öffnet sich die Seitenleiste über dem Inhalt.
- Der aktive Sidebar-Eintrag hat links einen abgerundeten Balken über 75 % seiner Höhe. Breite und Lücke sind je 4 px, eingeklappt je 2 px. Die eingeklappte Zahl ist eine Ausnahme mit 9/10 px, tabellarischen Ziffern, mindestens 12 px Breite und 2 px Abstand nach oben und rechts innerhalb des Links.
- Dashboard-Tabs verwenden 4 px Lücke, regulär 12 px seitlichen Innenabstand und eine 2 px hohe Linie per `::after`. Im Markdown-Editor bleiben die gefloateten Links Write und Preview über der Werkzeugleiste anklickbar. Mit Maus und Tastatur zwischen beiden wechseln.

### Schrift und Icons im Kontext

| Bereich | Konkrete Ausnahme oder Zuordnung | Prüffall |
|---|---|---|
| Dashboard | Aktivität 14/20 px, Zeitpunkt 13/18 px, 4 px dazwischen. 12 px oben und unten. | Lange Branch-Referenz und kurzen Benutzernamen zusammen prüfen. |
| Labels und Prioritäten | Haupttext 14/20 px, Anzahl 13/18 px. Bei mehreren Zeilen darf die Beschreibung wachsen. | Zum Bearbeiten wechseln und wieder abbrechen. |
| Meilensteine | Titel 15 px Semibold, Beschreibung 14 px, Fortschritt und Datum 13 px. | Leere und mehrzeilige Beschreibung vergleichen. |
| Wiki und Branches | Namen 14 px, Metadaten 13 px. | Namen und letzte Änderung nebeneinander prüfen. |
| Inline-Code | Im allgemeinen Text 0,875 em, bei 16 px also 14 px. In Feldtiteln gilt die Codeskala. | Inline-Code mit einem Quelltextblock vergleichen. |
| Octicons 4 | Standardsymbol 16 px, grosse Variante 24 px in einer 28-px-Box. Repository- und Fork-Symbol optisch 3 px nach rechts. Repository-Titel auf Desktop 2 px vertikal korrigiert. | Eingeklappte und offene Leiste, Repository-Kopf und Fork vergleichen. |

Quellen sind die [Grundtypografie](../src/theme/modern.css#L276), [Icons](../src/theme/modern.css#L320), [Verwaltungslisten](../src/theme/modern.css#L2565) und die [Prüffälle zu Listen und Symbolen](../tests/theme.spec.ts).

### Repository, Wiki und Vergleich

- In der Dateiliste bilden letzter Commit und Dateien eine Einheit. Für die Dateiübersicht 14/21 px mit 8 px vertikalem Innenabstand verwenden. Den README-Titel mit der angrenzenden Metazeile ausrichten. Markdown-Inline-Code bleibt rahmenlos.
- Unter 768 px hat der Tabellenkörper der Dateiliste mindestens 660 px Breite. Der rechte Verlauf blendet auf den letzten 10 % des Scrollwegs aus. Ohne Unterstützung für Scroll-Timelines bleibt die Tabelle bedienbar. Am rechten Rand und bei vollständig sichtbaren Spalten darf kein Hinweis stören.
- Clone-URL und Hashes verwenden OpenMono 13 px. Das Feld darf intern scrollen. Kopieren muss den vollständigen Wert liefern. Unter 360 px und bei langen Namen darf die Werkzeugleiste umbrechen. Die Branch-Auswahl am linken und rechten Rand öffnen.
- Der Commit-Titel verwendet 15 px Semibold. Autor und Zeitpunkt nutzen die Metaskala. Optionen im Diff haben 8 px Abstand zwischen Auswahl und Text. Den gemeinsamen Zeilenmittelpunkt mit der View-Aktion prüfen. Das Diff-Statistik-Icon erhält 4 px Abstand zur Kurz-ID.
- Bis 991 px teilen sich Autorenspalte und Code einen Positionierungsrahmen. `min(36vw, 200px)` ergibt bei 390 px genau 140,4 px. Die Inline-Mindesthöhe jeder Annotation entspricht dem Zeilenbereich. Kurze Blöcke scrollen und öffnen sich bei Hover oder Fokus. Neue Wrapper dürfen die Berechnung der absoluten Positionen nicht verschieben.
- Im Wiki den Seitenindex und Artikel auf gleicher Höhe beginnen lassen. Die Revisionswahl bleibt mittig. Titel und Vergleichsaktion auch mit grobem Zeiger gemeinsam prüfen.

### Issues, Pull Requests und Verwaltung

- Bis 991 px stehen Titel unter den Aktionsbuttons. Ab 992 px bleiben 16 px vor und nach Trennlinien in der Metadatenspalte. Aneinanderliegende Diskussionsspalten haben innen je 15 px, gestapelte Spalten 0 px. Bei 390 px bleiben 358 px für die Diskussion.
- Die Issue-Filter wechseln bis 991 px auf drei Spalten und unter 390 px auf zwei. Tabs brechen als ganze Einträge um. Bei Vergleichsmenüs ohne CSS-Anker ist der linke Rand der Werkzeugleiste die Rückfallposition.
- Badges an Tabs und Filtern sowie Inline-Labels stehen optisch 1,5 px höher, Issue-Status und Dateigrösse 2 px. Verwaltungslabels behalten 14 px Schrift und 28 px Höhe bei einer Zeile. Die Tag- und Flammensymbole darin stehen 1 px tiefer. Die gespeicherten Farben `#fc2929` und `#fc5629` bekommen schwarze Schrift. Für eigene Farbkombinationen muss der Plugin-Autor den Kontrast prüfen.
- Branch-Aktionen haben 8 px Abstand, mobil 6 px. Bei Prioritäten bleiben Stern und Anzahl links, Bearbeiten und Löschen rechts. Im Merge-Hinweis folgen auf das Symbol 12 px, der Titel nutzt 14 px Semibold und die Erklärung 13/19 px.
- Das neue Repository-Formular ist auf 880 px begrenzt. Unter 768 px steht der Besitzer über dem Namen. Titel und Beschreibung eines Meilensteins sowie URL, Inhaltstyp und Token eines Webhooks behalten die native Breite von 500 px als Obergrenze. Unter 992 px folgt Test Hook mit 8 px Abstand. Bei 390 px bleiben in den geprüften Formularen 358 bzw. 324 px.
- GitBucket verwendet Info-Markup auch für Speicherbestätigungen. Das Theme erkennt bestimmte benachbarte Einstellungen für System, Repository, Branches, Profil, Gruppen und Webhooks strukturell. Bei neuem Markup die Statusklasse ausdrücklich wählen. Eine beliebige Textmeldung kann CSS nicht zuverlässig klassifizieren.

<a id="plugin"></a>

## 3. Verbindlicher Vertrag für neue Plugins

### Auswahl der vorhandenen Klassen

| Absicht | HTML oder Klasse | Abnahme im Plugin |
|---|---|---|
| Primäre Aktion | `button.btn.btn-primary` oder bestehendes `.btn-success` | Blau mit weisser Schrift, eindeutiges Verb |
| Rückweg / destruktive Bestätigung | `.btn-default` / `.btn-danger` | Abbruch behält Daten, Löschtext nennt Ziel |
| Werkzeugleiste | `.btn-sm`, `.btn-group` nur für verbundene Aktionen | Tastaturreihenfolge entspricht Leserichtung |
| Text / Auswahl | `.form-group`, `label[for]`, `.form-control`, `.help-block` | Sichtbarer Name und referenzierte Erklärung |
| Ungültige Eingabe | `.has-error`, `span.error`, `aria-invalid` | Korrektur am Feld, keine reine Farbmeldung |
| Ergebnis | `.alert-success`, `.alert-info`, `.alert-warning`, `.alert-danger` jeweils mit `.alert` | Erfolg grün, Aktion blau. Dynamische Rückmeldung genau einmal ankündigen. |
| Daten | `table.table.table-hover`, `th[scope]`, `.badge` | Keine `.table-striped`. Lange Inhalte und Nullzustand prüfen. |
| Navigation | `.nav.nav-tabs` mit `li.active` | Link oder Tab entsprechend der tatsächlichen Funktion auszeichnen |

### Beispiel für eine Plugin-Einstellung

Die IDs müssen pro Instanz eindeutig sein. Das Beispiel zeigt den gültigen Ausgangszustand. Das Plugin liefert selbst den Speichervorgang, den Schutz der Anfrage und die Validierung.

```html
<section class="report-export" aria-labelledby="export-heading">
  <h2 id="export-heading">Report export</h2>
  <div class="form-group">
    <label for="export-name">File name</label>
    <input class="form-control" id="export-name" name="filename"
           required aria-describedby="export-help" placeholder="report.csv">
    <span id="export-help" class="help-block">Use a CSV file name.</span>
  </div>
  <div class="report-actions">
    <button type="submit" class="btn btn-primary">Save settings</button>
    <button type="button" class="btn btn-default">Cancel</button>
  </div>
</section>
```

```css
.report-export .report-actions {
  display: flex;
  flex-wrap: wrap;
  gap: var(--gbm-space-2, 8px);
}
```

1. Das Plugin MUSS die Gruppe in ein vorhandenes Formular einbetten oder ein eigenes Formular bereitstellen. Abbrechen erhält eine echte Aktion. Kein verschachteltes Formular erzeugen.
2. Bei einer ungültigen Endung `.has-error` an der Gruppe und `aria-invalid="true"` am Feld setzen. Ein `span.error` mit ID `export-error` und Text «Use the .csv extension.» ergänzen. Beide IDs in `aria-describedby="export-help export-error"` führen.
3. Nach Korrektur Fehlerklasse, Attribut und Fehlerreferenz entfernen. Erst nach bestätigter Speicherung eine `.alert.alert-success` mit `role="status"` ausgeben.
4. Eigene Selektoren MÜSSEN am Plugin-Container beginnen. Keine globalen Überschreibungen von `body`, `.btn` oder `:root`. Rollen wiederverwenden. Falls das Plugin auch im Original läuft, sinnvolle Fallbacks wie oben vorsehen. Keine entfernten Schrift- oder Icon-Dienste laden.
5. Native Steuerelemente und GitBucket-Hooks wie `data-toggle`, IDs und Berechtigungsprüfungen erhalten. Dekorative Octicons mit `aria-hidden="true"` versehen. Das zugehörige Bedienelement trägt den zugänglichen Namen. Für ein Dialogfenster MUSS das Plugin Fokusführung, Escape und Rückgabe selbst sicherstellen.

**Abnahme** · Mit und ohne Theme speichern, Fehler korrigieren und abbrechen. Mit Tastatur, langem übersetztem Text, leerem Datensatz und fehlender Schreibberechtigung testen. Bei 390, 1024 und 1440 px die Position der Aktionen und den Seitenüberlauf protokollieren. Eine optisch deaktivierte Aktion ersetzt keine Berechtigungsprüfung.

<a id="variablen"></a>

## 4. Vollständiges Variablenverzeichnis

Die Tabelle zeigt deklarierte Werte einschliesslich Aliasen. `var(--gbm-input-size)` verweist standardmässig auf `--gbm-control-size` und ergibt bei 16 px Wurzelgrösse 14 px. Bis 767 px wird daraus 16 px. Eine lokale Deklaration gilt nur in ihrem Teilbaum. `--gbm-column-inset` erhält ausserhalb des schmalen Layouts seinen 15-px-Fallback am Verwendungsort.

<!-- auto:start -->

CSS-SHA-256 `e53cc69ef160d0872cca1c638158a727d5a56a2f8404ac337ea2c143834a1be0`.

109 globale Namen auf `:root`, 2 lokale Namen, 115 Deklarationen mit Überschreibungen. Die Zeilen verweisen auf die lokale CSS-Datei. Bei einem Export den Git-Stand mitliefern.

| Bereich | Eigenschaft | Deklarierter Wert | CSS |
|---|---|---|---|
| Typografie | `--gbm-font-ui` | `"Inter Variable", system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif` | [L55](../src/theme/modern.css#L55) |
| Typografie | `--gbm-code-size` | `0.8125rem` | [L56](../src/theme/modern.css#L56) |
| Typografie | `--gbm-code-height` | `1.53846154` | [L57](../src/theme/modern.css#L57) |
| Typografie | `--gbm-font-code` | `"OpenMono", ui-monospace, SFMono-Regular, Menlo, Consolas, monospace` | [L58](../src/theme/modern.css#L58) |
| Typografie | `--gbm-page-size` | `1.5rem` | [L59](../src/theme/modern.css#L59) |
| Typografie | `--gbm-section-size` | `1.125rem` | [L60](../src/theme/modern.css#L60) |
| Typografie | `--gbm-list-title-size` | `0.9375rem` | [L61](../src/theme/modern.css#L61) |
| Typografie | `--gbm-list-size` | `0.875rem` | [L62](../src/theme/modern.css#L62) |
| Typografie | `--gbm-control-size` | `0.875rem` | [L63](../src/theme/modern.css#L63) |
| Typografie | `--gbm-input-size` | `var(--gbm-control-size)` | [L64](../src/theme/modern.css#L64) |
| Typografie | `--gbm-meta-size` | `0.8125rem` | [L65](../src/theme/modern.css#L65) |
| Typografie | `--gbm-badge-size` | `0.75rem` | [L66](../src/theme/modern.css#L66) |
| Typografie | `--gbm-badge-line` | `1rem` | [L67](../src/theme/modern.css#L67) |
| Typografie | `--gbm-badge-padding` | `2px 6px` | [L68](../src/theme/modern.css#L68) |
| Typografie | `--gbm-weight-regular` | `400` | [L69](../src/theme/modern.css#L69) |
| Typografie | `--gbm-weight-medium` | `500` | [L70](../src/theme/modern.css#L70) |
| Typografie | `--gbm-weight-semibold` | `600` | [L71](../src/theme/modern.css#L71) |
| Typografie | `--gbm-weight-strong` | `700` | [L72](../src/theme/modern.css#L72) |
| Typografie | `--gbm-weight-brand` | `800` | [L73](../src/theme/modern.css#L73) |
| Flächen und Text | `--gbm-surface` | `#ffffff` | [L76](../src/theme/modern.css#L76) |
| Flächen und Text | `--gbm-surface-subtle` | `#f3f5f7` | [L77](../src/theme/modern.css#L77) |
| Flächen und Text | `--gbm-surface-neutral` | `#eef1f4` | [L78](../src/theme/modern.css#L78) |
| Flächen und Text | `--gbm-surface-hover` | `#f3f5f7` | [L79](../src/theme/modern.css#L79) |
| Flächen und Text | `--gbm-surface-pressed` | `#e7ebef` | [L80](../src/theme/modern.css#L80) |
| Flächen und Text | `--gbm-tertiary-hover` | `#d9dfe5` | [L81](../src/theme/modern.css#L81) |
| Flächen und Text | `--gbm-tertiary-pressed` | `#cdd5dd` | [L82](../src/theme/modern.css#L82) |
| Flächen und Text | `--gbm-text` | `#25313c` | [L83](../src/theme/modern.css#L83) |
| Flächen und Text | `--gbm-badge-ink` | `#000000` | [L84](../src/theme/modern.css#L84) |
| Flächen und Text | `--gbm-text-secondary` | `#5b6673` | [L85](../src/theme/modern.css#L85) |
| Flächen und Text | `--gbm-placeholder` | `#687481` | [L86](../src/theme/modern.css#L86) |
| Flächen und Text | `--gbm-border-subtle` | `#d9dfe5` | [L87](../src/theme/modern.css#L87) |
| Flächen und Text | `--gbm-border-control` | `#7c8793` | [L88](../src/theme/modern.css#L88) |
| Flächen und Text | `--gbm-border-control-hover` | `#5b6673` | [L89](../src/theme/modern.css#L89) |
| Flächen und Text | `--gbm-disabled-bg` | `#eceff2` | [L90](../src/theme/modern.css#L90) |
| Flächen und Text | `--gbm-disabled-text` | `#626d79` | [L91](../src/theme/modern.css#L91) |
| Aktionen und Fokus | `--gbm-action-bg` | `#2b5c8a` | [L94](../src/theme/modern.css#L94) |
| Aktionen und Fokus | `--gbm-action-bg-hover` | `#234e75` | [L95](../src/theme/modern.css#L95) |
| Aktionen und Fokus | `--gbm-action-bg-pressed` | `#1d4162` | [L96](../src/theme/modern.css#L96) |
| Aktionen und Fokus | `--gbm-action-fg` | `#ffffff` | [L97](../src/theme/modern.css#L97) |
| Aktionen und Fokus | `--gbm-link` | `#2b5c8a` | [L98](../src/theme/modern.css#L98) |
| Aktionen und Fokus | `--gbm-link-hover` | `#234e75` | [L99](../src/theme/modern.css#L99) |
| Aktionen und Fokus | `--gbm-selection-bg` | `#eaf1f8` | [L100](../src/theme/modern.css#L100) |
| Aktionen und Fokus | `--gbm-selection-fg` | `#2b5c8a` | [L101](../src/theme/modern.css#L101) |
| Aktionen und Fokus | `--gbm-selection-border` | `#2b5c8a` | [L102](../src/theme/modern.css#L102) |
| Aktionen und Fokus | `--gbm-focus-ring` | `#0b5fff` | [L103](../src/theme/modern.css#L103) |
| Kopfzeile | `--gbm-header-bg` | `var(--gbm-surface-subtle)` | [L106](../src/theme/modern.css#L106) |
| Kopfzeile | `--gbm-header-bg-hover` | `var(--gbm-surface-pressed)` | [L107](../src/theme/modern.css#L107) |
| Kopfzeile | `--gbm-header-bg-pressed` | `var(--gbm-tertiary-hover)` | [L108](../src/theme/modern.css#L108) |
| Kopfzeile | `--gbm-header-fg` | `var(--gbm-text)` | [L109](../src/theme/modern.css#L109) |
| Kopfzeile | `--gbm-header-border` | `var(--gbm-border-subtle)` | [L110](../src/theme/modern.css#L110) |
| Kopfzeile | `--gbm-header-focus-ring` | `var(--gbm-focus-ring)` | [L111](../src/theme/modern.css#L111) |
| Kopfzeile | `--gbm-header-input-bg` | `#ffffff` | [L112](../src/theme/modern.css#L112) |
| Kopfzeile | `--gbm-header-input-fg` | `#25313c` | [L113](../src/theme/modern.css#L113) |
| Kopfzeile | `--gbm-header-input-placeholder` | `var(--gbm-placeholder)` | [L114](../src/theme/modern.css#L114) |
| Kopfzeile | `--gbm-header-input-border-focus` | `var(--gbm-action-bg)` | [L115](../src/theme/modern.css#L115) |
| Status | `--gbm-info-fg` | `#245c83` | [L118](../src/theme/modern.css#L118) |
| Status | `--gbm-info-bg` | `#ecf3f9` | [L119](../src/theme/modern.css#L119) |
| Status | `--gbm-success-fg` | `#276749` | [L120](../src/theme/modern.css#L120) |
| Status | `--gbm-success-bg` | `#ebf5ef` | [L121](../src/theme/modern.css#L121) |
| Status | `--gbm-warning-fg` | `#8a5700` | [L122](../src/theme/modern.css#L122) |
| Status | `--gbm-warning-bg` | `#fff4db` | [L123](../src/theme/modern.css#L123) |
| Status | `--gbm-error-fg` | `#b42318` | [L124](../src/theme/modern.css#L124) |
| Status | `--gbm-error-bg` | `#fef3f2` | [L125](../src/theme/modern.css#L125) |
| Status | `--gbm-danger-bg` | `#b42318` | [L126](../src/theme/modern.css#L126) |
| Status | `--gbm-danger-bg-hover` | `#912018` | [L127](../src/theme/modern.css#L127) |
| Status | `--gbm-danger-bg-pressed` | `#751a14` | [L128](../src/theme/modern.css#L128) |
| Status | `--gbm-danger-fg` | `#ffffff` | [L129](../src/theme/modern.css#L129) |
| Status | `--gbm-danger-text` | `#b42318` | [L130](../src/theme/modern.css#L130) |
| Status | `--gbm-danger-subtle-hover` | `#fef3f2` | [L131](../src/theme/modern.css#L131) |
| Status | `--gbm-danger-subtle-pressed` | `#fee4e2` | [L132](../src/theme/modern.css#L132) |
| Code und Diff | `--gbm-code-bg` | `#f7f9fb` | [L135](../src/theme/modern.css#L135) |
| Code und Diff | `--gbm-code-keyword` | `#005cb8` | [L136](../src/theme/modern.css#L136) |
| Code und Diff | `--gbm-code-type` | `#007342` | [L137](../src/theme/modern.css#L137) |
| Code und Diff | `--gbm-code-string` | `#a34200` | [L138](../src/theme/modern.css#L138) |
| Code und Diff | `--gbm-code-number` | `#a34200` | [L139](../src/theme/modern.css#L139) |
| Code und Diff | `--gbm-code-comment` | `#5b6673` | [L140](../src/theme/modern.css#L140) |
| Code und Diff | `--gbm-code-punctuation` | `#5b6673` | [L141](../src/theme/modern.css#L141) |
| Code und Diff | `--gbm-diff-add-bg` | `#ebf5ef` | [L142](../src/theme/modern.css#L142) |
| Code und Diff | `--gbm-diff-add-line` | `#d8ebdf` | [L143](../src/theme/modern.css#L143) |
| Code und Diff | `--gbm-diff-del-bg` | `#fef3f2` | [L144](../src/theme/modern.css#L144) |
| Code und Diff | `--gbm-diff-del-line` | `#f6ddda` | [L145](../src/theme/modern.css#L145) |
| Code und Diff | `--gbm-diff-context-bg` | `#ffffff` | [L146](../src/theme/modern.css#L146) |
| Abstände | `--gbm-space-1` | `4px` | [L149](../src/theme/modern.css#L149) |
| Abstände | `--gbm-space-2` | `8px` | [L150](../src/theme/modern.css#L150) |
| Abstände | `--gbm-space-3` | `12px` | [L151](../src/theme/modern.css#L151) |
| Abstände | `--gbm-space-4` | `16px` | [L152](../src/theme/modern.css#L152) |
| Abstände | `--gbm-space-5` | `20px` | [L153](../src/theme/modern.css#L153) |
| Abstände | `--gbm-space-6` | `24px` | [L154](../src/theme/modern.css#L154) |
| Abstände | `--gbm-space-8` | `32px` | [L155](../src/theme/modern.css#L155) |
| Abstände | `--gbm-space-10` | `40px` | [L156](../src/theme/modern.css#L156) |
| Abstände | `--gbm-space-12` | `48px` | [L157](../src/theme/modern.css#L157) |
| Abstände | `--gbm-space-16` | `64px` | [L158](../src/theme/modern.css#L158) |
| Geometrie | `--gbm-radius-control` | `4px` | [L161](../src/theme/modern.css#L161) |
| Geometrie | `--gbm-border-width` | `1px` | [L162](../src/theme/modern.css#L162) |
| Geometrie | `--gbm-selection-width` | `2px` | [L163](../src/theme/modern.css#L163) |
| Geometrie | `--gbm-control-min-height` | `36px` | [L164](../src/theme/modern.css#L164) |
| Geometrie | `--gbm-control-compact-min-height` | `32px` | [L165](../src/theme/modern.css#L165) |
| Geometrie | `--gbm-choice-size` | `var(--gbm-space-4)` | [L166](../src/theme/modern.css#L166) |
| Geometrie | `--gbm-choice-indent` | `calc(var(--gbm-choice-size) + var(--gbm-space-2))` | [L167](../src/theme/modern.css#L167) |
| Geometrie | `--gbm-touch-target-min-size` | `44px` | [L168](../src/theme/modern.css#L168) |
| Geometrie | `--gbm-focus-width` | `3px` | [L169](../src/theme/modern.css#L169) |
| Geometrie | `--gbm-focus-offset` | `2px` | [L170](../src/theme/modern.css#L170) |
| Layout | `--gbm-header-height` | `56px` | [L173](../src/theme/modern.css#L173) |
| Layout | `--gbm-sidebar-width` | `232px` | [L174](../src/theme/modern.css#L174) |
| Layout | `--gbm-page-gutter` | `28px` | [L175](../src/theme/modern.css#L175) |
| Layout | `--gbm-form-width` | `880px` | [L176](../src/theme/modern.css#L176) |
| Layout | `--gbm-shadow-floating` | `0 10px 30px rgba(37, 49, 60, 0.16), 0 2px 6px rgba(37, 49, 60, 0.08)` | [L177](../src/theme/modern.css#L177) |
| Layout | `--gbm-shadow-none` | `none` | [L178](../src/theme/modern.css#L178) |
| Kompatibilität | `--gbm-bg` | `#f3f5f7` | [L181](../src/theme/modern.css#L181) |
| .content-wrapper · ≤ 991 px | `--gbm-column-inset` | `0px` | [L414](../src/theme/modern.css#L414) |
| .blame-container · ≤ 991 px | `--gbm-blame-width` | `min(36vw, 200px)` | [L3932](../src/theme/modern.css#L3932) |
| :root · ≤ 767 px | `--gbm-input-size` | `1rem` | [L4517](../src/theme/modern.css#L4517) |
| .content-wrapper · ≤ 767 px | `--gbm-page-gutter` | `var(--gbm-space-4)` | [L4703](../src/theme/modern.css#L4703) |
| .content-wrapper · 768–991 px | `--gbm-page-gutter` | `var(--gbm-space-5)` | [L4846](../src/theme/modern.css#L4846) |
| :root · grober Zeiger | `--gbm-choice-size` | `var(--gbm-space-5)` | [L4860](../src/theme/modern.css#L4860) |

<!-- auto:end -->

<a id="pflege"></a>

## 5. Pflege und Reproduktion

Im Repository-Stamm mit Node 22 ausführen. Die Erzeugung verwendet lokale Quellen und braucht keine laufende Instanz.

```sh
node scripts/design-system.mjs
node scripts/design-system.mjs --check
npx playwright test tests/design-system.spec.ts
```

- Der [Generator](../scripts/design-system.mjs) aktualisiert nur die markierten Tabellen und erzeugt die HTML-Datei aus der [Vorlage](../scripts/design-system.template.html), dem Stylesheet und den ausgelieferten Schriften samt Lizenztexten. In der generierten Datei keine manuellen Änderungen vornehmen.
- `--check` vergleicht die Ausgaben byteweise und prüft die ausgewählten Kontrastpaare. Bei geänderten Werten auch die erläuternden Texte und Ausnahmen prüfen. Der Vergleich kann die Bedeutung einer Regel nicht bewerten.
- Für den Browserlauf bei Bedarf einmalig `npm ci` und `npm run test:install` ausführen. Die HTML-Datei direkt öffnen. Die Beispiele verwenden echtes Theme-CSS mit lokalem Grundlayout und eigenen SVG-Symbolen. Der Dialog demonstriert Fokusverhalten mit nativem HTML. Die Datei enthält keinen GitBucket-Server, kein Bootstrap-JavaScript und keine echten Schreiboperationen.
- Für den Integrationstest die [lokale Vorschau](../README.md#try-it) mit synthetischen Daten starten. `npm run test:theme -- tests/theme.spec.ts` nutzt die Administration der Testinstanz. Keine Produktionsinstanz dafür verwenden. [Prüfprotokoll](verification.md) und [ergänzende Designnotizen](design.md) nennen den jeweiligen Stand.

Bei Abweichungen zuerst das berechnete CSS einschliesslich Vererbung, Medienabfragen, Inline-Styles und AdminLTE-Priorität untersuchen. CSS allein garantiert weder Tastaturführung in Fremddialogen noch ausreichende Kontraste frei gewählter Farben. Für künftige GitBucket-Versionen die betroffenen Selektoren und Prüffälle erneut validieren.
