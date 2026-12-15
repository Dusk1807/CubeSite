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
  zeitung:     { name: 'Zeitung', tonne: 'papier' },
  karton:      { name: 'Karton', tonne: 'papier' },
  eierkarton:  { name: 'Eierkarton', tonne: 'papier' },
  papiertuete: { name: 'Papiertüte', tonne: 'papier' },
  brief:       { name: 'Briefumschlag', tonne: 'papier' },
  heft:        { name: 'Altes Heft', tonne: 'papier' },
  // Gelbe Tonne / Leichtverpackung
  joghurt:     { name: 'Joghurtbecher', tonne: 'gelb' },
  dose:        { name: 'Konservendose', tonne: 'gelb' },
  milch:       { name: 'Milchkarton', tonne: 'gelb' },
  chips:       { name: 'Chipstüte', tonne: 'gelb' },
  shampoo:     { name: 'Shampooflasche', tonne: 'gelb' },
  // Restmüll
  windel:      { name: 'Windel', tonne: 'rest' },
  tasse:       { name: 'Kaputte Tasse', tonne: 'rest' },
  staubsauger: { name: 'Staubsaugerbeutel', tonne: 'rest' },
  taschentuch: { name: 'Benutztes Taschentuch', tonne: 'rest' },
  kaugummi:    { name: 'Kaugummi', tonne: 'rest' },
  zahnbuerste: { name: 'Alte Zahnbürste', tonne: 'rest' },
  // Biomüll
  apfel:       { name: 'Apfelrest', tonne: 'bio' },
  banane:      { name: 'Bananenschale', tonne: 'bio' },
  eierschale:  { name: 'Eierschalen', tonne: 'bio' },
  salat:       { name: 'Salatblatt', tonne: 'bio' },
  teebeutel:   { name: 'Teebeutel', tonne: 'bio' },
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
  beschriftung: true,   // Namen unter den Motiven anzeigen
  zaehler: false,       // "x von 9 richtig" anzeigen
  toene: true,          // Klänge bei Aktionen / Erfolg
};
