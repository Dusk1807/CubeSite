// ============================================================
//  KONFIGURATION – hier lässt sich alles anpassen,
//  ohne den restlichen Code anfassen zu müssen.
// ============================================================

// Die vier Tonnen. "farbe" = Korpus, "deckel" = Deckelfarbe.
export const TONNEN = {
  papier: { name: 'Papier', farbe: '#1f6fd6', deckel: '#1556a8' },
  gelb:   { name: 'Gelbe Tonne', farbe: '#fbd534', deckel: '#f0a81c' },
  rest:   { name: 'Restmüll', farbe: '#5f6f78', deckel: '#37444b' },
  bio:    { name: 'Biomüll', farbe: '#8a6248', deckel: '#5f8f3a' },
};

// Alle Müll-Motive. "tonne" sagt, wo das Teil hingehört.
// Die Zeichnungen dazu stehen in src/icons.js (gleiche ID).
export const MUELL = {
  // Papier
  zeitung:     { name: 'Zeitung', tonne: 'papier', erklaerung: 'Zeitungen sind aus Papier – daraus kann neues Papier werden.' },
  karton:      { name: 'Karton', tonne: 'papier', erklaerung: 'Kartons bestehen aus Pappe. Zusammenfalten, dann passt mehr hinein.' },
  eierkarton:  { name: 'Eierkarton', tonne: 'papier', erklaerung: 'Eierkartons sind aus Pappe und gehören deshalb ins Altpapier.' },
  papiertuete: { name: 'Papiertüte', tonne: 'papier', erklaerung: 'Papiertüten sind aus Papier und können wiederverwertet werden.' },
  brief:       { name: 'Briefumschlag', tonne: 'papier', erklaerung: 'Briefumschläge sind aus Papier – auch die mit Sichtfenster.' },
  heft:        { name: 'Altes Heft', tonne: 'papier', erklaerung: 'Alte Hefte sind aus Papier und gehören ins Altpapier.' },
  // Gelbe Tonne / Leichtverpackung
  joghurt:     { name: 'Joghurtbecher', tonne: 'gelb', erklaerung: 'Der Joghurtbecher ist eine Verpackung aus Plastik – ab in die Gelbe Tonne!' },
  dose:        { name: 'Konservendose', tonne: 'gelb', erklaerung: 'Dosen sind Verpackungen aus Metall. Sie gehören in die Gelbe Tonne.' },
  milch:       { name: 'Milchkarton', tonne: 'gelb', erklaerung: 'Milchkartons sehen aus wie Papier, haben innen aber Plastik und Alu. Deshalb: Gelbe Tonne!' },
  chips:       { name: 'Chipstüte', tonne: 'gelb', erklaerung: 'Chipstüten sind Verpackungen aus Plastik und Alu – Gelbe Tonne.' },
  shampoo:     { name: 'Shampooflasche', tonne: 'gelb', erklaerung: 'Leere Shampooflaschen sind Plastikverpackungen und gehören in die Gelbe Tonne.' },
  // Restmüll
  windel:      { name: 'Windel', tonne: 'rest', erklaerung: 'Windeln kann man nicht recyceln. Sie gehören in den Restmüll.' },
  tasse:       { name: 'Kaputte Tasse', tonne: 'rest', erklaerung: 'Kaputtes Geschirr ist kein Glas und keine Verpackung – es kommt in den Restmüll.' },
  staubsauger: { name: 'Staubsaugerbeutel', tonne: 'rest', erklaerung: 'Staubsaugerbeutel voller Staub und Schmutz gehören in den Restmüll.' },
  taschentuch: { name: 'Benutztes Taschentuch', tonne: 'rest', erklaerung: 'Benutzte Taschentücher sind schmutzig und können nicht recycelt werden – Restmüll.' },
  kaugummi:    { name: 'Kaugummi', tonne: 'rest', erklaerung: 'Kaugummi lässt sich nicht verwerten. Er gehört in den Restmüll – nie auf die Straße!' },
  zahnbuerste: { name: 'Alte Zahnbürste', tonne: 'rest', erklaerung: 'Eine Zahnbürste ist keine Verpackung. Deshalb kommt sie in den Restmüll.' },
  // Biomüll
  apfel:       { name: 'Apfelrest', tonne: 'bio', erklaerung: 'Apfelreste verrotten und werden zu Kompost – ab in den Biomüll.' },
  banane:      { name: 'Bananenschale', tonne: 'bio', erklaerung: 'Bananenschalen sind Essensreste. Im Biomüll wird daraus neue Erde.' },
  eierschale:  { name: 'Eierschalen', tonne: 'bio', erklaerung: 'Eierschalen sind Küchenabfälle und gehören in den Biomüll.' },
  salat:       { name: 'Salatblatt', tonne: 'bio', erklaerung: 'Salatblätter sind Essensreste und kommen in den Biomüll.' },
  teebeutel:   { name: 'Teebeutel', tonne: 'bio', erklaerung: 'Benutzte Teebeutel dürfen in den Biomüll.' },
};

// Die 9 Würfel, Reihe für Reihe (oben links -> unten rechts).
// "tonne": Motiv auf der Standard-Seite (zeigt beim Start nach oben).
// "muell": 5 Motive für die übrigen Seiten in der Reihenfolge
//          [rechts, links, unten, vorne, hinten].
//          Genau EINES davon muss zur Tonne des Würfels gehören.
export const WUERFEL = [
  { tonne: 'papier', muell: ['apfel', 'zeitung', 'joghurt', 'windel', 'dose'] },
  { tonne: 'gelb',   muell: ['brief', 'banane', 'kaugummi', 'joghurt', 'salat'] },
  { tonne: 'rest',   muell: ['windel', 'milch', 'apfel', 'papiertuete', 'chips'] },
  { tonne: 'bio',    muell: ['zahnbuerste', 'shampoo', 'zeitung', 'karton', 'banane'] },
  { tonne: 'papier', muell: ['banane', 'chips', 'karton', 'tasse', 'milch'] },
  { tonne: 'gelb',   muell: ['heft', 'dose', 'windel', 'staubsauger', 'teebeutel'] },
  { tonne: 'rest',   muell: ['karton', 'dose', 'eierschale', 'teebeutel', 'tasse'] },
  { tonne: 'papier', muell: ['eierschale', 'shampoo', 'taschentuch', 'salat', 'eierkarton'] },
  { tonne: 'bio',    muell: ['staubsauger', 'apfel', 'papiertuete', 'chips', 'heft'] },
];

// Echte Maße des Modells in Millimetern (in der Planungsansicht änderbar).
export const MASSE = {
  wuerfel: 80,       // Kantenlänge eines Würfels
  spiel: 1,          // Luft zwischen Würfel und Fach (je Seite)
  steg: 8,           // Breite der Trennstege zwischen den Fächern
  rahmen: 10,        // Breite des Außenrahmens
  rahmenHoehe: 20,   // Höhe von Rahmen und Stegen über der Bodenplatte
  rand: 40,          // Rand der Bodenplatte außerhalb des Rahmens (dort sitzen die LEDs)
  platte: 12,        // Stärke der Bodenplatte
};

// Allgemeine Einstellungen (Startwerte; einiges ist auch im ⚙-Menü umschaltbar).
export const EINSTELLUNGEN = {
  // 'alle'   = alle LEDs leuchten erst, wenn ALLE 9 Würfel richtig liegen
  // 'reihen' = jede LED steht für eine Reihe (links) bzw. Spalte (vorne)
  ledModus: 'alle',
  ledProSeite: 3,        // Anzahl LEDs pro Seite (1–8)
  ledFarbe: '#ffcf40',
  // 'an' | 'pulsieren' | 'blinken' | 'lauflicht' | 'regenbogen'
  ledAnimation: 'an',
  wuerfelStil: 'holz',   // 'holz' oder 'einfach'
  durchsichtig: true,    // Planung: Würfel durchsichtig darstellen (Demo immer Holz)
  schrift: 'arial',      // Schrift der ganzen Website, siehe SCHRIFTEN
  projektion: 'persp',   // Planung: 'persp' (perspektivisch) oder 'ortho' (technische Zeichnung)
  masslinien: true,      // Planung: Maßlinien anzeigen
  erklaerung: true,      // Demo: Erklärung beim Zurücklegen
  sprache: 'de',         // Demo: de | en | tr | ar | uk
  beschriftung: true,   // Namen unter den Motiven anzeigen
  zaehler: false,       // "x von 9 richtig" anzeigen
  toene: true,          // Klänge bei Aktionen / Erfolg
};

// Wählbare Schriften (Einstellung „Schrift“). Es sind Systemschriften, es wird nichts nachgeladen.
export const SCHRIFTEN = {
  arial:     { name: 'Arial', css: 'Arial, Helvetica, sans-serif' },
  helvetica: { name: 'Helvetica (wie aha)', css: '"Helvetica Neue", Helvetica, Arial, sans-serif' },
  verdana:   { name: 'Verdana (gut lesbar)', css: 'Verdana, Geneva, Arial, sans-serif' },
  kinder:    { name: 'Kinderschrift (Comic)', css: '"Comic Sans MS", "Chalkboard SE", "Comic Neue", Arial, sans-serif' },
  system:    { name: 'Systemschrift', css: 'system-ui, -apple-system, "Segoe UI", Roboto, Arial, sans-serif' },
};
