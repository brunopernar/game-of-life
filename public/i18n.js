const TEXT = {
  hr: {
    title: "Igra života",
    privacy: "Privatnost",
    sound: "Zvuk",
    begin: "Uđi u noć",
    headphones: "Najbolje sa slušalicama.",
    storyTime: "22:38, utorak.",
    story1: "Hladna zimska noć. Smog guta ulicu, a ti se vraćaš s posla. U džepu imaš točno 100 eura.",
    story2: "Učini ti se da te netko zove. Ne osvrćeš se. Ovdje je uvijek bilo sigurno. Samo ti se pričinilo.",
    story3: "A onda, pod jedinom svjetiljkom koja još gori, iz magle izlazi neznanac.",
    story4: "I izgovori tvoje ime.",
    story5: "„Imam igru za tebe. Dat ću ti nagradu. Ili ću ti uzeti nešto što se ne vraća.“",
    story6: "„Dobiješ li, igraš dalje. Izgubiš li, više nikada nećeš zaigrati.“",
    once: "„Ovu igru možeš igrati SAMO JEDNOM.“",
    story7: "„A svoju šansu da preživiš biraš ti.“",
    storyEnd: "Što ćeš odabrati?",
    approach: "Priđi bliže",
    nickname: "Kojim te je imenom nazvao?",
    enter: "Uđi u igru",
    recognised: "Novac u igri je izmišljen. Igra prepoznaje tvoj uređaj.",
    odds: "Šansa da preživiš",
    presets: "Česte šanse",
    ifAlive: "Ako preživiš:",
    risk: "Riskiraj",
    forever: "Ako umreš, gotovo je. Zauvijek.",
    board: "Ljestvica",
    living: "Živi",
    dead: "Mrtvi",
    restart: "Počni ispočetka",
    taunts: [
      "Imao si svoju šansu i prokockao si je. Nema nazad.",
      "Opet? Rekao sam ti: samo jednom.",
      "Mrtvi ne pritišću gumbe.",
      "Samo ti klikaj. Imaš cijelu vječnost.",
    ],
    share: "Vidi kako bi tvoji prijatelji prošli",
    copied: "Kopirano",
    retry: "Nova igra (test)",
    back: "Natrag u igru",
    nobody: "Još nikoga.",
    epitaph: (name, score) => `${name}, tvoja igra je gotova. Iza tebe ostaje ${score}.`,
    range: (min) => `Upiši broj od ${min} do 1.`,
    like: (example) => `Otprilike kao šansa da ${example}.`,
    or: (example) => `Ili da ${example}.`,
    yourOdds: (odds) => `Tvoja šansa da preživiš je ${odds}.`,
    decided: "Ali tvoja šansa odlučila je da ćeš…",
    alive: "ŽIVJETI",
    dies: "UMRIJETI",
    now: (score) => `U džepu sada imaš ${score}.`,
    next: "Dalje",
    skip: "Preskoči",
    quips: [
      "Točka je napustila zgradu. Pozdravi obitelj.",
      "Ovo više nije rizik, ovo je oporuka.",
      "Slider je dao otkaz.",
      "Ispao si s ljestvice. Doslovno.",
      "Ups. Točka je pala sa slidera.",
    ],
    unavailable: "Igra trenutno nije dostupna. Pokušaj kasnije.",
    bad_nickname: "Ime mora imati od 1 do 20 znakova i barem jedno slovo ili broj.",
    too_many: "Previše novih igrača s tvoje mreže. Pokušaj za minutu.",
    cookies: "Za igru moraš dopustiti kolačiće.",
    unconfirmed: "Runda nije potvrđena. Provjeri svoje stanje prije nove runde.",
  },
  en: {
    title: "Game of Life",
    privacy: "Privacy",
    sound: "Sound",
    begin: "Enter the night",
    headphones: "Best with headphones.",
    storyTime: "Tuesday, 22:38.",
    story1: "A cold winter night. Smog swallows the street as you walk home from work. You have exactly 100 euros in your pocket.",
    story2: "You think you hear someone call you. You don't look back. It was always safe here. You must have imagined it.",
    story3: "Then, beneath the only lamp still burning, a stranger steps out of the fog.",
    story4: "And speaks your name.",
    story5: "“I have a game for you. I will give you a reward. Or I will take something you can never get back.”",
    story6: "“Win, and you play on. Lose, and you will never play again.”",
    once: "“You can play this game ONLY ONCE.”",
    story7: "“But your odds of surviving are yours to choose.”",
    storyEnd: "What will you choose?",
    approach: "Step closer",
    nickname: "What name did he call you?",
    enter: "Enter the game",
    recognised: "The money in this game is not real. The game recognises your device.",
    odds: "Your odds of surviving",
    presets: "Common odds",
    ifAlive: "If you survive:",
    risk: "Risk it",
    forever: "If you die, it's over. Forever.",
    board: "Leaderboard",
    living: "Alive",
    dead: "Dead",
    restart: "Start over",
    taunts: [
      "You had your chance and you gambled it away. There is no going back.",
      "Again? I told you: only once.",
      "The dead don't press buttons.",
      "Keep clicking. You have all eternity.",
    ],
    share: "See how your friends would do",
    copied: "Copied",
    retry: "New game (test)",
    back: "Back to the game",
    nobody: "Nobody yet.",
    epitaph: (name, score) => `${name}, your game is over. You leave behind ${score}.`,
    range: (min) => `Enter a number from ${min} to 1.`,
    like: (example) => `About the same as the odds that ${example}.`,
    or: (example) => `Or that ${example}.`,
    yourOdds: (odds) => `Your odds of surviving are ${odds}.`,
    decided: "But your odds of surviving have decided you are…",
    alive: "ALIVE",
    dies: "DEAD",
    now: (score) => `You now have ${score} in your pocket.`,
    next: "Continue",
    skip: "Skip",
    quips: [
      "The dot has left the building. Say goodbye to your family.",
      "This isn't a risk any more, it's a will.",
      "The slider has resigned.",
      "You're off the scale. Literally.",
      "Oops. The dot fell off the slider.",
    ],
    unavailable: "The game isn't available right now. Try again later.",
    bad_nickname: "The name must have 1 to 20 characters and at least one letter or number.",
    too_many: "Too many new players from your network. Try again in a minute.",
    cookies: "You must allow cookies to play.",
    unconfirmed: "The round wasn't confirmed. Check your money before playing again.",
  },
};

export let lang = "hr";
export const t = (key, ...args) => (args.length ? TEXT[lang][key](...args) : TEXT[lang][key]);
export const locale = () => (lang === "hr" ? "hr-HR" : "en-US");

function apply() {
  document.documentElement.lang = lang;
  document.title = t(document.documentElement.dataset.title);
  for (const el of document.querySelectorAll("[data-t]")) el.textContent = t(el.dataset.t);
  for (const el of document.querySelectorAll("[data-label]")) el.setAttribute("aria-label", t(el.dataset.label));
  document.getElementById("lang").setAttribute("aria-checked", lang === "en");
}

/** Connects the HR/EN switch. onChange runs after every switch. */
export function startLanguage(onChange = () => {}) {
  try {
    if (localStorage.lang === "en") lang = "en";
  } catch {} // storage can be blocked; the switch still works for this visit
  apply();
  document.getElementById("lang").onclick = () => {
    lang = lang === "hr" ? "en" : "hr";
    try {
      localStorage.lang = lang;
    } catch {}
    apply();
    onChange();
  };
}
