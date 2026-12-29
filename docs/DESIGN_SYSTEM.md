# Designsystem für Arbeitsoberflächen

Dieser Leitfaden gilt für Datenwerkstatt Neutral. Für Light, Dark, System und die Anbindung an INTERLIS gilt zusätzlich die separate [Primer-Anleitung](PRIMER.md).

**Fassung 1.0 · Verbindlicher Standard · Helle Oberfläche**

Wer eine Ansicht entwirft, entwickelt oder abnimmt, findet hier die gemeinsamen Regeln für GitBucket, neue Plugins und ein späteres Redmine-Theme. Die fachliche Aufgabe entscheidet über die passende Komponente. Eine Speicheraktion sieht in beiden Anwendungen gleich aus, auch wenn die Anwendungen unterschiedliche CSS-Klassen verwenden.

[Komponenten offline ansehen](design-system.html) · [GitBucket und Plugins](DESIGN_SYSTEM_GITBUCKET.md) · [Farbprüfung](#farbpruefung) · [Quellen](#quellen)

## 1. Geltung und Nachweis

**MUSS** ist ein Abnahmekriterium. **SOLL** ist der Regelfall. Wer davon abweicht, hält Grund, betroffene Ansicht, Ersatz und Prüffall im Anwendungsleitfaden fest. **DARF** bezeichnet eine zulässige Variante. Zahlen in den Tabellen sind Sollwerte in CSS-Pixeln bei 16 px Grundschrift und 100 % Zoom. Explizite Mindestwerte dürfen bei Umbruch oder vergrösserter Schrift wachsen.

Die Kennungen S01 bis S14 verbinden die Regeln mit [CSS-Quellen und Prüffällen](DESIGN_SYSTEM_GITBUCKET.md#nachweise). Eine Regel kann für neue Komponenten verbindlich sein, auch wenn eine bestehende Oberfläche sie nur teilweise erfüllt. Bekannte Grenzen stehen neben den Nachweisen. Jede Anwendung MUSS ihre verwendete Fassung und lokale Ausnahmen festhalten.

## 2. Arbeitsfläche und Marke · S01

Die Arbeitsfläche MUSS hell und ruhig bleiben. Inhalt liegt auf Weiss. Eine zurückhaltende Kopfzeile bündelt globale Aktionen, die lokale Navigation kennzeichnet den aktuellen Ort. Die Marke DARF durch Logo und Wortmarke sichtbar sein. Statusfarben bleiben fachlichen Zuständen vorbehalten.

Die häufigste Aufgabe SOLL ohne das Öffnen eines weiteren Menüs erreichbar sein. Bei geringer Breite dürfen Aktionen umbrechen, müssen aber zugänglich bleiben. Eine lange Überschrift erhält die volle Zeile, wenn die Aktionsgruppe den Text in schmale Restflächen drängt.

**Prüfung** · Eine lange Überschrift, zwei Aktionen und eine dreistellige Anzahl zusammen anzeigen. Auf dem Telefon müssen Text, Zähler und Aktionen vollständig erreichbar sein.

## 3. Farbrollen · S02

Jede Komponente MUSS ihre Farben nach Bedeutung wählen. Gleichfarbige Rollen bleiben getrennt, damit eine neue Linkfarbe später keine Speicherbuttons verändert. Die kurzen Rollennamen entsprechen den Einträgen im Variablenverzeichnis ohne Anwendungspräfix.

| Rolle | Normal | Darüberfahren | Gedrückt |
|---|---|---|---|
| Primäre Aktion, weisse Schrift | `#2b5c8a` | `#234e75` | `#1d4162` |
| Sekundäre Aktion, dunkle Schrift | `#ffffff` | `#f3f5f7` | `#e7ebef` |
| Destruktive Bestätigung, weisse Schrift | `#b42318` | `#912018` | `#751a14` |
| Destruktive Textaktion, rote Schrift | transparent | `#fef3f2` | `#fee4e2` |
| Kopfzeile, dunkle Schrift | `#f3f5f7` | `#e7ebef` | `#d9dfe5` |

| Verwendung | Wert | Entscheidung |
|---|---|---|
| Text / zweitrangige Information | `#25313c` / `#5b6673` | Titel und Inhalte / Autor, Datum, Hilfe |
| Platzhalter | `#687481` | Nur auf Weiss. Auf getönten Feldern Sekundärtext verwenden. |
| Neutrale Fläche / Abgrenzung | `#eef1f4` / `#d9dfe5` | Zähler / Trennlinie |
| Bedienelement / Hover-Rahmen | `#7c8793` / `#5b6673` | Interaktive Grenzen sichtbar halten |
| Link / Hover | `#2b5c8a` / `#234e75` | Im Fliesstext unterstreichen |
| Auswahl | `#2b5c8a` auf `#eaf1f8` | Mit Marker oder Unterstreichung kombinieren |
| Deaktiviert | `#626d79` auf `#eceff2` | Volle Deckkraft |
| Äusserer Fokusring | `#0b5fff` | Tastaturfokus auf Links, Buttons, Checkboxen und Radiobuttons |
| Durchgehender Fokusrahmen | `#2b5c8a` | Textfelder, Textbereiche und Auswahllisten bei Maus- und Tastaturfokus |

**Prüfung** · Dieselbe Aktion in Ruhe, unter dem Zeiger, beim Drücken und deaktiviert ansehen. Die [berechneten Kontraste](#farbpruefung) gelten nur für die angegebenen Paare.

## 4. Typografie · S03

Inter Variable ist die Schrift für die Oberfläche. OpenMono ist die Schrift für Code und technische Zeichenfolgen. Beide MUSS die Anwendung lokal ausliefern. Bei Ausfall folgen System-Sans beziehungsweise System-Monospace. Die Schriftgrösse SOLL relativ zur Grundschrift definiert sein. Für 14 px gilt beispielsweise `14 / 16 = 0.875rem`.

| Rolle | Grösse / Zeilenhöhe | Gewicht | Beispiel |
|---|---|---|---|
| Seitentitel | 24 / 30 | 600 | Ticketüberschrift |
| Abschnitt | 18 / je nach Kontext | 600 | Gruppentitel |
| Formularabschnitt / Dialogtitel | 16 / 24 bzw. 22 | 600 | Einstellungen |
| Lesetext | 16 / 24 | 400 | Beschreibung, Kommentar |
| Listentitel | 15 / 21 | 600 | Repository, Ticket |
| Liste / Feed | 14 / 20–21 | 400 | Aktivität, Tabellenzelle |
| Feldtitel / Aktion | 14 / 20 bzw. 17,5 | 500 | Name, Speichern |
| Metadaten / Feldhilfe | 13 / 18–19 | 400 | Datum, Erklärung |
| Feldfehler | 13 / 19 | 500 | Pflichtfeld |
| Badge / Status | 12 / 16 | 500 bzw. 600 | Anzahl, Offen |
| Quellcode | 13 / 20 | 400 | OpenMono, Hervorhebung 700 |

700 DARF Wichtiges hervorheben. 800 bleibt der Wortmarke vorbehalten. Ein technischer Bezeichner DARF eine kleinere Schrift als der Lesetext haben. Titel müssen auch bei langen deutschen Wörtern, Dateinamen und hoher Vergrösserung lesbar bleiben.

**Prüfung** · In einem Kommentar Titel, Autor, Text, Inline-Code und Datum vergleichen. Die Entwicklerwerkzeuge müssen für den Code OpenMono und für den Absatz Inter melden.

## 5. Masse und Oberflächen · S04

Der Grundschritt beträgt **4 px**. Die Skala umfasst 4, 8, 12, 16, 20, 24, 32, 40, 48 und 64 px. Kompakte Innenabstände, Schriftmetriken und optische Korrekturen dürfen davon abweichen.

| Abstand | Einsatz |
|---|---|
| 4 | Feldhilfe, benachbarte Labels, Tab-Zwischenraum |
| 8 | Beschriftung zum Feld, unabhängige Aktionen, Icon zum Text |
| 12 | Optionen, kompakte Gruppen |
| 16 | Feldgruppen, Werkzeugleiste zum Inhalt, Abschnitte einer Diskussion |
| 24 | Neue Feldgruppe mit eigenem Thema, oberer Desktop-Inhaltsrand |
| 32–64 | Grössere Trennung und Mindestgrössen nach Funktion |

Gerahmte Flächen und Bedienelemente MÜSSEN einen 1-px-Rahmen und 4 px Radius an freien Aussenecken haben. Zwischen Titel und Inhalt oder zwei verbundenen Buttons bleibt genau eine Linie. Gemeinsame Innenkanten bleiben gerade. Tabellen, Formulare und Karten liegen flach. Nur schwebende Elemente SOLLEN den zweistufigen Schatten `0 10px 30px rgba(37,49,60,.16), 0 2px 6px rgba(37,49,60,.08)` erhalten.

**Prüfung** · Panel mit Kopf, Tabelle und Button-Gruppe bei 200 % Zoom prüfen. Die gemeinsame Trennlinie muss gleich dick wie die Aussenkante erscheinen.

## 6. Aktionen und Links · S05

Die wichtigste Aktion einer Gruppe SOLL einmal als gefüllter blauer Button erscheinen. Abbrechen ist sekundär. Eine Löschbestätigung MUSS die Folge benennen, etwa «Projekt löschen». Rot allein erklärt die Folge nicht. Eine Navigation verwendet einen Link, eine Zustandsänderung einen Button.

| Einsatz | Mindesthöhe | Innenabstand vertikal / horizontal |
|---|---:|---|
| Formular | 36 | 6 / 14 |
| Werkzeugleiste | 32 | 5 / 10 |
| Sehr kompakte Aktion | 32 | 4 / 8 |
| Grosse Einzelaktion | 48 | 11 / 18 |

Text und Icon sind horizontal und vertikal zentriert. Unabhängige Aktionen haben 8 px Abstand. Alternativen wie zwei Ansichtsmodi DARF man direkt verbinden. Ihre Auswahl muss auch programmatisch erkennbar sein. Buttons dürfen bei Umbruch wachsen.

**Prüfung** · Eine Aktion mit Icon und eine reine Textaktion nebeneinanderstellen. Mit Tab fokussieren und einmal auslösen. Die Gruppe darf ihre Position nicht ändern.

## 7. Fokus und Zustände · S06

| Situation | Verbindliches Verhalten |
|---|---|
| Tastatur auf Link, Button, Checkbox oder Radiobutton | Äusserer Ring in `#0b5fff`, 3 px breit und 2 px Abstand |
| Klick oder Tab auf Textfeld, Textbereich oder Auswahlliste | Durchgehende Kontur in `#2b5c8a`, 3 px mit −1 px Versatz. Sie überdeckt die Rahmenlinie. |
| Aktiv und fokussiert | Auswahl bleibt sichtbar, Fokus kommt hinzu |
| Fehler und Fokus | Meldung bleibt sichtbar und mit dem Feld verbunden |
| Schreibgeschützt | Wert lesbar und kopierbar, dezente Fläche |
| Deaktiviert | Keine Aktion, eigenes Farbpaar, kein Aufhellen per Deckkraft |

Ein Fokuswechsel MUSS ohne Layoutsprung funktionieren. Mauszustände dürfen kein notwendiges Bedienwissen verbergen. Bei reduzierter Bewegung SOLLEN Übergänge entfallen.

**Prüfung** · Mit Tab und Umschalt+Tab durch die Ansicht gehen. Fokus auf einem ausgewählten Tab, in einem verbundenen Eingabefeld und auf einem fehlerhaften Feld kontrollieren.

## 8. Formulare · S07

Ein Feld MUSS einen dauerhaften, programmatisch zugeordneten Namen haben. Der Platzhalter zeigt ein Beispiel. Eine Erklärung oder Fehlermeldung erhält eine eigene ID für `aria-describedby`. Bei Fehlern zusätzlich `aria-invalid="true"` setzen. Die Meldung nennt eine konkrete Korrektur.

- Einzeilige Eingaben und Auswahllisten sind regulär mindestens 36 px hoch. Eingaben nutzen 5 px vertikalen und 12 px horizontalen Innenabstand. Die Pfeilseite einer Auswahl erhält 28 px Platz.
- Editierbare Textfelder nutzen unter 768 px 16 px Schrift. Mehrzeilige Texteingaben verwenden immer 16 px, mindestens 100 px Höhe und erlauben vertikales Vergrössern.
- Native Checkboxen und Radios messen 16 px, bei grobem Zeiger 20 px. Bis zum Text bleiben 8 px. Bei Umbruch richtet sich das Element an der ersten Zeile aus. Die Beschriftung MUSS anklickbar sein.
- Von oben nach unten gelten 8 px zwischen Titel und Feld, 4 px zur Hilfe, 12 px zwischen Optionen, 16 px bis zur nächsten Gruppe und 24 px zum nächsten Thema.

**Prüfung** · Ein Pflichtfeld leer absenden, Fehler korrigieren und eine mehrzeilige Radio-Beschriftung anklicken. Auch bei schmalem Fenster bleibt das Feld innerhalb des Formulars.

## 9. Meldungen und Kennzeichnungen · S08

| Bedeutung | Schrift | Fläche | Beispiel |
|---|---|---|---|
| Information | `#245c83` | `#ecf3f9` | Keine Treffer für diesen Filter |
| Erfolg | `#276749` | `#ebf5ef` | Einstellungen gespeichert |
| Warnung | `#8a5700` | `#fff4db` | Änderungen noch nicht gespeichert |
| Fehler | `#b42318` | `#fef3f2` | Speichern fehlgeschlagen |

Eine Meldung MUSS den Ausgang in Worten nennen. Allgemeine Hinweise verwenden 14/20 px, 12 × 16 px Innenabstand und 16 px Abstand zum Folgeblock. Ein Fehler an einem einzelnen Feld bleibt direkt dort. Dynamische Erfolge SOLLEN als Status angekündigt werden. Eine leere Ansicht erklärt, warum Daten fehlen, und bietet bei Bedarf eine nächste Aktion an.

Zähler und kleine Labels verwenden 2 × 6 px Innenabstand, Statusmarken 4 px vertikal. Namen dürfen umbrechen. Frei gewählte Hintergrundfarben erfordern eine separate Kontrastprüfung. Die fachliche Bedeutung eines Labels bleibt erhalten.

**Prüfung** · Erfolg, Warnung, leere Suche und Fehler nacheinander auslösen. Die Aussagen müssen auch ohne Farben verständlich sein. Zähler mit 1, 12 und 123 prüfen.

## 10. Dialoge und Menüs · S09

Ein modaler Dialog MUSS einen zugänglichen Titel und einen erreichbaren Schliessen-Weg haben. Den Anfangsfokus in den Dialog setzen, den Fokus darin halten und beim Schliessen zurückgeben. Escape SOLL abbrechen. Bei destruktiven Aktionen ist die sichere Wahl der erste Fokus. Titelbereich 12 px vertikal, Inhalt 16 px, Schliessen-Ziel mindestens 44 px.

Menüs SOLLEN sich an ihrem Auslöser ausrichten und bei Platzmangel zur Innenseite öffnen. Ein aufklappender Button MUSS seinen Zustand über `aria-expanded` mitteilen. Tooltips ergänzen eine Beschriftung und müssen auch per Tastatur erreichbar sein.

**Prüfung** · Menü am rechten Rand öffnen. Mit Escape schliessen. Dialog öffnen und Tab in beide Richtungen prüfen. Lange Inhalte müssen innerhalb der verfügbaren Höhe scrollbar sein.

## 11. Navigation und Icons · S10

Globale Navigation, Seitenwechsel und Ansichtswechsel haben getrennte Aufgaben. Eine aktive Seite MUSS sich durch helle Auswahlfläche und blauen Akzent abheben. Tabs erhalten eine 2 px starke untere Markierung. Für Seitenlinks dient `aria-current`, für echte Registerkarten `aria-selected` mit passendem Tastaturverhalten.

Icons folgen der Textfarbe oder der Sekundärfarbe. Dekorative Icons werden vor Hilfstechnologien verborgen. Reine Icon-Aktionen MÜSSEN einen zugänglichen Namen haben. Optische Verschiebungen gehören zum konkreten Glyphenpaar und dürfen keine Klickfläche verschieben.

**Prüfung** · Hauptnavigation, Unterseite und fokussierte Aktion gleichzeitig anzeigen. Aktiver Ort, Tastaturfokus und verfügbare Aktion müssen unterscheidbar bleiben.

## 12. Tabellen und Listen · S11

Tabellen MÜSSEN Spaltenüberschriften zuordnen. Zeilen bleiben gleichfarbig, ohne Zebramuster. Die Kopfzeile DARF dezent getönt sein. Eine helle Zeilenhervorhebung beim Darüberfahren erleichtert das Lesen. Zahlen mit gleicher Einheit SOLLEN rechtsbündig, Namen linksbündig und Einzelaktionen mittig in ihrer Spalte stehen.

Kompakte Zeilen haben 8 px vertikalen Innenabstand, Verwaltungszeilen 10 px und gruppierte Benutzerzeilen 12 px. Bei mehrzeiligen Einträgen beginnt die Metazeile unter dem Titel. Die Auswahl richtet sich an der ersten Zeile aus.

**Prüfung** · Drei benachbarte Zeilen ohne Mauszeiger vergleichen. Einen langen Namen, fehlende Metadaten und eine Aktionsgruppe mit zwei Buttons testen.

## 13. Technische Inhalte · S12

Inline-Code bleibt rahmenlos. Längere Codeblöcke verwenden OpenMono 13/20 px, Tabulatorbreite vier und eine eigene horizontale Scrollfläche. Zeilennummern und Text müssen vertikal zusammenpassen. Ein Vergleich MUSS Hinzufügungen und Löschungen zusätzlich zur Farbe kenntlich machen.

| Rolle | Wert |
|---|---|
| Codefläche / Kontext | `#f7f9fb` / `#ffffff` |
| Schlüsselwort (700) / Typ | `#005cb8` / `#007342` |
| Zeichenfolge und Zahl / Kommentar und Satzzeichen | `#a34200` / `#5b6673` |
| Hinzugefügt / Zeilennummer | `#ebf5ef` / `#d8ebdf` |
| Entfernt / Zeilennummer | `#fef3f2` / `#f6ddda` |

**Prüfung** · Lange Codezeile bis zum Ende scrollen. Das Seitenmenü bleibt an Ort und Stelle. Die Zuordnung von Änderung und Zeilennummer bleibt lesbar.

## 14. Responsive Verhalten · S13

| Breite | Horizontaler Rand je Seite | Anordnung |
|---|---:|---|
| Ab 992 px | 28 px | Mehrere Spalten bei genügend Platz |
| 768–991 px | 20 px | Formulare und Diskussionen stapeln, Aktionen vor dem Titel |
| Bis 767 px | 16 px | Einklappbare Navigation, umbrechende Werkzeugleisten |

Der Seiteninhalt MUSS ohne horizontales Verschieben der ganzen Seite erreichbar sein. Breite Datentabellen und Code dürfen intern scrollen. Touch-Ziele SOLLEN mindestens 44 px hoch sein. Der Zeigertyp entscheidet unabhängig von der Bildschirmbreite. Bei kleinen Checkboxen zählt die zugehörige anklickbare Beschriftung mit.

**Prüfung** · Breiten von 320, 390, 768, 991, 992, 1024 und 1440 px ausprobieren. Kontrollieren, dass sich der letzte Tabellenwert erreichen lässt. Mit Maus und Touch getrennt prüfen.

## 15. Pflege und Abnahme · S14

1. Den Anwendungsfall einer Rolle zuordnen. Vor einer neuen Rolle prüfen, ob ein bestehender Zustand genügt.
2. Gemeinsame Entscheidungen hier einmal beschreiben. Im Anwendungsleitfaden die Zuordnung zu Selektoren, Sonderfälle und Nachweise pflegen.
3. Das [Prüfverfahren](DESIGN_SYSTEM_GITBUCKET.md#pflege) ausführen. Dokumentation, Beispiele und Darstellung gemeinsam kontrollieren.
4. Für die Übernahme in ein zweites Projekt den Link auf einen festen Git-Commit und die Fassung der Regeln festhalten. Eine Abweichung mit Beispiel, Grund und Prüfschritt dokumentieren.

Die [Offline-Referenz](design-system.html) zeigt ausgewählte Zustände. Für die Abnahme einer Integration MUSS die echte Anwendung mit ihren Daten, Berechtigungen und Interaktionen geprüft werden.

<a id="farbpruefung"></a>

## 16. Rechnerische Farbprüfung · S02

Aus den sRGB-Kanälen `c` im Bereich 0–1 entsteht lineares Licht über `c / 12.92` bis 0,04045, sonst `((c + 0.055) / 1.055)^2.4`. Die relative Helligkeit ist `0.2126 R + 0.7152 G + 0.0722 B`. Das Verhältnis ist `(heller + 0.05) / (dunkler + 0.05)`. Der Test vergleicht ungerundete Werte. Die Anzeige rundet auf zwei Stellen.

Das Projekt prüft normalen Text mit 4,5 ∶ 1 und interaktive Kanten mit 3 ∶ 1. Für deaktivierten Text gilt hier freiwillig derselbe Textzielwert. Die helle Trennlinie für Flächen darf keine alleinige Feldgrenze sein. Transparenz, freie Label-Farben und überlagerte Inhalte sind separat zu prüfen.

<!-- auto:start -->

| Vordergrund | Hintergrund | Verhältnis | Ziel |
|---|---|---:|---:|
| text `#25313c` | surface `#ffffff` | 13,26 ∶ 1 | 4,5 ∶ 1 |
| text-secondary `#5b6673` | surface `#ffffff` | 5,84 ∶ 1 | 4,5 ∶ 1 |
| placeholder `#687481` | surface `#ffffff` | 4,77 ∶ 1 | 4,5 ∶ 1 |
| link `#2b5c8a` | surface `#ffffff` | 7,00 ∶ 1 | 4,5 ∶ 1 |
| action-fg `#ffffff` | action-bg `#2b5c8a` | 7,00 ∶ 1 | 4,5 ∶ 1 |
| selection-fg `#2b5c8a` | selection-bg `#eaf1f8` | 6,14 ∶ 1 | 4,5 ∶ 1 |
| info-fg `#245c83` | info-bg `#ecf3f9` | 6,39 ∶ 1 | 4,5 ∶ 1 |
| success-fg `#276749` | success-bg `#ebf5ef` | 6,03 ∶ 1 | 4,5 ∶ 1 |
| warning-fg `#8a5700` | warning-bg `#fff4db` | 5,58 ∶ 1 | 4,5 ∶ 1 |
| error-fg `#b42318` | error-bg `#fef3f2` | 6,05 ∶ 1 | 4,5 ∶ 1 |
| danger-fg `#ffffff` | danger-bg `#b42318` | 6,57 ∶ 1 | 4,5 ∶ 1 |
| disabled-text `#626d79` | disabled-bg `#eceff2` | 4,57 ∶ 1 | 4,5 ∶ 1 |
| border-control `#7c8793` | surface `#ffffff` | 3,66 ∶ 1 | 3 ∶ 1 |
| focus-ring `#0b5fff` | surface `#ffffff` | 5,13 ∶ 1 | 3 ∶ 1 |
| focus-ring `#0b5fff` | surface-subtle `#f3f5f7` | 4,69 ∶ 1 | 3 ∶ 1 |

<!-- auto:end -->

<a id="quellen"></a>

## 17. Quellen und Herkunft

- Ausgangspunkt ist die Datenwerkstatt, `dateninfrastruktur-datenwerkstatt/docs/DESIGN_SYSTEM.md`, Fassung 1.4 vom 25. Oktober 2026. Die hier festgelegte Typografie, Kompaktheit und die technischen Ansichten sind eigenständige Entscheidungen.
- Die erste Referenzimplementierung ist [GitBucket Modern Theme, Stand 1d6cc89](https://github.com/edigonzales/gitbucket-modern-theme-plugin/blob/1d6cc8914801e0bbf6ee667d3991332349d1331c/src/theme/modern.css). [Aktuelle Quelle](../src/theme/modern.css) und [Schriften mit Lizenzen](FONT_PROVENANCE.md).
- [Zuordnung und Prüfmatrix](DESIGN_SYSTEM_GITBUCKET.md#nachweise) · [Generator und Kontrastberechnung](../scripts/design-system.mjs) · [Prüfprotokoll](verification.md).

Redmine erhält bei der Umsetzung einen eigenen Leitfaden. Diese Fassung trifft keine Aussage über die Konformität eines bestehenden Redmine-Themes.
