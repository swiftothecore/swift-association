/* The drawings beside the settings, one for each, keyed by the settings field (setIco in js/app.js).
   A page of near-identical rows is read by scanning, and a shape is found faster than a word.
   Redrawn whole on 2026-12-27 from scripts/ui/icons/settings-icons.html. Until then they were
   the web's stock icons, and half of them said something else: a magnifying glass for the pen's
   circle, the Copy button for the game type, a closed padlock for unlocking.

   THE RULES. An object off this desk, or the thing the setting really does, never the web's symbol
   for the idea. No two settings share a picture. Drawn in one pen on a 24 box to be read at 18px:
   lines that bow a little, no compass circles or ruled boxes, and no detail closer than about two
   units to the next. A drawing the game already has is used line for line. No stroke colour in
   here, because the row decides that. */
export const SET_ICONS = {
  // the Motion divider's gusts, struck out, the strike cut round as the desk's weather button cuts its flake
  reduceMotion: `<defs><mask id="setIcoStrikeCut" maskUnits="userSpaceOnUse" x="0" y="0" width="24" height="24"><rect width="24" height="24" fill="#fff" stroke="none"/><path d="M4.4 20.2 C9.6 15 14.6 9.6 19.8 4.2" stroke="#000" stroke-width="5"/></mask></defs><g mask="url(#setIcoStrikeCut)"><path d="M2.8 9 C5 8.9 7 8.9 9.2 9 C11.6 9 12.7 7.2 11.7 5.5 C10.7 4 8.6 4.3 8.2 6"/><path d="M2.8 13.4 C8 13.2 13 13.2 17.6 13.5 C20.2 13.6 21.6 15.3 20.8 17.2 C20 19 17.5 19 17 17.2"/></g><path d="M4.4 20.2 C9.6 15 14.6 9.6 19.8 4.2"/>`,
  // a metronome: how a songwriter sets a speed. A plain pen mark, never the black one Ruthless owns
  animSpeed: `<path d="M9.4 3.8 C11.2 3.5 12.8 3.5 14.4 3.8 L18.8 20.2 C14.2 20.6 9.6 20.6 5 20.3 Z"/><path d="M6.4 15.6 C10 15.3 13.8 15.3 17.6 15.6"/><path d="M11.8 15.2 L19.2 5.6"/>`,
  // an open notebook, one leaf standing halfway over
  pageTurn: `<path d="M12 19.8 C9.4 18 6.2 17.6 2.8 18.4 L2.9 8.6 C6.2 7.8 9.6 8.2 12 10 Z"/><path d="M12 19.8 C14.6 18 17.8 17.6 21.2 18.4 L21.1 8.6 C20.6 8.5 20 8.4 19.4 8.4"/><path d="M12 10 C12.4 6.6 14 4.2 17 2.8 C16.6 6.2 16.7 9.4 17 12.6 C14.4 13.8 12.8 16 12 19.6"/>`,
  // a written word with the pen's loop round it, the ends overshooting
  penCircle: `<path d="M18.8 4.2 C12 2.4 3.2 5.2 2.6 11.6 C2.1 16.8 8.2 19.4 13.2 19 C18.6 18.6 22.1 15 21.3 11.2 C20.4 7.6 15.2 6 8.4 7.8"/><path d="M7 13.6 C7.9 11.2 9 11.3 9.3 13.2 C9.6 14.8 10.6 14.6 11.4 12.8 C12.1 11.3 13 11.6 13.3 13.1 C13.6 14.5 15 14.4 16.8 12.8"/>`,
  // a lit sparkler. Not a pair of four-point twinkles, which the web now reads as made with AI
  sparkles: `<path d="M3.4 21 L12.2 11.6"/><path d="M14 6.4 L14.3 2.6"/><path d="M17 7.2 L19.8 4.2"/><path d="M18.2 10.2 L22 10.1"/><path d="M17 13 L19.4 15.6"/><path d="M13.8 14 L13.9 17"/><path d="M10.8 7 L8.2 4.4"/><path d="M9.8 10 L6.8 9.9"/><path d="M14 9 C15 9 15.4 9.6 15.3 10.3 C15.2 11 14.6 11.4 13.9 11.3 C13.2 11.2 12.8 10.7 12.9 10 C13 9.4 13.4 9 14 9 Z" fill="currentColor" stroke-width=".8"/>`,
  // a stopwatch, shaking
  timerTension: `<path d="M12.1 7.6 C15.3 7.6 17.8 10.2 17.8 13.6 C17.8 17 15.2 19.7 11.9 19.7 C8.7 19.7 6.2 17 6.2 13.6 C6.3 10.2 8.8 7.6 12.1 7.6 Z"/><path d="M10.2 3.9 L14 3.7"/><path d="M12.1 3.9 L12.1 7.4"/><path d="M12 13.8 L14.2 11"/><path d="M3.4 9.4 C2.4 11.8 2.3 14.6 3.2 17.2"/><path d="M20.7 9.2 C21.7 11.7 21.8 14.7 20.8 17.4"/>`,
  // sunglasses: the flashes go on, your eyes are covered
  reducedFlashing: `<path d="M2.6 8.6 C6 8 8.6 8.2 10.8 9.2 C11.2 12.8 9.8 16 6.8 16 C4 16 2.6 12.8 2.6 8.6 Z"/><path d="M21.4 8.5 C18 8 15.4 8.2 13.3 9.2 C12.9 12.8 14.4 16 17.3 15.9 C20 15.8 21.4 12.6 21.4 8.5 Z"/><path d="M10.8 9.6 C11.6 9 12.5 9 13.3 9.6"/><path d="M5 13 L7.4 10.4" stroke-width="1.4"/><path d="M15.8 13 L18.2 10.4" stroke-width="1.4"/>`,
  // one page hopping to the next by itself
  autoAdvance: `<path d="M3.4 11.8 C5.4 11.6 7.4 11.6 9.2 11.8 C9.4 14.8 9.4 17.6 9.2 20.4 C7.2 20.6 5.4 20.6 3.5 20.4 C3.2 17.6 3.2 14.6 3.4 11.8 Z"/><path d="M14.9 11.7 C16.8 11.5 18.8 11.5 20.6 11.7 C20.8 14.6 20.8 17.6 20.5 20.3 C18.6 20.5 16.8 20.5 15 20.3 C14.7 17.4 14.7 14.6 14.9 11.7 Z"/><path d="M6.2 8.4 C8.2 3.6 14.6 2.8 17.4 7.6"/><path d="M17.9 3.9 L17.6 8 L13.7 7.3"/>`,
  // the return arrow, printed on its key
  enterOnMiss: `<path d="M4.4 4.4 C9.4 4 14.6 4 19.6 4.3 C20.2 9.4 20.2 14.6 19.7 19.6 C14.6 20.1 9.4 20.1 4.3 19.7 C3.8 14.6 3.8 9.4 4.4 4.4 Z"/><path d="M16 8.4 L16 12.8 L8 13"/><path d="M10.8 10 L7.8 13 L11 15.8"/>`,
  // two song cards
  showExamples: `<path d="M4 9.2 C8.6 8.8 13.2 8.8 17.6 9.1 C17.9 12.8 17.9 16.6 17.6 20.2 C13 20.6 8.4 20.6 3.9 20.3 C3.6 16.6 3.6 12.8 4 9.2 Z"/><path d="M7 5.6 C11.8 5 16.6 4.8 21 5.2 C21.4 8.6 21.4 12.4 21 16"/><path d="M11.8 16.4 L11.9 11.6 C12.6 12.6 13.8 12.6 14.2 13.8" stroke-width="1.5"/><path d="M11.8 16.4 C11.8 17.4 11 18 10.1 18 C9.2 18 8.7 17.4 8.8 16.7 C8.9 15.9 9.7 15.5 10.5 15.5 C11.2 15.5 11.8 15.8 11.8 16.4 Z" fill="currentColor" stroke-width=".8"/>`,
  // the ending itself, in pen
  stemMatching: `<path d="M1.6 13.6 L4.2 13.4"/><path d="M7.4 10 C7.3 12 7.3 14.2 7.6 16.2"/><path d="M7.6 6.6 L7.7 6.9" stroke-width="2.2"/><path d="M10.6 16.2 C10.6 14 10.6 12 10.7 10 C11.6 13.4 12.2 10 13.6 10.2 C15 10.4 14.4 13.8 15 16.2"/><path d="M22 10.4 C20.4 9.2 17.9 10.2 17.8 12.9 C17.7 15.6 20.6 16 21.8 13.4 C21.9 12.4 22 11.4 22 10.4 C22.2 13.6 22.4 16.6 21.6 19 C20.8 21 18.4 21 17.4 19.4"/>`,
  // a light bulb with a filament
  enableHints: `<path d="M9.2 16.6 C9 14.6 6 13 6 9.4 C6 5.8 8.6 3.2 12.1 3.2 C15.6 3.2 18.1 5.9 18 9.3 C17.9 12.9 15 14.6 14.9 16.6 Z"/><path d="M9.6 19 C11.2 18.8 12.8 18.8 14.5 19"/><path d="M10.8 21.4 C11.6 21.3 12.4 21.3 13.2 21.4"/><path d="M10 10 L11.2 11.4 L12.2 9.8 L13.2 11.4 L14.3 9.9" stroke-width="1.3"/>`,
  // a speech bubble holding what the game prints
  censorExplicit: `<path d="M4 4.8 C9.4 4.3 14.8 4.3 20.2 4.7 C20.7 8.4 20.7 12.2 20.2 15.8 C16.8 16.2 13.4 16.2 10.4 16.1 L6.4 20 L6.8 16 C5.8 16 4.8 15.9 4 15.8 C3.5 12.2 3.5 8.4 4 4.8 Z"/><path d="M8.6 7.9 L8.6 12.7 M6.5 9.1 L10.7 11.5 M10.7 9.1 L6.5 11.5" stroke-width="1.3"/><path d="M15.6 7.9 L15.6 12.7 M13.5 9.1 L17.7 11.5 M17.7 9.1 L13.5 11.5" stroke-width="1.3"/>`,
  // a phone with its keyboard up
  openKeyboard: `<path d="M7 2.6 C10.4 2.3 13.8 2.3 17 2.6 C18.2 2.7 18.6 3.3 18.6 4.4 C18.8 9.6 18.8 14.6 18.6 19.6 C18.5 20.8 18 21.3 16.9 21.4 C13.6 21.7 10.4 21.7 7.1 21.4 C6 21.3 5.5 20.8 5.4 19.7 C5.2 14.6 5.2 9.6 5.4 4.4 C5.5 3.3 5.9 2.7 7 2.6 Z"/><path d="M5.6 12.2 C9.8 11.9 14.2 11.9 18.5 12.2"/><path d="M8.6 15 L8.7 15 M12 14.9 L12.1 14.9 M15.4 15 L15.5 15 M9.8 18.2 C11.4 18.1 12.8 18.1 14.4 18.2" stroke-width="1.8"/>`,
  // a door ajar, and the question
  confirmLeave: `<path d="M5.4 20.6 L5.2 3.8 L12.4 5.6 L12.6 20.6"/><path d="M5.2 3.8 L14.2 3.7"/><path d="M2.6 20.8 C7.6 20.5 13.4 20.5 18.4 20.8"/><path d="M10 12.8 L10 13.6" stroke-width="2"/><path d="M16.4 8.8 C16.6 6.8 20.6 6.6 20.7 9 C20.8 10.8 18.6 10.8 18.5 13.2"/><path d="M18.5 16.6 L18.5 16.7" stroke-width="2.1"/>`,
  // an hourglass, with sand in it
  countdownSecs: `<path d="M5.4 3.2 C9.8 2.9 14.4 2.9 18.6 3.2"/><path d="M5.6 20.8 C10 21.1 14.2 21.1 18.5 20.8"/><path d="M7.2 3.4 C7.2 7.6 8.4 9.6 11.2 12 C8.3 14.4 7.1 16.6 7.2 20.6"/><path d="M16.9 3.4 C16.9 7.4 15.6 9.6 12.9 12 C15.7 14.5 16.9 16.6 16.8 20.6"/><path d="M9 20.2 C9.6 18 10.8 16.8 12 16.7 C13.3 16.8 14.4 18 15 20.2 Z" fill="currentColor" stroke-width=".8"/><path d="M12 12.6 L12 14.6" stroke-width="1.2"/>`,
  // the notebook with its ribbon in: the place it opens at
  opens: `<path d="M6.6 3.6 C10.6 3.3 14.8 3.3 18.8 3.5 C19.1 8.4 19.1 13.2 18.8 17.8 C14.6 18.1 10.4 18.1 6.6 18 C5 18 4.4 18.8 4.5 19.6 C4.6 20.5 5.4 21 6.6 21 L9.6 21"/><path d="M4.5 19.4 C4.3 14.8 4.3 10.4 4.5 6 C4.6 4.4 5.2 3.7 6.6 3.6"/><path d="M12 18 L12 22.4 L14 20.8 L16 22.3 L15.9 18"/>`,
  // a globe on a stand
  timezone: `<path d="M11.2 3.6 C14.7 3.6 17.4 6.2 17.4 9.6 C17.4 13 14.7 15.6 11.3 15.6 C7.9 15.6 5.2 13 5.2 9.7 C5.2 6.3 7.8 3.6 11.2 3.6 Z"/><path d="M17.4 2.8 C21 6.2 21.2 12 17.8 15.6 C14.6 19 9.2 19.3 5.6 16.4"/><path d="M12.4 18.6 L12.5 21"/><path d="M8.2 21.4 C11 21.1 14 21.1 16.8 21.4"/><path d="M7.6 6.4 C9.4 7 10.6 6.8 11 8.4 C11.4 10 9.4 10 9.6 11.8 C9.7 12.8 10.2 13.6 10 15" stroke-width="1.3"/>`,
  // the crescent off the desk's own switch, so change both together
  theme: `<path d="M19.4 14.8 C18.2 18 15.2 20.3 11.7 20.2 C7.2 20.1 3.8 16.4 3.9 11.9 C4 8.4 6.3 5.4 9.5 4.4 C8.8 5.7 8.4 7.2 8.5 8.8 C8.7 12.9 12.1 16.1 16.2 15.9 C17.4 15.8 18.5 15.4 19.4 14.8 Z"/>`,
  // a big A and a small one
  textSize: `<path d="M2.4 19.4 C4.4 14 6.2 9 7.8 4.4 C9.8 9.2 11.6 14.2 13.2 19.2"/><path d="M4.4 14.2 C6.8 13.9 9 13.8 11.4 13.9"/><path d="M20.6 13.4 C19 11.8 16 13 16 16.2 C16 19.4 19.2 19.8 20.6 17 C20.7 15.8 20.7 14.6 20.7 13.2 C20.6 15.4 20.6 17.6 21.6 19.2"/>`,
  // the mug off the desk
  deskDensity: `<path d="M4.4 9.4 C8.6 9.1 12.6 9.1 16.6 9.4 C16.8 13 16.6 16.8 16 20.4 C12.4 20.8 8.6 20.8 5 20.4 C4.4 16.8 4.2 13 4.4 9.4 Z"/><path d="M16.6 11.4 C19.8 10.8 21.4 12.2 21.1 14.4 C20.8 16.6 18.8 17.6 16.4 17.2"/><path d="M8.6 6.2 C7.4 5 9.6 4 8.4 2.6"/><path d="M12.8 6.4 C11.6 5 13.8 4 12.6 2.4"/>`,
  // the Daily's calendar, its first day inked in
  weekStart: `<path d="M4 6 C9.4 5.6 14.8 5.6 20 5.9 C20.4 10.6 20.4 15.4 20 20 C14.6 20.4 9.4 20.4 3.9 20.1 C3.5 15.4 3.5 10.6 4 6 Z"/><path d="M3.9 10 C9.2 9.7 14.8 9.7 20.1 10"/><path d="M8.2 3.4 L8.3 7.2"/><path d="M15.8 3.4 L15.7 7.2"/><path d="M6.6 13 C7.8 12.8 8.8 12.8 9.8 13 C10 14.2 10 15.2 9.8 16.4 C8.8 16.5 7.7 16.5 6.6 16.4 C6.4 15.2 6.4 14.2 6.6 13 Z" fill="currentColor" stroke-width=".8"/><path d="M13 14.7 L13.1 14.7 M16.8 14.7 L16.9 14.7" stroke-width="1.9"/>`,
  // a clock face, the only plain clock in the menu
  clock: `<path d="M12.2 3.5 C17 3.5 20.5 7.2 20.5 12 C20.5 16.8 16.8 20.5 12 20.5 C7.2 20.5 3.5 16.7 3.5 12 C3.6 7.2 7.3 3.5 12.2 3.5 Z"/><path d="M12.1 7 C12 8.8 12 10.6 12 12.2 L15.8 14.2"/>`,
  // a full bottle of ink
  highContrast: `<path d="M7.6 3.6 C10.6 3.3 13.6 3.3 16.5 3.6 L16.6 7.2 C13.6 7.5 10.6 7.5 7.5 7.2 Z"/><path d="M8.8 7.4 L8.7 9.4 C5.6 9.6 3.6 10.8 3.5 13.4 C3.4 15.6 3.4 17.8 3.7 19.6 C3.8 20.4 4.4 20.8 5.2 20.8 C9.8 21.1 14.4 21.1 18.9 20.8 C19.8 20.7 20.3 20.3 20.4 19.4 C20.6 17.4 20.7 15.4 20.5 13.2 C20.3 10.8 18.4 9.6 15.4 9.4 L15.3 7.4"/><path d="M4.4 14.8 C9 14 14.8 15.6 19.7 14.7 C19.8 16.4 19.8 18 19.5 19.9 C14.6 20.2 9.4 20.2 4.6 19.9 C4.3 18.2 4.3 16.6 4.4 14.8 Z" fill="currentColor" stroke-width=".8"/>`,
  // four patches you can tell apart with no colour at all
  colorBlindAlbums: `<path d="M4 4.2 C9.4 3.8 14.8 3.8 20 4.1 C20.4 9.4 20.4 14.8 20 20 C14.6 20.4 9.4 20.4 3.9 20.1 C3.5 14.8 3.5 9.4 4 4.2 Z"/><path d="M12 4 C12.2 9.4 12.2 14.8 12 20.2"/><path d="M3.8 12 C9.2 11.8 14.8 11.8 20.2 12"/><path d="M4.3 4.5 C7 4.2 9.4 4.2 11.8 4.3 L11.9 11.7 C9.2 11.7 6.6 11.7 4 11.8 Z" fill="currentColor" stroke-width=".8"/><path d="M14.6 7.9 L17.4 7.9" stroke-width="1.9"/><path d="M6.2 19.6 L11.6 14.2 M4.4 17 L8.8 12.4" stroke-width="1.4"/>`,
  // the falling leaf off the desk's weather button, so change both together
  seasonalEffects: `<g transform="translate(14.6 13.8) rotate(35) scale(.84)"><path d="M0 -8.2 C3.4 -5.6 5.3 -1.6 4.6 1.8 C3.9 4.9 2 7 0 8.4 C-2.2 6.8 -4.1 4.6 -4.6 1.4 C-5 -2 -3.2 -5.7 0 -8.2 Z" stroke-width="1.9"/><path d="M0.1 -5.6 C0.3 -1 0 3.6 -0.3 10.6" stroke-width="1.9"/></g><path d="M3.3 9.6 C4.6 10.3 5.4 11.5 5.8 12.9"/><path d="M5.4 4.4 C6.8 5 7.9 6 8.6 7.3"/>`,
  // a snowman: snow that has stayed
  settledSnow: `<path d="M12 11 C15.4 11 17.8 13.2 17.8 16 C17.8 19 15.4 21 12 21 C8.6 21 6.2 19 6.2 16.1 C6.2 13.2 8.6 11 12 11 Z"/><path d="M9.6 10.8 C8.2 9.6 8.2 7.4 9.2 6.2 M14.6 6.2 C15.8 7.6 15.6 9.8 14.4 10.8"/><path d="M7 6.2 C10.4 5.9 13.6 5.9 17 6.2"/><path d="M9.2 6 L9.4 2.6 C11.2 2.4 12.8 2.4 14.6 2.6 L14.8 6"/><path d="M12 14.4 L12 14.5 M12 17.6 L12 17.7" stroke-width="1.9"/>`,
  // the start button, with a drift on it
  decemberSnow: `<path d="M4 10.8 C9.4 10.4 14.8 10.4 20 10.7 C21.2 10.8 21.7 11.4 21.7 12.5 C21.8 14.4 21.8 16.4 21.6 18.2 C21.5 19.4 21 19.9 19.9 20 C14.6 20.3 9.4 20.3 4.1 20 C2.9 19.9 2.4 19.4 2.4 18.2 C2.2 16.4 2.2 14.4 2.4 12.5 C2.5 11.4 2.9 10.9 4 10.8 Z"/><path d="M7.8 15.5 C10.4 15.3 13 15.3 15.6 15.4"/><path d="M13.2 13.1 L15.8 15.4 L13.3 17.8"/><path d="M5.4 10.6 C5.2 8.2 7.2 6.8 9.2 7.6 C10.2 4.6 14.2 4.4 15.2 7.2 C17.4 6.4 19.2 8 18.8 10.5"/>`,
  // an envelope with wax on its flap
  hideDailyScore: `<path d="M3 6 C9 5.6 15 5.6 21 5.9 C21.4 10.2 21.4 14.4 21 18.6 C15 19 9 19 2.9 18.7 C2.5 14.4 2.5 10.2 3 6 Z"/><path d="M3.2 6.4 C5.6 8.6 7.6 10.2 9.4 11.4"/><path d="M20.8 6.3 C18.4 8.6 16.4 10.2 14.6 11.4"/><path d="M12.1 9.6 C13.8 9.4 15.2 10.6 15.1 12.3 C15.1 14 13.8 15.2 12 15.2 C10.2 15.2 8.9 14 9 12.4 C9 10.7 10.4 9.6 12.1 9.6 Z" fill="currentColor" stroke-width=".8"/>`,
  // the desk's speaker, so change both together
  sound: `<path d="M10.9 5.2 C9.4 6.4 7.9 7.8 6.5 9.1 L3.4 9.2 C3.2 11.1 3.2 13 3.4 14.9 L6.5 15 C7.9 16.3 9.4 17.6 10.9 18.9 C11.2 14.4 11.2 9.7 10.9 5.2 Z"/><path d="M14.4 9.4 C15.6 10.9 15.6 13.2 14.5 14.7"/><path d="M17.2 6.9 C19.9 9.9 19.9 14.4 17.3 17.4"/>`,
  // a counter bell being rung
  soundFeedback: `<path d="M4.2 17 C4 11.8 7.4 8.6 12.1 8.6 C16.8 8.6 20 11.8 19.8 17 C14.6 17.3 9.4 17.3 4.2 17 Z"/><path d="M2.8 20.6 C9 20.3 15 20.3 21.2 20.6"/><path d="M12.1 8.4 L12.1 6.2 M10.6 6 L13.7 5.9"/><path d="M5.4 7.4 L3.6 5.6"/><path d="M18.8 7.3 L20.7 5.4"/>`,
  // a pencil writing a line
  soundPaper: `<path d="M6.6 16.6 L8 12.2 L16.8 3.6 C17.5 3 18.3 3.1 19 3.8 L19.6 4.4 C20.2 5.1 20.2 5.9 19.5 6.6 L10.8 15.2 Z"/><path d="M14.8 5.6 L17.6 8.4"/><path d="M3 20.8 C4.8 18.6 6.2 19 7 20.2 C7.8 21.4 9.4 21.2 10.6 19.8 C11.6 18.8 12.6 19 13.4 20 C14.4 21.2 16.8 21 20.6 20.2"/>`,
  // a 3, out loud
  soundTimer: `<path d="M4 6.2 C5.6 3.6 10.6 3.8 10.6 7.4 C10.6 10 8.6 11.2 6.6 11.4 C9.4 11.4 11.6 12.8 11.4 15.6 C11.1 19.6 5.4 20.4 3.4 17.2"/><path d="M15 9 C16.4 10.7 16.4 13.3 15.1 15"/><path d="M18.2 6.2 C21 9.6 21 14.6 18.3 18"/>`,
  // a triangle, the instrument, and its beater
  soundUnlocks: `<path d="M7 20 L4.4 20 C3 20 2.6 19 3.2 17.9 L9 7.8 C9.7 6.6 10.9 6.6 11.6 7.8 L17.2 17.8 C17.9 19 17.4 20 16 20 L10.4 20.1"/><path d="M10.3 6.8 C9.2 5.4 9.8 3.2 11.4 3"/><path d="M21.8 5 L17.8 11.2"/>`,
  // a heart, fuller on one side. It fills with the chosen era's colour
  favouriteAlbum: `<path d="M12.2 20.4 C7.4 17 3.6 13.6 3.7 9.4 C3.8 5.2 9.2 3.8 12 8 C14.4 3.6 20 4.6 20.3 8.8 C20.5 13.2 16.8 16.8 12.2 20.4 Z"/>`,
};
