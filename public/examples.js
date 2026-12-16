// [probability, text that follows "Otprilike kao šansa da"]. All are calculated, not looked up.
export const EXAMPLES = [
  [1 - 2 ** -30, "u 30 bacanja novčića barem jednom padne glava"],
  [1 - 2 ** -10, "u 10 bacanja novčića barem jednom padne glava"],
  [364 / 365, "dvoje slučajnih ljudi nema rođendan istog dana"],
  [35 / 36, "na dvije kockice ne padnu dvije šestice"],
  [48 / 52, "iz špila od 52 karte ne izvučeš asa"],
  [5 / 6, "na kockici ne padne šestica"],
  [3 / 4, "iz špila od 52 karte ne izvučeš herc"],
  [2 / 3, "na kockici padne barem trojka"],
  [0.5073, "među 23 ljudi dvoje slavi rođendan istog dana"],
  [1 / 2, "pogodiš na koju će stranu pasti novčić"],
  [1 / 3, "na kockici padne jedinica ili dvojka"],
  [1 / 4, "dvaput zaredom padne glava"],
  [1 / 6, "na kockici padne šestica"],
  [1 / 10, "pogodiš zadnju znamenku nečijeg broja telefona"],
  [4 / 52, "iz špila od 52 karte izvučeš asa"],
  [1 / 36, "na dvije kockice padnu dvije šestice"],
  [1 / 52, "pogodiš koju ćeš kartu izvući iz špila od 52"],
  [1 / 100, "pogodiš broj od 1 do 100"],
  [1 / 216, "na tri kockice padnu tri šestice"],
  [1 / 365, "slučajni prolaznik ima rođendan istog dana kao ti"],
  [1 / 1024, "deset puta zaredom padne glava"],
  [1 / 1296, "na četiri kockice padnu četiri šestice"],
  [624 / 2598960, "u pet podijeljenih karata dobiješ četiri iste"],
  [1 / 7776, "na pet kockica padne pet šestica"],
  [1 / 10000, "iz prve pogodiš nečiji nasumični PIN od 4 znamenke"],
  [1 / 46656, "na šest kockica padne šest šestica"],
  [40 / 2598960, "u pet podijeljenih karata dobiješ skalu u boji"],
  [1 / 279936, "sedam puta zaredom padne šestica"],
  [4 / 2598960, "u pet podijeljenih karata dobiješ kraljevsku skalu"],
  [1 / 1000000, "iz prve pogodiš nasumični kod od 6 znamenki"],
  [1 / 8145060, "jednim listićem pogodiš svih 6 brojeva u lotu 6 od 45"],
  [1 / 15380937, "jednim listićem pogodiš svih 7 brojeva u lotu 7 od 39"],
  [1 / 33554432, "dvadeset pet puta zaredom padne glava"],
  [1 / 100000000, "iz prve pogodiš nasumičnu lozinku od 8 znamenki"],
];

/** The two examples closest to the chosen odds, closest last. */
export function closest(odds) {
  const distance = ([p]) => Math.abs(Math.log(p / odds));
  return [...EXAMPLES].sort((a, b) => distance(a) - distance(b)).slice(0, 2).reverse().map(([, text]) => text);
}
