/**
 * German versions of the starting content, keyed like the English originals. Machine-assisted and not yet checked by a
 * German speaker, which is why every German page says so at the end. `pnpm db:german` copies them into empty fields.
 */
import type { PostGerman, ProjectGerman, SiteGerman, StageGerman } from "@/features/content/german";

export const site: SiteGerman = {
  role: "Softwareentwickler",
  location: "Kalkutta, Indien",
  availability: "",
  bio: "Ich bin Full-Stack-Entwickler aus Kalkutta in Indien. Ich arbeite bei Citizen Techies an einer Projektmanagement-Plattform für Bauunternehmen, bei der KI-Agenten das Team unterstützen, und betreue Anonify, ein quelloffenes Werkzeug zum Schwärzen von Dokumenten. Für den Masterstudiengang Research in Computer and Systems Engineering an der TU Ilmenau ziehe ich nach Ilmenau.",
};

/** By English title and organisation, because stages have no address of their own. */
export const stages: Record<string, StageGerman> = {
  "TU Ilmenau": { title: "M.Sc. Research in Computer and Systems Engineering", city: "Ilmenau", country: "Deutschland" },
  "Citizen Techies": { title: "Softwareentwickler", city: "Kalkutta", country: "Indien" },
  BreadButter: { title: "Full-Stack-Entwickler", city: "Kalkutta", country: "Indien" },
  Struxo: { title: "Softwareentwickler (Associate)", city: "Kalkutta", country: "Indien" },
  Jobgenix: { title: "Praktikant in der Softwareentwicklung", city: "Kalkutta", country: "Indien" },
  "Techno India University": { title: "B.E. Informatik", city: "Kalkutta", country: "Indien" },
};

export const imageAlts: Record<string, string> = {
  "blog/anonify-workflow-anim.webp": "Anonify im Einsatz: Vorschläge werden geprüft und eine geschwärzte Datei wird exportiert",
  "blog/anonify-journey.webp": "Schaubild einer Datei auf ihrem Weg durch Anonify, vom Hochladen bis zum geprüften Download",
  "covers/anonify.webp":
    "Illustration: Die Low-Poly-Figur zieht einen schwarzen Balken über eine Zeile eines riesigen leuchtenden Dokuments, und grüne Buchstaben rieseln herab",
  "covers/code-space.webp": "Illustration: Die Low-Poly-Figur spielt an einem Arcade-Automaten, auf dessen Bildschirm Codezeilen leuchten",
  "covers/tapup.webp": "Illustration: Dateien fliegen von der Low-Poly-Figur in einen gelben Ordner, jede mit einem grünen Etikett",
  "covers/assessor-agent.webp":
    "Illustration: Die Low-Poly-Figur prüft eine Liste mit der Lupe, daneben steht ein Tresor mit dem Symbol von Assessor Agent",
  "covers/anonify-original.webp":
    "Illustration: Das erste Anonify-Logo, ein Schild mit Kapuzenfigur, steht wie ein Museumsstück auf einem Sockel, und die Low-Poly-Figur blickt zurück",
  "covers/agent-asks.webp":
    "Illustration: Ein kleiner Roboter hält ein Dokument mit einer grünen Zeile hoch, und die Low-Poly-Figur greift nach einem grünen Knopf",
  "covers/old-project.webp":
    "Illustration: Die Low-Poly-Figur hebt mit einem Kaffee in der Hand einen alten Computer mit grünem Warnzeichen aus einer Holztruhe",
};

export const projects: Record<string, ProjectGerman> = {
  anonify: {
    title: "Anonify 2.0",
    tagline: "Schwärzen, das die Daten wirklich entfernt",
    summary:
      "Ein quelloffenes Werkzeug, das sensible Angaben in Dokumenten findet, einen Menschen entscheiden lässt und sie endgültig entfernt.",
    role: "Entwickler und Betreuer",
    body: `## Das Problem

Ein schwarzer Balken über einem Namen entfernt ihn nicht. Oft steckt der Text noch in der Datei und wartet darauf, dass ihn jemand markiert, danach sucht oder das Dokument in einem anderen Programm öffnet.

## Die Regel dahinter

Die KI schlägt vor, die Anwendung führt aus, und entfernt wird nur, was ein Mensch bestätigt hat.

Du lädst eine Datei hoch. Anonify schlägt vor, was sensibel aussieht, du nimmst jeden Vorschlag an oder lehnst ihn ab, und am Ende entsteht ein neues Dokument ohne die bestätigten Stellen. Das Original wird beim Hochladen versiegelt und nie verändert.

![Anonify im Einsatz: Vorschläge werden geprüft und eine geschwärzte Datei wird exportiert](/media/blog/anonify-workflow-anim.webp "1200x534 Hochladen, Vorschläge prüfen, exportieren.")

## So funktioniert es

1. **Quelle.** Die hochgeladene Datei wird verschlüsselt und nicht mehr angefasst.
2. **Vereinheitlicht.** Jedes Format wird in dasselbe Modell aus Seiten und Textabschnitten übersetzt.
3. **Schwärzungen.** Vorschläge und menschliche Entscheidungen werden getrennt gespeichert.
4. **Ausgabe.** Aus der Quelle und den bestätigten Entscheidungen entsteht eine neue Datei.

\`\`\`mermaid
flowchart LR
  accTitle: Der Weg einer Datei durch Anonify
  A[Deine Datei, versiegelt] --> B[Seiten und Text]
  B --> C[KI schlägt vor]
  C --> D{Bestätigst du?}
  D -->|ja| E[Fehlt in der neuen Datei]
  D -->|nein| F[Bleibt, wie es ist]
  E --> G[Gelesen wie von einem Angreifer]
  F --> G
  G --> H[Herunterladen]
\`\`\`

Muster wie Telefonnummern finden zuerst ganz normale Regeln. Das Sprachmodell kommt nur dort zum Einsatz, wo der Zusammenhang zählt. Das hält die Kosten niedrig und die Ergebnisse berechenbar.

Jedes Format wird so behandelt, wie es das braucht. Eine Word-Datei wird direkt bearbeitet, damit ihre Formatierung erhalten bleibt. Eine PDF-Seite mit Schwärzungen wird aus Pixeln neu aufgebaut, denn Text in einem PDF lässt sich nicht sicher übermalen. Ein Postfach wird in einzelne Nachrichten zerlegt, geprüft und wieder zusammengesetzt.

## Vertrauen ist gut, Kontrolle ist besser

Bevor sich etwas herunterladen lässt, wird die fertige Datei noch einmal geöffnet und so gelesen, wie es ein Angreifer tun würde. Ist ein entfernter Wert noch da, schlägt der Export fehl.

## Der aktuelle Stand

Anonify verarbeitet PDF, Word, Excel, PowerPoint, E-Mails, ganze Postfächer, CSV, reinen Text, RTF und Bilder. Du kannst deinen eigenen KI-Anbieter einbinden, auch Modelle, die komplett auf deinem Rechner laufen. Das Projekt steht unter der Apache-2.0-Lizenz und läuft aus einem veröffentlichten Docker-Image.`,
  },
  "assessor-agent": {
    title: "Assessor Agent",
    tagline: "KI-Hilfe für Nachweise, die das Haus nicht verlassen dürfen",
    summary:
      "Ein Helfer für Sicherheitsprüfungen, der auf dem eigenen Rechner läuft, alles verschlüsselt und jede Entscheidung einem Menschen überlässt.",
    role: "Hauptentwickler",
    body: `## Das Problem

IRAP-Prüfer kontrollieren, ob eine Organisation die Sicherheitsvorgaben der australischen Regierung erfüllt. Dafür lesen sie Berge von Nachweisen, ordnen sie Hunderten von Vorgaben zu und fragen nach allem, was fehlt.

Beim Lesen könnte KI helfen. Die Nachweise sind aber oft zu heikel für einen Onlinedienst, und jede Entscheidung muss sich später erklären lassen.

## Die Regel dahinter

Das Modell schlägt vor. Entscheiden darf nur der Mensch, und nichts Ungeprüftes wird exportiert.

\`\`\`mermaid
flowchart LR
  accTitle: Wie aus einem Nachweis eine Entscheidung wird
  A[Nachweis, verschlüsselt] --> B[Feste Regeln finden Lücken]
  B --> C[Lokales Modell schlägt vor]
  C --> D{Steht das Zitat wirklich da?}
  D -->|nein| E[Zurückgehalten]
  D -->|ja| F{Der Mensch entscheidet}
  F --> G[Signierter Eintrag]
\`\`\`

## So funktioniert es

- **Alles bleibt auf deinem Rechner.** Das Programm läuft ohne Internet und spricht nur mit dem Modell, das du auswählst. Standardmäßig läuft dieses Modell auf Hardware, der du vertraust.
- **Auf der Festplatte ist alles verschlüsselt.** Das gilt auch für Dateinamen und den Suchindex, und abschalten lässt es sich nicht.
- **Zuerst kommen feste Regeln.** Fehlende Nachweise, veraltete Dokumente und kaputte Verweise findet gewöhnlicher Code. Das Modell kommt nur dran, wenn etwas gelesen und verstanden werden muss.
- **Dateien gelten als gefährlich.** Jede wird in einem eigenen Prozess ohne Netzwerk geöffnet, der beendet wird, wenn er zu lange braucht oder zu viel Speicher belegt.
- **Jeder Schritt wird festgehalten.** Das Protokoll ist verkettet und signiert, spätere Änderungen fallen also auf.

## Wo es steht

Es ist eine frühe Version, die sich noch schnell verändert. Sie läuft im Terminal unter Linux, macOS und Windows, und wer möchte, bekommt dazu eine Desktop-App mit demselben Kern. Der Code ist öffentlich.

Das Werkzeug ist weder zertifiziert noch unabhängig geprüft, und es hat keine Verbindung zum Australian Signals Directorate, das hinter dem IRAP-Programm steht.`,
  },
  tapup: {
    title: "TapUp",
    tagline: "Dateien, die sich selbst beschriften",
    summary: "Ein Ort für deine Dateien, an dem jede ihre eigenen Schlagwörter bekommt, damit du sie über ihr Thema wiederfindest.",
    role: "Entwickler",
    body: `## Das Problem

Dateien sammeln sich schneller an, als irgendjemand sie sortiert. Einen Monat später weißt du noch, worum es in einem Dokument ging, aber nicht mehr, wie es heißt.

## Die Idee

Du legst eine Datei ab, und TapUp vergibt die Schlagwörter. Danach findest du sie über ihren Namen oder über ihr Thema.

\`\`\`mermaid
flowchart LR
  accTitle: Der Weg einer Datei durch TapUp
  A[Dein Browser] -->|lädt direkt hoch| B[Cloud-Speicher]
  B -->|schickt eine Nachricht| C[Dienst für Schlagwörter]
  C --> D[Zwischenspeicher]
  D -->|einmal am Tag| E[Datenbank]
  D --> F[Suche nach Name oder Schlagwort]
\`\`\`

## So funktioniert es

- **Der Server fasst die Datei nie an.** Er gibt deinem Browser einen Link, der 15 Minuten gilt, und der Upload geht direkt zu Google Cloud Storage.
- **Auf die Schlagwörter wartet niemand.** Kommt eine Datei an, verschickt der Speicher eine Nachricht. Ein eigener Dienst sucht die Schlüsselwörter heraus und meldet sich zurück.
- **Erst schnell, dann sicher.** Neue Angaben landen in einem Redis-Zwischenspeicher und sind sofort da. Einmal am Tag werden sie nach PostgreSQL übertragen.
- **Auch andere Programme können es nutzen.** Du kannst eigene API-Schlüssel anlegen, und für den Upload per Code gibt es ein [kleines Paket auf npm](https://www.npmjs.com/package/tapup-wrapper-client).

## Der knifflige Teil

Einen Tag lang gibt es die neuesten Angaben nur im Zwischenspeicher. Deshalb merkt sich die tägliche Übertragung, was sie schon kopiert hat, und nichts wird doppelt übertragen.`,
  },
  "code-space": {
    title: "CodeSpace",
    tagline: "Code im Browser schreiben und ausführen",
    summary:
      "Eine Programmierumgebung im Browser, die eingereichten Code in einem Container mit allen nötigen Laufzeitumgebungen ausführt.",
    role: "Entwickler",
    body: `## Das Problem

Ich wollte eine Seite, auf der du Code eintippst, auf einen Knopf drückst und siehst, was er tut. Dahinter braucht der Server für jede Sprache eine funktionierende Umgebung.

## So funktioniert es

Du meldest dich an, wählst Python, C, C++, JavaScript oder PHP und lässt deinen Code laufen. Er wird in deinem Konto gespeichert, du kannst also später weitermachen.

Jede Sprache nimmt ihren eigenen Weg. Python-Code geht direkt an den Interpreter. C und C++ werden in eine Datei geschrieben, übersetzt, gestartet und danach wieder aufgeräumt. Was das Programm ausgibt, erscheint auf der Seite, und Fehlermeldungen auch.

## Was sich später geändert hat

Wegen der vielen Sprachen ließ sich die erste Version kaum irgendwo betreiben. Ein Jahr später habe ich die Anwendung mit allem, was sie braucht, in ein einziges Docker-Image gepackt und bei Google Cloud bereitgestellt. Auf meinem Laptop und in der Cloud lief derselbe Container, von Hand installiert werden musste nichts.

## Was ich heute anders machen würde

Alle Programme liefen im selben Container und ohne Zeitlimit. Heute bekäme jeder Lauf seine eigene kleine Umgebung, die sich nach ein paar Sekunden schließt.

## Was ich gelernt habe

Beim Bauen habe ich gelernt, wie ein Server andere Prozesse startet und steuert und wie viel Einrichtungsarbeit einem ein Container abnimmt.`,
  },
  "anonify-original": {
    title: "Anonify, das Original",
    tagline: "Der Prototyp, der Version zwei nötig machte",
    summary: "Ein Werkzeug zum Schwärzen von PDFs auf Basis klassischer Sprachverarbeitung. Ohne dieses Projekt gäbe es Anonify 2.0 nicht.",
    role: "Entwickler, in einem Team von vier Leuten",
    body: `## Was es konnte

Das erste Anonify fand persönliche Angaben in PDFs mit der Eigennamenerkennung von spaCy, und die Stärke der Schwärzung ließ sich einstellen. Es hatte ein Frontend in React und ein Backend in Flask, beides zusammen in Docker verpackt.

## Warum ich es neu gebaut habe

Es entstand zu einer Zeit, in der Sprachmodelle teuer waren und klassische Sprachverarbeitung den Großteil der Arbeit erledigte. 2026 brachte mich eine E-Mail über eine auslaufende Version zurück zum Code, und mir wurde klar, wie viel sich verändert hatte. Also habe ich von Grund auf neu angefangen.

[Mehr über Anonify 2.0](/de/work/anonify).`,
  },
};

export const posts: Record<string, PostGerman> = {
  "journey-of-a-file-through-anonify": {
    title: "Die Reise einer Datei durch Anonify",
    excerpt: "Eigene KI einbinden und Streaming: Beides ist da, 14 Versionen später. Hier ist die ganze Maschine auf einer Seite.",
    body: `Vor zwei Wochen habe ich geschrieben, dass bei Anonify als Nächstes „eigene KI einbinden“ und „Streaming“ anstehen. Beides ist fertig, und noch viel mehr: v1.2 bis v1.10 in 14 Versionen.

Deshalb gibt es diesmal die ganze Maschine auf einer Seite.

![Schaubild einer Datei auf ihrem Weg durch Anonify: Hochladen, Versiegeln, Auslesen, Erkennen, Prüfen, Exportieren, Kontrollieren und Herunterladen. Die Beschriftung ist englisch](/media/blog/anonify-journey.webp "1536x1024 Der Wert, den du bestätigt hast, steckt nicht in der Datei, die du herunterlädst.")

## Die Architektur in vier Buchstaben

- **A, die Quelle.** Deine hochgeladene Datei, versiegelt und nie wieder angefasst.
- **B, vereinheitlicht.** Jedes Format, übersetzt in eine gemeinsame Sprache aus Seiten und Abschnitten.
- **C, Schwärzungen.** Vorschläge der KI und deine Entscheidungen, mit Absicht getrennt.
- **D, die Ausgabe.** Eine ganz neue Datei, gebaut aus A und nur dem, was du bestätigt hast.

Bevor eine Datei das Haus verlässt, wird sie noch einmal geöffnet und so gelesen, wie es ein Angreifer tun würde. Hat ein bestätigter Wert überlebt, gibt es keine Datei und keinen Link.

## Neu seit dem letzten Mal

**25 KI-Anbieter.** Darunter auch lokale wie Ollama und LM Studio, damit dein Text auf deinem Rechner bleiben kann.

**Streaming und Verschlüsselung in Blöcken.** Der Speicherbedarf bleibt gleich, egal wie groß die Datei ist.

**Suche, RegEx-Regeln und Hush.** Hush ist ein Assistent, der nichts ändern kann, bevor du es freigibst.

**Postfächer rein, Postfächer raus.** Lade ein Postfach hoch und du bekommst ein geschwärztes Postfach zurück.

## Wie es weitergeht

Als Nächstes kommt der erste Modellvergleich. Er soll zeigen, ob „erst RegEx, dann das Modell“ wirklich Tokens spart. Die Zahlen veröffentliche ich so oder so.

Anonify ist Open Source unter Apache-2.0. [Probier es aus, mach es kaputt, gib ihm einen Stern](https://github.com/Anonify-v2-0/Anonify2.0).

*Zuerst [auf LinkedIn](https://www.linkedin.com/feed/update/urn:li:activity:7510520135216947200/) erschienen, auf Englisch.*`,
  },
  "anonify-one-week-later": {
    title: "Anonify, eine Woche später",
    excerpt: "Vier Versionen, sechs neue Formate und ganze Postfächer. Was in der ersten Woche nach dem Neustart fertig wurde.",
    body: `Seit fast einer Woche ist Anonify wieder da, und so viel Spaß hatte ich beim Bauen schon lange nicht mehr.

Ja, ich habe eine Menge KI-Tokens verbrannt. Jeder einzelne war es wert. Die neue Version kann viel mehr als v1 und kommt langsam dem näher, was ich mir immer vorgestellt habe: fertige Software und nicht nur ein Nebenprojekt.

Kurz zur Erinnerung: Anonify ist ein quelloffenes Werkzeug, das mit KI-Unterstützung Dokumente schwärzt. Du lädst eine Datei hoch, es schlägt vor, was sensibel aussieht, du entscheidest, und der Export entfernt es wirklich. Es folgt einer einzigen Regel: Die KI schlägt vor, die Anwendung führt aus, und entfernt wird nur, was ein Mensch bestätigt hat.

![Anonify im Einsatz: Ein Dokument wird hochgeladen, Vorschläge werden angenommen oder abgelehnt, und eine geschwärzte Datei wird exportiert](/media/blog/anonify-workflow-anim.webp "1200x534 Hochladen, Vorschläge prüfen, exportieren.")

## Was fertig ist, v1.0 bis v1.2

- **Sechs neue Formate.** PowerPoint, CSV, TSV, reiner Text, RTF und E-Mail, zusätzlich zu PDF, Word, Excel und Bildern.
- **Ganze Postfächer.** Wirf eine .mbox-Datei hinein, und jede Nachricht wird zu einem eigenen Dokument im Stapel. Entscheide einmal, dass ein Name zu einer Kollegin gehört, und diese Entscheidung gilt für Hunderte E-Mails.
- **E-Mail-Anhänge.** Sie werden als eigene Dokumente geschwärzt und danach wieder in die Nachricht eingesetzt.
- **Anonymisieren statt nur schwarzer Balken.** Wähle für jede Kategorie eine Methode, ersetze wiederkehrende Werte immer gleich und mache alles wieder rückgängig.
- **Prüfen im Stapel.** Dazu Schwärzungsberichte zum Exportieren und Voreinstellungen für Namen und Kontakte, Zahlungsdaten, Zugangsdaten und mehr.
- **HTML-E-Mails werden vor der Analyse zu sauberem Text.** Die Erkennung liest, was ein Mensch tatsächlich sieht.
- **Stabiler unter der Haube.** Stapel laufen parallel, KI- und OCR-Anfragen werden gedrosselt und wiederholt, Fehlermeldungen sind ehrlich, und Versionen erscheinen automatisch mit echten Änderungslisten.

Jeder Export wird weiterhin noch einmal geöffnet und so gelesen, wie es ein Angreifer tun würde. Überlebt ein geschwärzter Wert, schlägt der Export fehl und wird nicht ausgeliefert.

## Woran ich als Nächstes arbeite

**Eigene KI einbinden.** Im Moment läuft die Erkennung nach Zusammenhang nur über einen einzigen Zugang. Bald kannst du den Schlüssel deines eigenen Anbieters eintragen oder ein lokales Modell nutzen, damit der Text deiner Dokumente deinen Rechner nie verlässt. Bei einem Werkzeug für Datenschutz gehört sich das so.

**Streaming und Verschlüsselung in Blöcken.** Heute liegt jede Datei in jedem Schritt vollständig im Arbeitsspeicher. Ich stelle den Ablauf auf Streaming und Verschlüsselung in geprüften Blöcken um, damit der Speicherbedarf begrenzt bleibt, egal wie groß die Datei ist.

*Beides ist inzwischen fertig. Wie, steht im nächsten Beitrag: [die Reise einer Datei durch Anonify](/de/blog/journey-of-a-file-through-anonify). Zuerst [auf LinkedIn](https://www.linkedin.com/feed/update/urn:li:activity:7503736992015417344/) erschienen, auf Englisch.*`,
  },
  "bringing-anonify-back": {
    title: "Ein Sonntagmorgen und eine Warnung",
    excerpt: "Eine E-Mail über eine auslaufende Node.js-Version und der perfekte Vorwand, ein altes Projekt wiederzubeleben.",
    body: `Ein Sonntagmorgen. Eine Warnung zum Deployment. Und offenbar der perfekte Vorwand, ein altes Projekt wiederzubeleben.

Eine E-Mail warnte mich, dass die Node.js-Version eines meiner alten Projekte bald nicht mehr unterstützt wird. Als ich nachsah, was da noch alles herumlag, stolperte ich wieder über Anonify, ein Werkzeug zum Schwärzen persönlicher Angaben, das ich früher einmal gebaut hatte.

Ich fing an, den Code durchzugehen. Und dann merkte ich, wie sehr sich die KI-Welt verändert hatte.

## Ein Kind seiner Zeit

Anonify entstand in der Ära von GPT-3 und 3.5, als Sprachmodelle teuer waren und klassische Sprachverarbeitung noch den Großteil der schweren Arbeit machte. Es funktionierte, war aber eindeutig ein Kind seiner Zeit.

Also beschloss ich, es nicht zum Museumsstück werden zu lassen.

## Darf ich vorstellen: Anonify 2.0

Ein von Grund auf neu gebauter Nachfolger mit:

- KI-gestütztem Schwärzen, das den Zusammenhang versteht
- Prüfung durch einen Menschen, bevor etwas entfernt wird
- Unterstützung für PDF, Word, Excel und Bilder
- Festen Regeln überall dort, wo keine KI nötig ist
- Einer Kontrolle aus Sicht eines Angreifers, damit geschwärzte Daten auch wirklich weg sind

Ich veröffentliche den Code, weil andere darauf aufbauen, ihn kaputtmachen, verbessern und beim Basteln mit Dokumenten so viel Spaß haben sollen wie ich mit dem Original.

Es gibt offene Aufgaben zu Vergleichstests, beschrifteten Datensätzen, neuen Dokumentformaten, der Erkennung in anderen Sprachen als Englisch, Barrierefreiheit und Tests. Einige sind mit „help wanted“ und „good first issue“ markiert. Beiträge sind also sehr willkommen.

## Wo ist die Live-Demo?

Die Infrastruktur läuft derzeit auf einer hochentwickelten Unternehmenstechnologie namens „Nabeels Bankkonto“. Dort wird gerade aggressiv an den Kosten gespart.

Bis dahin kannst du Anonify 2.0 [klonen und selbst betreiben](https://github.com/Anonify-v2-0/Anonify2.0).

Gebaut mit Claude Code, fragwürdigen Mengen Kaffee und dem sturen Glauben, dass alte Projekte manchmal ein zweites Leben verdienen.

*Zuerst [auf LinkedIn](https://www.linkedin.com/feed/update/urn:li:activity:7501823586366541824/) erschienen, auf Englisch.*`,
  },
};
