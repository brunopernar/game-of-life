// [probability, Croatian text after "kao šansa da", English text after "the odds that"]. Estimates, from:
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
  [1 - 1 / 13.7e6, "preživiš let putničkim avionom", "you survive a flight on an airliner"],
  [1 - 0.46e-5, "preživiš skok padobranom", "you survive a skydive"],
  [1 - 261 / 3.87e6, "preživiš godinu dana na hrvatskim cestama", "you survive a year on Croatian roads"],
  [0.99, "preživiš uspon na Everest", "you survive climbing Everest"],
  [0.975, "preživiš španjolsku gripu 1918. godine", "you survive the 1918 Spanish flu"],
  [0.95, "preživiš nesreću putničkog aviona", "you survive an airliner accident"],
  [wall(60), "preživiš ako se autom zabiješ u zid pri 60 na sat", "you survive driving into a wall at 60 km/h"],
  [0.91, "preživiš lavinu ako te otkopaju u prvih 10 minuta", "you survive an avalanche if dug out within 10 minutes"],
  [0.9, "preživiš udar groma", "you survive being struck by lightning"],
  [0.9, "preživiš ako te kao pješaka udari auto pri 37 na sat", "you survive being hit by a car at 37 km/h on foot"],
  [wall(80), "preživiš ako se autom zabiješ u zid pri 80 na sat", "you survive driving into a wall at 80 km/h"],
  [0.75, "preživiš ako te kao pješaka udari auto pri 51 na sat", "you survive being hit by a car at 51 km/h on foot"],
  [0.7, "preživiš velike boginje", "you survive smallpox"],
  [0.62, "preživiš Titanic s kartom prvog razreda", "you survive the Titanic with a first-class ticket"],
  [wall(90), "preživiš ako se autom zabiješ u zid pri 90 na sat", "you survive driving into a wall at 90 km/h"],
  [0.53, "preživiš kad te zatrpa lavina", "you survive being buried by an avalanche"],
  [0.5, "preživiš ako te kao pješaka udari auto pri 68 na sat", "you survive being hit by a car at 68 km/h on foot"],
  [wall(100), "preživiš ako se autom zabiješ u zid pri 100 na sat", "you survive driving into a wall at 100 km/h"],
  [0.39, "preživiš ebolu", "you survive Ebola"],
  [0.33, "muškarac iz prvog razreda preživi Titanic", "a man in first class survives the Titanic"],
  [0.31, "preživiš lavinu ako te otkopaju nakon 10 do 30 minuta", "you survive an avalanche if dug out after 10 to 30 minutes"],
  [0.25, "preživiš Titanic s kartom trećeg razreda", "you survive the Titanic with a third-class ticket"],
  [0.25, "preživiš ako te kao pješaka udari auto pri 80 na sat", "you survive being hit by a car at 80 km/h on foot"],
  [0.16, "muškarac iz trećeg razreda preživi Titanic", "a man in third class survives the Titanic"],
  [wall(110), "preživiš ako se autom zabiješ u zid pri 110 na sat", "you survive driving into a wall at 110 km/h"],
  [0.1, "preživiš ako te kao pješaka udari auto pri 93 na sat", "you survive being hit by a car at 93 km/h on foot"],
  [0.08, "preživiš srčani zastoj izvan bolnice", "you survive a cardiac arrest outside hospital"],
  [0.08, "muškarac iz drugog razreda preživi Titanic", "a man in second class survives the Titanic"],
  [0.025, "umreš od španjolske gripe 1918. godine", "you die of the 1918 Spanish flu"],
  [0.015, "slučajni prolaznik ima prirodno crvenu kosu", "a random passer-by has natural red hair"],
  [0.01, "pogineš na Everestu", "you die on Everest"],
  [0.003, "se u jednom porodu rode jednojajčani blizanci", "a birth brings identical twins"],
  [1 / 365, "slučajni prolaznik ima rođendan isti dan kao ti", "a random passer-by shares your birthday"],
  [1 / 1461, "je slučajni prolaznik rođen 29. veljače", "a random passer-by was born on 29 February"],
  [1 / 3000, "profesionalni golfer pogodi rupu jednim udarcem", "a professional golfer makes a hole-in-one"],
  [1 / 12500, "golfer amater pogodi rupu jednim udarcem", "an amateur golfer makes a hole-in-one"],
  [261 / 3.87e6, "ove godine pogineš na hrvatskim cestama", "you die on Croatian roads this year"],
  [1e-5, "zdrava osoba umre od opće anestezije", "a healthy person dies from general anaesthesia"],
  [0.46e-5, "pogineš u jednom skoku padobranom", "you die on a single skydive"],
  [1 / 1509000, "te ove godine udari grom", "lightning strikes you this year"],
  [1 / 8145060, "jednim listićem pogodiš svih 6 brojeva u lotu 6 od 45", "one ticket hits all 6 numbers in a 6-of-45 lottery"],
  [1 / 13.7e6, "pogineš u jednom letu putničkim avionom", "you die on a single airliner flight"],
  [1 / 67e6, "golfer amater dvaput u istoj rundi pogodi rupu jednim udarcem", "an amateur golfer makes two holes-in-one in one round"],
  [1 / 139838160, "jednim listićem osvojiš glavni zgoditak na Eurojackpotu", "one ticket wins the Eurojackpot"],
  [1 / 745e6, "nasumično izvučeni Europljanin budeš baš ti", "a randomly drawn European turns out to be you"],
  [1 / 8.2e9, "nasumično izvučena osoba na svijetu budeš baš ti", "a randomly drawn person on Earth turns out to be you"],
  [1 / 365 ** 4, "četvero slučajnih prolaznika ima rođendan isti dan kao ti", "four random passers-by all share your birthday"],
  [4 / 635013559600, "u bridžu dobiješ svih 13 karata iste boje", "you are dealt 13 cards of one suit in bridge"],
  [1 / 1509000 ** 2, "te grom udari i ove i sljedeće godine", "lightning strikes you both this year and next"],
];

// Log-odds, so 0.99 and 0.999 are as far apart as 0.01 and 0.001.
const scale = (p) => Math.log(p / Math.max(1 - p, 1e-9));

/** Example texts in the given language, closest to the chosen odds first. */
export function closest(odds, lang) {
  const distance = ([p]) => Math.abs(scale(p) - scale(odds));
  return [...EXAMPLES].sort((a, b) => distance(a) - distance(b)).map(([, hr, en]) => (lang === "hr" ? hr : en));
}
