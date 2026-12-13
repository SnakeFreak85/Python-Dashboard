# Changelog

Alle relevanten Änderungen an TerraControl werden in dieser Datei dokumentiert.

## 1.0.4-rc.11

- „Benötigte Futtertiere“ zeigt unter Aufgaben die Futtergrößen, Mengen und Tiernamen für die fällige Sammelfütterung.

- Zuchtprognose für Spinnen um weitere Arten, Quellen und ausgewiesene Gattungsrichtwerte erweitert.

- Spinnenverpaarung direkt im Tierprofil erfassen. Kokonbau, Schlupf und Verlassen des Kokons mit automatischen artspezifischen Richtwerten, eigenen Beobachtungen und optionalen Vorgaben verfolgen.

- Spinnen erhalten auswählbare Entwicklungsphasen mit bestätigbaren Vorschlägen bei vollständigen Häutungen. Nummerierte Häutungsstadien bleiben separat.

- Aufgaben können fällige Fütterungen als vorausgewählte Sammelrunde öffnen.
- Pflegeeinträge lassen sich in der Chronik bearbeiten. Mengenänderungen
  gleichen gespeicherte Futterabbuchungen mit dem Vorrat ab.
- Eigene wiederkehrende Pflegeaufgaben mit Verlauf ergänzt.
- Spinnenanlage und Bearbeitung unterstützen Körperlänge und Stadium.
  Häutungseinträge können Messwerte, Stadium und ein Foto enthalten.

- Ein kontextabhängiger Rückweg im Tierprofil merkt sich den Zustand der
  Tierliste. Neue Pflegeeinträge sind in der Chronik hervorgehoben und
  bieten bei Einstieg über „Aufgaben“ einen direkten Rücksprung.
  „Mehr zum Tier“ zeigt kompakte Zeilen und eine separate Löschaktion.

- Die Buttons „Dokumente“ und „Tierpass“ aus „Mehr zum Tier“ entfernt.

- Tiergruppen öffnen direkt eine durchsuchbare Tierliste mit Gattungs- und
  Artfiltern. Das Profil bietet Schnellaktionen für Pflege und eine
  filterbare Chronik. Weitere Profilfunktionen stehen unter „Mehr zum Tier“.

- Neue Hauptnavigation mit Start, Aufgaben, Bestand, Futter und Mehr. Auf der
  Startseite führen Kacheln direkt in Tiergruppen und zu fälligen Aufgaben.
  Der Bestand bietet eine Suche und einen direkten QR-Zugang.

- Startseite mit kompakterer Begrüßung, flachen Kennzahlen und besser lesbaren Schnellaktionen überarbeitet.

- Der Abgabenachweis kennzeichnet jeden Eintrag der Pflegehistorie mit Kategorie und Datum, auch auf PDF-Folgeseiten. Die Abschnittsüberschriften haben in der mobilen Vorschau einen dunklen Text auf hellem Grund.

- Tierbezogene Besonderheiten mit mehreren aktiven Einträgen, individuellen
  Bezeichnungen und Abschlussverlauf ergänzt. Fütterungsversuche lassen sich
  terminieren und reguläre Erinnerungen pausieren. Erfolgreiche Einzel- und
  Sammelfütterungen sowie vollständige Häutungen aktualisieren den Status.
  Smart Dashboard und Bestandsübersicht zeigen aktive Besonderheiten an.

- Tropic Shop auf Kategorie-/Variantenabruf und den öffentlichen Preisendpunkt
  umgestellt; reguläre Kaufpreise werden getrennt von Abo-Preisen ausgewertet.
- Frostfuttertiere.de, Frostfutter-Online und Terraristikladen hinzugefügt.
  Vorgeschaltete Shopüberschriften, WooCommerce-Preisfelder und „Stck“-Mengen
  werden korrekt gelesen; nicht lesbare Preise erhalten einen eigenen Status.
- Nur Anbieter der gewählten Kategorie erscheinen unter geprüften Lieferanten.
  Abweichende kurze Gewichtsangaben aus Händlerbeschreibungen bleiben sichtbar.


- Angebots- und Versandlinks im Futterpreisvergleich als vollbreite Buttons
  untereinander angeordnet; Umbruch und Überlappung auf schmalen Displays behoben.


- Futterpreisvergleich auf alle ermittelten Größen und Packungen umgestellt;
  einzelne Größeneingaben entfallen. Identische und ähnliche Größen sowie
  abweichende Packungsmengen werden ausdrücklich markiert.
- Eigene Ergebnisseite `feederPriceResults` ersetzt das Ergebnisfenster.
  Backend-Änderung erfordert erneutes Deployment von `compareFeederPrices`.


- Futterpreisvergleich unter Verpaarungsplanung auf der Startseite ergänzt:
  Stammlieferant, Abholung/Lieferung, Frosttier-Einzelpreise und getrennte
  Stück-/Grammangebote bei lebenden Heimchen und argentinischen Waldschaben.
- Günstigere verfügbare Angebote erscheinen im gemeinsamen Dialog mit
  Ersparnis, Packungsmenge, Shoplink und tatsächlichem Abrufzeitpunkt.
  Ausfälle und fehlende vergleichbare Preise werden ausdrücklich angezeigt.
- Firebase Function `compareFeederPrices` und begrenzte Shopadapter ergänzt;
  ein zusätzliches Firebase-Deployment ist für Livepreise erforderlich.
  Versandkosten sind nicht Teil des Warenpreisvergleichs.


- Zentrale, erweiterbare Sprachauswahl ergänzt: Beim ersten Start erscheint ein
  einmaliger TC2-Dialog für Deutsch oder Englisch; die Gerätesprache wird
  vorausgewählt und nicht unterstützte Sprachen fallen auf Englisch zurück.
- Spracheinstellungen werden pro Benutzergerät getrennt vom persönlichen oder
  gemeinsamen Tierbestand gespeichert und bleiben im Systembereich jederzeit
  änderbar.
- Deutsche und englische Locale-Dateien, dynamische Übersetzung neu gerenderter
  Oberflächen sowie lokalisierte Datums-/Zeitdarstellung im Einstellungsbereich
  ergänzt; weitere europäische Sprachpakete können ohne neue UI-Architektur
  folgen.

- QRCode.js in der unveränderten Version 1.0.0 lokal eingebunden und in die Offline-App-Shell aufgenommen; App und Abgabeseite benötigen für die QR-Erzeugung kein externes CDN mehr. Die Abgabeseite lädt außerdem die Tier-Engine wieder vor dem Store.
- Produktive Leser für Futterbestand, Dokumente und Einstellungen vom veränderbaren Live-Store getrennt; UI, Dashboard, KI, Backup, QR und Firebase verwenden keine direkten `NGTStore.data()`-Zugriffe mehr.
- Herkunftsnachweis-Bilder werden vor der lokalen Einbettung verkleinert, als JPEG komprimiert und auf 450 KiB begrenzt; sehr große Quelldateien werden verständlich abgewiesen.
- Firestore-Snapshots werden vor dem Schreiben auf ihre UTF-8-Größe geprüft; große Datenstände warnen frühzeitig und werden mit Sicherheitsabstand zur Dokumentgrenze verständlich gestoppt.
- Schreibende Befehlsausführung von Schnelleingabe und App-Chat in `ai-actions.js` vereinheitlicht; Fütterung, Verweigerung, Gewicht, Häutung, Standardfutter und Futterbestand besitzen keine parallele Ausführungslogik mehr.
- Eigenen End-to-End-Browsertest für Schnelleingabe und Chat ergänzt; Fütterung, Verweigerung, Gewicht und Häutung sind bis zur Tierprofilanzeige und Futterbestandswirkung abgesichert.
- Auswahl, Gruppierung und Zählung für Startseite und Smart Dashboard in `dashboard-data.js` vereinheitlicht; beide Ansichten verwenden dieselben aktiven Tiere, Fälligkeiten, Dokumente und Nachkaufpositionen.
- Eigenen Browser-Charakterisierungstest für Startseite und Smart Dashboard ergänzt; Bestandsabgrenzung, Fälligkeiten, Dokumentzählung, UUID-Routen und Nachkaufliste sind vor der Zusammenführung gemeinsamer Datenlogik abgesichert.
- Store-Migrationen mit versionierten Alt-, Misch- und aktuellen Daten-Fixtures gegen Tierverlust, UUID-Duplikate, Feldalias-Verlust und unbeabsichtigte Bildbereinigung abgesichert.
- Nachzuchtenbereich verhaltensneutral in gemeinsamen Kern, Editor und Ansichts-Controller aufgeteilt.
- Nicht verwendete Nachzuchten-APIs für direktes Editor-Einfügen und separates Löschen entfernt; Speichern und zentrale Profil-Löschung bleiben unverändert.
- Eigenen Browser-Charakterisierungstest für Nachzuchten ergänzt; Filter, UUID-Editor, Futterverknüpfung, Aliasfelder, Historienerhalt und Nummernkreis sind vor der Modularisierung abgesichert.
- Lokale Sicherungen aus Backup- und Kontoseite auf ein gemeinsames Export- und Importformat im Store umgestellt.
- Widersprüchliche Backup-Metadaten (`1.0.4` und `1.0.4-rc4`) auf den unveränderten App-Stand `1.0.4-rc.11` korrigiert und Importvalidierung vereinheitlicht.
- Nachweislich ungenutzte Store-Funktionen `addFood()` und `reduceFood()` entfernt; Futterbestand besitzt keine parallelen, schwächer validierten Schreibpfade mehr.
- Legacy-Fotomigration auf Arbeitskopien umgestellt; ein Tier übernimmt migrierte Metadaten erst nach vollständig erfolgreicher Verarbeitung.
- Einzel- und Gesamtmigration schreiben Fotolisten über eine gemeinsame Store-Operation; redundante zusätzliche Speicheraufrufe entfernt.
- Verkäuferdaten werden über eine zentrale Store-Operation gespeichert; das Einstellungsmodul verändert `settings` nicht mehr direkt.
- Andere Einstellungen bleiben beim Speichern erhalten, während veraltete globale Pflegeintervalle weiterhin gezielt entfernt werden.
- Anlegen, Bearbeiten, Bestandsänderung und Löschen von Futterpositionen auf zentrale ID-basierte Store-Operationen umgestellt.
- Duplikaterkennung und Bestätigungsdialoge bleiben als Bedienlogik im Futtermodul; direkte Änderungen an `foodInventory[]` wurden dort entfernt.
- Standardfutter-Änderungen aus Schnelleingabe und Chat auf einen gemeinsamen Store-Pfad umgestellt.
- Kanonischer Futterschlüssel, Typ, Größe, Zustand und verknüpfte Bestands-ID bleiben bei Standardfutter-Änderungen synchron.
- Hinzufügen, Titelbildwechsel und Löschen von Tierfotos auf stabile, zentrale Store-Operationen umgestellt.
- Fotoaktionen verwenden die Tier-UUID und unterstützen stabile Foto-IDs; nach dem Löschen eines Titelbilds wird ein verbleibendes Foto kontrolliert übernommen.
- Bestandsänderungen aus Schnelleingabe und Chat auf einen gemeinsamen, validierten Store-Pfad umgestellt.
- Neue Futterpositionen aus Spracheingaben werden kanonisch normalisiert; negative Bestände und doppelte Positionen werden verhindert.
- Nachweislich ungenutzte Parallelimplementierungen für Google-Drive-Sync, Schnelleingabe und die frühere Timeline aus `v500/` entfernt.
- Veralteten Firebase-Platzhalter entfernt; Firestore-Synchronisation, aktive Schnelleingabe und Profilchronik behalten jeweils einen eindeutigen produktiven Einstiegspfad.
- Die fünfstufige Überschreibungskette für Tiergruppenbilder in eine einzige verbindliche Icon-Implementierung zusammengeführt.
- Veraltete Spinnen-, Icon-Policy- und Schildkröten-Patchdateien aus App-Einstieg und Service-Worker entfernt; das sichtbare Ergebnis bleibt erhalten.
- Browsertests bilden nun die tatsächlich produktiv geladenen Tierbilder, leere unbekannte Gruppen und die finalen Spinnen- und Schildkrötendarstellungen ab.
- Gewichts-, Häutungs- und Gesundheitseinträge aus Profil, Schnelleingabe und Chat auf zentrale Store-Pfade sowie gemeinsame Ereignismodelle umgestellt.
- Das zuvor ungenutzte `profile-history`-Modul aktiviert und doppelte Verlaufslogik aus `profile-core` entfernt.
- Gesundheitshistorien werden beim Laden defensiv initialisiert, chronologisch sortiert und in der gemeinsamen Tierchronik berücksichtigt.
- Regressionstests für Historieneinträge, Quellzuordnung, Gewichtsaktualisierung und ID-basierte Löschung ergänzt.
- Automatische Taxonomie-Dekoration durch den DOM-Beobachter mit einem eigenen Browser-Regressionstest abgesichert.
- Automatische Firebase-Synchronisation gegen das Überschreiben lokaler Bestände durch fehlende, leere oder zeitlich nicht eindeutig einordenbare Cloud-Daten abgesichert.
- Konfliktentscheidung zwischen lokalem Stand und Firestore in einer reinen `NGTSyncPolicyEngine` zentralisiert; bewusstes manuelles Laden aus der Cloud bleibt nach Bestätigung möglich.
- Änderungen während eines laufenden Firestore-Speichervorgangs lösen zuverlässig einen weiteren Speicherlauf aus, statt unbemerkt verloren zu gehen.
- Fütterungs- und Gewichtsfälligkeiten sowie Gesundheitsstatus in einer gemeinsamen `CareRulesEngine` vereinheitlicht.
- Deaktivierte Intervalle werden in Startseite, Smart Dashboard, Profil und KI einheitlich respektiert; aktive Intervalle ohne bisherigen Eintrag gelten nachvollziehbar als fällig.
- Doppelte Fälligkeits- und Gesundheitslogik aus Dashboard, Smart Dashboard, Profil und Tierkarten entfernt und mit deterministischen Regressionstests abgesichert.
- Futterbestands-Normalisierung und Nachkaufentscheidung in einer reinen `FoodInventoryEngine` vereinheitlicht.
- Lesende Futteransichten verändern Store-Datensätze nicht mehr; fehlende Mindestbestände verwenden verbindlich den Wert `5`, explizite Werte einschließlich `0` bleiben erhalten.
- Startseite, Smart Dashboard und KI verwenden dieselbe Mindestbestandsregel; das Smart Dashboard zeigt nur noch tatsächlich nachzukaufende Positionen.
- Fütterungseinträge aus Tierprofil, Schnelleingabe und Chat auf einen zentralen Store-Pfad sowie ein gemeinsames Datenmodell umgestellt.
- Futtergewicht und Stückzahl getrennt, Legacy-Einträge kompatibel normalisiert und die Anzeige in Profil, Chronik, Timeline, Tierpass und PDF vereinheitlicht.
- Regressionstests für 150-g-Fütterungen, Bestandsabzug und verweigertes Futter ergänzt.
- Tier-, Profil-, Editor- und Smart-Dashboard-Verweise auf stabile UUIDs umgestellt; alte Index-Routen bleiben als kompatibler Fallback lesbar.
- UUID-basierte Store-Operationen zum Auflösen, Aktualisieren und Löschen ergänzt und gegen veränderte Array-Reihenfolgen getestet.
- `animals[]` als führenden Tierbestand abgesichert: Legacy-Listen werden nur noch beim Laden oder Import eingelesen und können gelöschte Tiere beim Speichern nicht wiederherstellen.
- Tierlöschung zentral über `NGTStore.deleteAnimal()` vereinheitlicht und mit Regressionstests für Migration, Persistenz, Nachzuchten und ungültige Indizes abgesichert.
- Löschschaltfläche im Tiereditor robust eingebunden, sodass sie bei allen vorhandenen Tieren unabhängig von kleinen Markup-Abweichungen angezeigt wird.
- Tierbestand verhaltensneutral in `animals-core`, `animals-food`, `animals-stock`, `animals-editor` und den `animals`-Controller aufgeteilt.
- Browser-Charakterisierungstests für Bestandsfilter, Editor, Legacy-Felder und öffentliche `NGTAnimals`-API ergänzt.
- App-Smoke-Test gegen frühes Laden des App-Frames abgesichert und um die Prüfung der Service-Worker-App-Shell erweitert.
- Fehlende Abschlussklammer in `ai-query.js` behoben und die globale AI-Abfrage im Smoke-Test abgesichert.
- Browser-Charakterisierungstest für Taxonomie-Normalisierung, lokalen Cache, Bild-Fallbacks und UI-Dekoration ergänzt.
- Taxonomiedaten verhaltensneutral in Core-, Store- und Cloud-Module mit kompatiblem `NGTTaxonomy`-Controller aufgeteilt.
- Taxonomie-UI verhaltensneutral in Illustrations-, Dekorations- und kompatiblen `NGTTaxonomyUI`-Controller aufgeteilt.
- Aktive App-Bereiche, öffentliche Einstiegsseiten, Dokumentencenter und Legacy-Einstiege auf den gemeinsamen TC2-Standard umgestellt.
- Native Browser-Dialoge durch zugängliche TC2-Dialoge ersetzt und einen Browser-Test für TC2-Markup, Dialoge, Versionen und mobile Überläufe ergänzt.
- Sämtliche internen App-Routen und Unteransichten verwenden nun zentral den kompakten Kopfbereich, Hamburger-Button, Seitenrahmen und die Breite von Startseite und Smart Dashboard.
- `PROJECT_HANDOFF.md` als verbindliche Übergabe für neue Projektchats ergänzt und README, Handbook sowie Agent-Anweisungen auf den aktuellen Stand gebracht.

- `v500/` als aktive Codebasis konsolidiert.
- TerraControl-Branding, TC2-Oberfläche und mobile PWA-Nutzung vereinheitlicht.
- Tierverwaltung, Tierprofil, Taxonomie, Nachzuchten, Futterverwaltung, QR-Tierpass, Backup und Firebase-Synchronisation weiterentwickelt.
- AnimalEngine als zentrale tierbezogene Fachlogik erweitert.
- Browser-Checks für zentrale AnimalEngine-Funktionen ergänzt.
- App-Smoke-Test für Einstiegspunkt, lokale Assets, globale APIs, Store und Modulregistrierung ergänzt.
- Nicht mehr verwendete v1-Root-Assets entfernt.
- Versionsangaben, Cache-Busting-Parameter, Manifest und Service-Worker-Cache auf `1.0.4-rc.11` vereinheitlicht.
- Service-Worker-App-Shell auf alle lokal geladenen produktiven Module erweitert.
- Bestätigte Profil-Hilfslogik auf AnimalEngine umgestellt.
- Tierprofil in `profile-core`, `profile-food`, `profile-health`, `profile-passport`, `profile-photos` und den Profil-Controller aufgeteilt.
- README und Developer Handbook auf die modulare Profilarchitektur und den aktuellen Projektstand aktualisiert.
- `AGENTS.md` mit verbindlichen Repository-Regeln für Codex und andere Coding Agents ergänzt.

## 1.0.0

- Version 1.0 im Branch `release/v1` vorbereitet.
- PWA-Manifest auf den damaligen Release-Stand angepasst.
- Service-Worker-Cache auf Version 1.0 benannt.
- Erstes README mit Projektstruktur, Funktionsumfang und Betriebshinweisen ergänzt.
