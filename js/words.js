// Word bank + generators for tests and focused drills.

export const BASE_WORDS = [
  "the", "be", "of", "and", "a", "to", "in", "he", "have", "it", "that", "for",
  "they", "with", "as", "not", "on", "she", "at", "by", "this", "we", "you", "do",
  "but", "from", "or", "which", "one", "would", "all", "will", "there", "say", "who",
  "make", "when", "can", "more", "if", "no", "man", "out", "other", "so", "what",
  "time", "up", "go", "about", "than", "into", "could", "state", "only", "new",
  "year", "some", "take", "come", "these", "know", "see", "use", "get", "like",
  "then", "first", "any", "work", "now", "may", "such", "give", "over", "think",
  "most", "even", "find", "day", "also", "after", "way", "many", "must", "look",
  "before", "great", "back", "through", "long", "where", "much", "should", "well",
  "people", "down", "own", "just", "because", "good", "each", "those", "feel",
  "seem", "how", "high", "too", "place", "little", "world", "very", "still",
  "nation", "hand", "old", "life", "tell", "write", "become", "here", "show",
  "house", "both", "between", "need", "mean", "call", "develop", "under", "last",
  "right", "move", "thing", "general", "school", "never", "same", "another",
  "begin", "while", "number", "part", "turn", "real", "leave", "might", "want",
  "point", "form", "off", "child", "few", "small", "since", "against", "ask",
  "late", "home", "interest", "large", "person", "end", "open", "public", "follow",
  "during", "present", "without", "again", "hold", "govern", "around", "possible",
  "head", "consider", "word", "program", "problem", "however", "lead", "system",
  "set", "order", "eye", "plan", "run", "keep", "face", "fact", "group", "play",
  "stand", "increase", "early", "course", "change", "help", "line", "light",
  "voice", "power", "water", "story", "young", "sound", "field", "night", "friend",
  "build", "money", "smile", "music", "river", "color", "clear", "quick", "quiet",
  "smart", "fresh", "dream", "horse", "plant", "table", "glass", "green", "stone",
  "cloud", "heart", "solid", "start", "final", "value", "human", "local", "small"
];

export const CATEGORIES = [
  { id: "general", label: "General" },
  { id: "cs", label: "Computer Science" },
  { id: "medicine", label: "Medicine" },
  { id: "physics", label: "Physics" },
  { id: "astronomy", label: "Astronomy" },
  { id: "biology", label: "Biology" },
  { id: "chemistry", label: "Chemistry" },
  { id: "math", label: "Mathematics" },
];

export const CATEGORY_WORDS = {
  general: BASE_WORDS,
  cs: [
    "algorithm", "binary", "bitmap", "boolean", "buffer", "cache", "callback",
    "client", "closure", "compiler", "constant", "cursor", "daemon", "debug",
    "decimal", "decrypt", "desktop", "device", "digital", "directory", "driver",
    "encoding", "engine", "entropy", "ethernet", "execute", "firmware", "function",
    "gateway", "hardware", "hash", "index", "input", "integer", "interface",
    "kernel", "keyword", "latency", "library", "linker", "logic", "loop", "memory",
    "module", "monitor", "network", "node", "object", "offline", "online",
    "operand", "output", "packet", "parser", "pointer", "process", "program",
    "protocol", "query", "queue", "recursion", "register", "render", "request",
    "response", "runtime", "script", "server", "socket", "source", "stack",
    "storage", "string", "syntax", "system", "terminal", "thread", "token",
    "variable", "virtual", "widget", "wireless",
  ],
  medicine: [
    "abdomen", "acute", "allergy", "anatomy", "anesthesia", "antibiotic",
    "antibody", "artery", "asthma", "bacteria", "biopsy", "blood", "bone",
    "cardiac", "cell", "chronic", "clinic", "clinical", "diagnosis", "disease",
    "disorder", "dosage", "enzyme", "fever", "fracture", "gene", "glucose",
    "health", "heart", "hormone", "immune", "infection", "insulin", "joint",
    "kidney", "lesion", "liver", "lung", "muscle", "nerve", "nursing",
    "nutrition", "patient", "pharmacy", "physician", "plasma", "platelet",
    "pneumonia", "prescription", "pulse", "remedy", "renal", "surgery", "symptom",
    "therapy", "tissue", "trauma", "tumor", "vaccine", "vein", "virus", "ward",
    "wound",
  ],
  physics: [
    "acceleration", "amplitude", "atom", "charge", "circuit", "current",
    "diffraction", "electron", "energy", "entropy", "equilibrium", "field",
    "fluid", "force", "frequency", "friction", "gravity", "heat", "impulse",
    "inertia", "kinetic", "laser", "light", "magnet", "mass", "matter",
    "momentum", "motion", "neutron", "nucleus", "optics", "orbit", "particle",
    "photon", "plasma", "potential", "power", "pressure", "proton", "quantum",
    "radiation", "refraction", "relativity", "resonance", "speed", "static",
    "temperature", "tension", "thermal", "torque", "vacuum", "vector", "velocity",
    "voltage", "volume", "wave", "wavelength", "weight", "work",
  ],
  astronomy: [
    "asteroid", "astronaut", "astronomy", "atmosphere", "aurora", "binary",
    "comet", "constellation", "corona", "cosmic", "cosmos", "crater", "dwarf",
    "eclipse", "equator", "galaxy", "gravity", "horizon", "interstellar",
    "jupiter", "kepler", "latitude", "launch", "lens", "lunar", "mars",
    "mercury", "meteor", "mission", "moon", "nebula", "neptune", "neutron",
    "nova", "orbit", "observatory", "ozone", "parallax", "planet", "pluto",
    "pulsar", "quasar", "radar", "radiation", "rocket", "satellite", "saturn",
    "solar", "space", "spectrum", "star", "starlight", "sun", "supernova",
    "telescope", "terrestrial", "transit", "uranus", "vacuum", "venus", "zenith",
    "zodiac",
  ],
  biology: [
    "allele", "amino", "bacteria", "biology", "cell", "chromosome", "cytoplasm",
    "ecology", "ecosystem", "embryo", "enzyme", "evolution", "fauna", "flora",
    "fungi", "gene", "genetic", "genome", "habitat", "heredity", "hormone",
    "immune", "kingdom", "lipid", "membrane", "metabolism", "microbe", "mitosis",
    "molecule", "mutation", "natural", "neuron", "nucleus", "organ", "organism",
    "oxygen", "photosynthesis", "protein", "receptor", "reproduction", "ribosome",
    "species", "specimen", "stimulus", "tissue", "toxin", "variation", "virus",
  ],
  chemistry: [
    "acid", "alkali", "atom", "base", "bond", "calcium", "carbon", "catalyst",
    "chloride", "compound", "concentration", "covalent", "crystal", "dioxide",
    "electron", "element", "enthalpy", "equation", "equilibrium", "ethanol",
    "formula", "fusion", "hydrogen", "ion", "ionic", "isotope", "kinetics",
    "liquid", "mass", "matter", "metal", "mixture", "molecule", "neutron",
    "nitrate", "nitrogen", "nucleus", "orbital", "organic", "oxidize", "oxygen",
    "periodic", "plasma", "polymer", "precipitate", "proton", "reactant",
    "reaction", "reagent", "solution", "solvent", "sublime", "sulfate", "synthesis",
    "temperature", "titration", "valence", "vapour", "volume",
  ],
  math: [
    "algebra", "angle", "area", "axiom", "calculus", "chord", "circle",
    "coefficient", "cosine", "cube", "curve", "decimal", "derivative", "diagonal",
    "diameter", "digit", "divide", "domain", "ellipse", "equation", "exponent",
    "factor", "formula", "fraction", "function", "geometry", "graph", "integer",
    "integral", "interval", "limit", "line", "linear", "matrix", "median",
    "modulus", "multiply", "number", "parallel", "percent", "perimeter",
    "perpendicular", "plane", "polynomial", "prime", "probability", "product",
    "proof", "quadrant", "quotient", "radius", "ratio", "rectangle", "sequence",
    "series", "sine", "slope", "square", "statistics", "tangent", "theorem",
    "triangle", "variable", "vector", "vertex",
  ],
};

const PUNCTUATION = [",", ",", ".", ".", ".", "?", "!", ";", ":"];
const NUMBERS = ["2016", "42", "100", "3.14", "1984", "7", "2024", "365", "99", "1000", "2048", "512", "64", "8"];

const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

export function generateWords(count, { punctuation = false, numbers = false, category = "general" } = {}) {
  const bank = CATEGORY_WORDS[category] || BASE_WORDS;
  const out = [];
  let capitalizeNext = false;

  for (let i = 0; i < count; i++) {
    let word = pick(bank);

    if (numbers && Math.random() < 0.12) {
      word = pick(NUMBERS);
    } else {
      if (punctuation) {
        if (capitalizeNext) {
          word = word.charAt(0).toUpperCase() + word.slice(1);
          capitalizeNext = false;
        }
        if (Math.random() < 0.16) {
          const mark = pick(PUNCTUATION);
          word += mark;
          if (mark === "." || mark === "?" || mark === "!") capitalizeNext = true;
        }
      }
    }
    out.push(word);
  }
  return out;
}

// Build a word list weighted toward the characters the typist struggles with.
export function generateDrill(weakChars = [], count = 100, category = "general") {
  const bank = CATEGORY_WORDS[category] || BASE_WORDS;
  const chars = weakChars.filter(Boolean).map((c) => c.toLowerCase());
  const set = new Set(chars);

  let pool = bank.filter((w) => {
    const lower = w.toLowerCase();
    return chars.some((c) => lower.includes(c));
  });

  if (pool.length < 8) {
    pool = bank.slice();
    // Favour words that include any weak character, then pad with the bank.
    pool.sort((a, b) => {
      const score = (w) => [...w].filter((c) => set.has(c)).length;
      return score(b) - score(a);
    });
    pool = pool.slice(0, Math.max(20, Math.floor(bank.length / 2)));
  }

  const out = new Array(count);
  for (let i = 0; i < count; i++) out[i] = pick(pool);
  return out;
}
