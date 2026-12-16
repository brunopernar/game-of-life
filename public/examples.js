// [probability, text that follows "kao šansa da"]. Estimates, from:
// - car into a wall: Joksch model, risk of death = (speed in mph / 71)^4
// - pedestrian: AAA Foundation 2011 (death risk 10/25/50/75/90 % at 23/32/42/50/58 mph)
// - avalanche: JAMA Network Open 2024, Switzerland 1981-2020
// - cardiac arrest outside hospital: EuReCa TWO, Europe 2017
// - plane accident: NTSB, US airlines 1983-2000; one flight: MIT, 2018-2022
// - lightning: US National Weather Service; skydiving: USPA 2025; Everest: PLOS ONE 2020
// - Croatian roads: 261 deaths in 2025 (MUP, DZS), about 3.87 million people
// - Ebola: meta-analysis of outbreaks 1976-2022; 1918 flu: CDC; anaesthesia: RCoA
// - golf: National Hole-in-One Registry; lottery, cards, birthdays and population: calculated
const wall = (kmh) => 1 - (kmh / 1.609344 / 71) ** 4;

export const EXAMPLES = [
  [1 - 1 / 13.7e6, "preživiš let putničkim avionom"],
  [1 - 0.46e-5, "preživiš skok padobranom"],
  [1 - 261 / 3.87e6, "preživiš godinu dana na hrvatskim cestama"],
  [0.99, "preživiš uspon na Everest"],
  [0.975, "preživiš španjolsku gripu 1918. godine"],
  [0.95, "preživiš nesreću putničkog aviona"],
  [wall(60), "preživiš ako se autom zabiješ u zid pri 60 na sat"],
  [0.91, "preživiš lavinu ako te otkopaju u prvih 10 minuta"],
  [0.9, "preživiš udar groma"],
  [0.9, "preživiš ako te kao pješaka udari auto pri 37 na sat"],
  [wall(80), "preživiš ako se autom zabiješ u zid pri 80 na sat"],
  [0.75, "preživiš ako te kao pješaka udari auto pri 51 na sat"],
  [0.7, "preživiš velike boginje"],
  [0.62, "preživiš Titanic s kartom prvog razreda"],
  [wall(90), "preživiš ako se autom zabiješ u zid pri 90 na sat"],
  [0.53, "preživiš kad te zatrpa lavina"],
  [0.5, "preživiš ako te kao pješaka udari auto pri 68 na sat"],
  [wall(100), "preživiš ako se autom zabiješ u zid pri 100 na sat"],
  [0.39, "preživiš ebolu"],
  [0.33, "muškarac iz prvog razreda preživi Titanic"],
  [0.31, "preživiš lavinu ako te otkopaju nakon 10 do 30 minuta"],
  [0.25, "preživiš Titanic s kartom trećeg razreda"],
  [0.25, "preživiš ako te kao pješaka udari auto pri 80 na sat"],
  [0.16, "muškarac iz trećeg razreda preživi Titanic"],
  [wall(110), "preživiš ako se autom zabiješ u zid pri 110 na sat"],
  [0.1, "preživiš ako te kao pješaka udari auto pri 93 na sat"],
  [0.08, "preživiš srčani zastoj izvan bolnice"],
  [0.08, "muškarac iz drugog razreda preživi Titanic"],
  [0.025, "umreš od španjolske gripe 1918. godine"],
  [0.015, "slučajni prolaznik ima prirodno crvenu kosu"],
  [0.01, "pogineš na Everestu"],
  [0.003, "se u jednom porodu rode jednojajčani blizanci"],
  [1 / 365, "slučajni prolaznik ima rođendan isti dan kao ti"],
  [1 / 1461, "je slučajni prolaznik rođen 29. veljače"],
  [1 / 3000, "profesionalni golfer pogodi rupu jednim udarcem"],
  [1 / 12500, "golfer amater pogodi rupu jednim udarcem"],
  [261 / 3.87e6, "ove godine pogineš na hrvatskim cestama"],
  [1e-5, "zdrava osoba umre od opće anestezije"],
  [0.46e-5, "pogineš u jednom skoku padobranom"],
  [1 / 1509000, "te ove godine udari grom"],
  [1 / 8145060, "jednim listićem pogodiš svih 6 brojeva u lotu 6 od 45"],
  [1 / 13.7e6, "pogineš u jednom letu putničkim avionom"],
  [1 / 67e6, "golfer amater dvaput u istoj rundi pogodi rupu jednim udarcem"],
  [1 / 139838160, "jednim listićem osvojiš glavni zgoditak na Eurojackpotu"],
  [1 / 745e6, "nasumično izvučeni Europljanin budeš baš ti"],
  [1 / 8.2e9, "nasumično izvučena osoba na svijetu budeš baš ti"],
  [1 / 365 ** 4, "četvero slučajnih prolaznika ima rođendan isti dan kao ti"],
  [4 / 635013559600, "u bridžu dobiješ svih 13 karata iste boje"],
  [1 / 1509000 ** 2, "te grom udari i ove i sljedeće godine"],
];

// Log-odds, so 0.99 and 0.999 are as far apart as 0.01 and 0.001.
const scale = (p) => Math.log(p / Math.max(1 - p, 1e-9));

/** Example texts, closest to the chosen odds first. */
export function closest(odds) {
  const distance = ([p]) => Math.abs(scale(p) - scale(odds));
  return [...EXAMPLES].sort((a, b) => distance(a) - distance(b)).map(([, text]) => text);
}
