const { PDFDocument, rgb, StandardFonts } = PDFLib;


const fileInput = document.getElementById("pdfFile");
const changePdfButton = document.getElementById("changePdf");
const restorePdfButton = document.getElementById("restorePdf");
const pdfStatusText = document.getElementById("pdfStatusText");
const generateBtn = document.getElementById("generate");
const statusEl = document.getElementById("status");
const preview = document.getElementById("preview");
const pdfResult = document.getElementById("pdfResult");
const tabTeam = document.getElementById("tabTeam");
const tabPdf = document.getElementById("tabPdf");
const panelTeam = document.getElementById("panelTeam");
const pdfStaleNote = document.getElementById("pdfStaleNote");
const teamTextEl = document.getElementById("teamText");
const teamSlotsEl = document.getElementById("teamSlots");
const teamCountEl = document.getElementById("teamCount");
const teamSheetNoteEl = document.getElementById("teamSheetNote");
const downloadArea = document.getElementById("downloadArea");
const pdfLanguageEl = document.getElementById("pdfLanguage");
const insertTemplateBtn = document.getElementById("insertTemplateBtn");

// Time de exemplo: o time mais usado da Regulation M-D do Pokémon Champions
// (Pikalytics, dez/2026), com os sets mais comuns de cada Pokémon.
// Todo valor respeita o limite de Stat Points (máximo 32 por atributo e 66 no
// total) e todo termo existe em translations-es.js.
const TEAM_TEMPLATES = {
  en: `Rillaboom (M) @ Assault Vest
Ability: Grassy Surge
EVs: 32 HP / 32 Atk / 2 Spe
Adamant Nature
Shiny: Yes
- Grassy Glide
- Fake Out
- Wood Hammer
- High Horsepower

Sneasler (F) @ White Herb
Ability: Unburden
EVs: 2 HP / 32 Atk / 32 Spe
Adamant Nature
- Close Combat
- Dire Claw
- Fake Out
- Protect

Gholdengo @ Choice Specs
Ability: Good as Gold
EVs: 2 HP / 32 SpA / 32 Spe
Modest Nature
- Make It Rain
- Shadow Ball
- Power Gem
- Trick

Whimsicott (F) @ Focus Sash
Ability: Prankster
EVs: 2 HP / 32 SpA / 32 Spe
Timid Nature
- Tailwind
- Moonblast
- Encore
- Protect

Regidrago @ Life Orb
Ability: Dragon's Maw
EVs: 2 HP / 32 SpA / 32 Spe
Timid Nature
- Dragon Energy
- Earth Power
- Draco Meteor
- Protect

Charizard (M) @ Charizardite Y
Ability: Blaze
EVs: 2 HP / 32 SpA / 32 Spe
Timid Nature
- Heat Wave
- Weather Ball
- Solar Beam
- Protect`,
  es: `Rillaboom (M) @ Chaleco Asalto
Habilidad: Herbogénesis
EVs: 32 PS / 32 Atq / 2 Vel
Naturaleza Firme
Variocolor: Sí
- Fitoimpulso
- Sorpresa
- Mazazo
- Fuerza Equina

Sneasler (H) @ Hierba Blanca
Habilidad: Liviano
EVs: 2 PS / 32 Atq / 32 Vel
Naturaleza Firme
- A Bocajarro
- Garra Nociva
- Sorpresa
- Protección

Gholdengo @ Gafas Elección
Habilidad: Cuerpo Áureo
EVs: 2 PS / 32 At. Esp / 32 Vel
Naturaleza Modesta
- Fiebre Dorada
- Bola Sombra
- Joya de Luz
- Truco

Whimsicott (H) @ Banda Aguante
Habilidad: Bromista
EVs: 2 PS / 32 At. Esp / 32 Vel
Naturaleza Miedosa
- Viento Afín
- Fuerza Lunar
- Otra Vez
- Protección

Regidrago @ Vidasfera
Habilidad: Mandíbula Dragón
EVs: 2 PS / 32 At. Esp / 32 Vel
Naturaleza Miedosa
- Dracoenergía
- Tierra Viva
- Cometa Draco
- Protección

Charizard (M) @ Charizardita Y
Habilidad: Mar Llamas
EVs: 2 PS / 32 At. Esp / 32 Vel
Naturaleza Miedosa
- Onda Ígnea
- Meteorobola
- Rayo Solar
- Protección`,
};

function updateTeamTemplate(lang) {
  const teamInput = document.getElementById("teamText");
  if (!teamInput) return;

  const selectedLang = lang || (pdfLanguageEl ? pdfLanguageEl.value : "en");
  // O placeholder mostra só o primeiro Pokémon; o time completo vem de "Inserir exemplo".
  const template = TEAM_TEMPLATES[selectedLang] || TEAM_TEMPLATES.en;
  teamInput.placeholder = template.split(/\n\s*\n/)[0];
}


let basePdfBytes = null;
let usingEmbeddedPdf = true;
let currentPdfUrl = null;


const LAYOUT = {
  page1: {
    playerName: [145, 705],
    trainerName: [145, 685],
    playerId: [435, 685],
    teamName: [145, 665],
    birthDay: [450, 663],
    birthMonth: [500, 663],
    birthYear: [548, 663],
    switchProfile: [145, 640],
    supportId: [435, 638],
    juniors: [473, 705],
    seniors: [528, 705],
    masters: [578, 705],
  },
  pokemonPage1: {
    name: [65, 10],
    nature: [65, 38],
    ability: [65, 61],
    item: [65, 85],
    move1: [65, 108],
    move2: [65, 130],
    move3: [65, 152],
    move4: [65, 177],
    hp: [225, 65],
    atk: [225, 88],
    def: [225, 111],
    spa: [225, 134],
    spd: [225, 155],
    spe: [225, 180],
    row3: {
      move4: [65, 174],
      spe: [225, 177],
    },
  },
  page2: {
    playerName: [145, 707],
    trainerName: [145, 686],
    teamName: [145, 665],
    switchProfile: [145, 640],
    juniors: [473, 705],
    seniors: [528, 705],
    masters: [578, 705],
  },
  pokemonPage2: {
    name: [65, 10],
    nature: [65, 38],
    ability: [65, 61],
    item: [65, 85],
    move1: [65, 108],
    move2: [65, 130],
    move3: [65, 152],
    move4: [65, 177],
  },
};


function setStatus(message, type = "") {
  statusEl.textContent = message;
  statusEl.className = `status ${type}`;
}


// Erro com mensagem pronta para mostrar ao usuário.
class UserFacingError extends Error {}


function loadEmbeddedPdf({ announce = false } = {}) {
  try {
    const binary = atob(TEAM_LIST_PDF_BASE64);
    const bytes = new Uint8Array(binary.length);

    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }

    basePdfBytes = bytes.buffer;
    usingEmbeddedPdf = true;

    pdfStatusText.textContent =
      "Usando a Team List oficial incluída no app.";

    restorePdfButton.hidden = true;

    // No carregamento inicial a caixa do PDF já informa isso; só avisa ao restaurar.
    if (announce) {
      setStatus("Voltamos a usar a Team List oficial.", "success");
    }
  } catch {
    setStatus(
      "Não foi possível carregar o PDF oficial embutido.",
      "error",
    );
  }
}


async function loadUploadedPdf(file) {
  setStatus("Carregando PDF selecionado...");

  try {
    basePdfBytes = await file.arrayBuffer();
    usingEmbeddedPdf = false;

    pdfStatusText.textContent =
      "Usando o PDF que você enviou, só nesta sessão.";

    restorePdfButton.hidden = false;

    setStatus(
      "PDF personalizado carregado com sucesso.",
      "success",
    );
  } catch {
    setStatus(
      "Não foi possível carregar o PDF selecionado.",
      "error",
    );
  }
}


function restoreEmbeddedPdf() {
  fileInput.value = "";
  loadEmbeddedPdf({ announce: true });
}


changePdfButton.addEventListener("click", () => {
  fileInput.click();
});


fileInput.addEventListener("change", async () => {
  const file = fileInput.files[0];

  if (!file) return;

  await loadUploadedPdf(file);
});


restorePdfButton.addEventListener("click", restoreEmbeddedPdf);


const REQUIRED_FIELDS = [
  { id: "playerName", label: "Nome do jogador" },
  { id: "trainerName", label: "Nome de treinador no jogo" },
  { id: "playerId", label: "ID do jogador" },
  { id: "birthDay", label: "Dia de nascimento" },
  { id: "birthMonth", label: "Mês de nascimento" },
  { id: "birthYear", label: "Ano de nascimento" },
  { id: "switchProfile", label: "Perfil do Switch" },
  { id: "teamName", label: "Nome do time" },
  { id: "ageDivision", label: "Categoria" },
  { id: "teamText", label: "Importação do time" },
];


function clearFieldErrors() {
  document.querySelectorAll(".field-error").forEach((field) => {
    field.classList.remove("field-error");

    const message = field.querySelector(".error-message");

    if (message) {
      message.remove();
    }
  });
}


function markFieldError(input, message) {
  const field = input.closest(".field");

  if (!field) return;

  field.classList.add("field-error");

  if (!field.querySelector(".error-message")) {
    const error = document.createElement("p");
    error.className = "error-message";
    error.textContent = message;

    field.appendChild(error);
  }
}


function validateRequiredFields() {
  clearFieldErrors();

  const errors = [];

  REQUIRED_FIELDS.forEach(({ id, label }) => {
    const input = document.getElementById(id);

    if (!input) return;

    const value = input.value.trim();

    if (!value) {
      markFieldError(input, `${label} é obrigatório.`);
      errors.push(label);
    }
  });

  return errors;
}


// Retorna a mensagem de erro, ou "" se a data for válida.
function validateBirthDate() {
  const dayInput = document.getElementById("birthDay");
  const day = dayInput.value.trim();
  const month = document.getElementById("birthMonth").value.trim();
  const year = document.getElementById("birthYear").value.trim();

  let message = "";

  if (![day, month, year].every((part) => /^\d+$/.test(part))) {
    message = "A data de nascimento deve conter apenas números.";
  } else {
    const d = Number(day);
    const m = Number(month);
    const y = Number(year);
    const date = new Date(y, m - 1, d);
    const isRealDate =
      date.getFullYear() === y &&
      date.getMonth() === m - 1 &&
      date.getDate() === d;

    if (year.length !== 4 || !isRealDate) {
      message = "Data de nascimento inválida. Use DD / MM / AAAA.";
    } else if (date > new Date() || y < 1900) {
      message = "Data de nascimento fora do intervalo permitido.";
    }
  }

  if (message) {
    markFieldError(dayInput, message);
  }

  return message;
}


function getCurrentSeasonYear() {
  const today = new Date();
  const year = today.getFullYear();
  const month = today.getMonth() + 1;

  return month >= 9 ? year + 1 : year;
}


function getCategoryByBirthYear(birthYear) {
  const year = Number(birthYear);

  if (!year || year < 1900 || year > 2100) {
    return "";
  }

  const seasonYear = getCurrentSeasonYear();

  if (year >= seasonYear - 12) {
    return "Juniors";
  }

  if (year >= seasonYear - 16) {
    return "Seniors";
  }

  return "Masters";
}


function updateAgeDivision() {
  const birthYear = document.getElementById("birthYear").value.trim();
  const category = getCategoryByBirthYear(birthYear);

  const ageDivision = document.getElementById("ageDivision");
  const previousCategory = ageDivision.value;

  ageDivision.value = category;
  ageDivision.disabled = !category;

  // Avisa só quando a divisão muda, sem apagar outras mensagens de status.
  if (category && category !== previousCategory) {
    setStatus(`Divisão definida automaticamente: ${category}.`, "success");
  }
}


function normalizeKey(str) {
  if (!str) return "";
  return str
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]/g, "");
}


function buildLookup(dict) {
  const map = {};
  if (!dict) return map;

  for (const [en, es] of Object.entries(dict)) {
    const item = { en, es };
    map[normalizeKey(en)] = item;
    map[normalizeKey(es)] = item;
  }

  return map;
}


const translations =
  typeof POKEMON_TRANSLATIONS_ES !== "undefined"
    ? POKEMON_TRANSLATIONS_ES
    : {
        species: {},
        natures: {},
        abilities: {},
        items: {},
        moves: {},
      };

const speciesLookup = buildLookup(translations.species);
const natureLookup = buildLookup(translations.natures);
const abilityLookup = buildLookup(translations.abilities);
const itemLookup = buildLookup(translations.items);
const moveLookup = buildLookup(translations.moves);

const FORM_MAP = {
  ogerponfuente: { en: "Ogerpon-Wellspring", es: "Ogerpon-Fuente" },
  ogerponmascarafuente: { en: "Ogerpon-Wellspring", es: "Ogerpon-Fuente" },
  ogerponhorno: { en: "Ogerpon-Hearthflame", es: "Ogerpon-Horno" },
  ogerponmascarahorno: { en: "Ogerpon-Hearthflame", es: "Ogerpon-Horno" },
  ogerponpiedra: { en: "Ogerpon-Cornerstone", es: "Ogerpon-Piedra" },
  ogerponmascarapiedra: { en: "Ogerpon-Cornerstone", es: "Ogerpon-Piedra" },
  urshifufluido: { en: "Urshifu-Rapid-Strike", es: "Urshifu-Fluido" },
  urshifuestilofluido: { en: "Urshifu-Rapid-Strike", es: "Urshifu-Fluido" },
  urshifugolpefluido: { en: "Urshifu-Rapid-Strike", es: "Urshifu-Fluido" },
  urshifubrusco: { en: "Urshifu-Single-Strike", es: "Urshifu-Brusco" },
  urshifuestilobrusco: { en: "Urshifu-Single-Strike", es: "Urshifu-Brusco" },
  urshifugolpebrusco: { en: "Urshifu-Single-Strike", es: "Urshifu-Brusco" },
  calyrexglaciar: { en: "Calyrex-Ice", es: "Calyrex-Glaciar" },
  calyrexjineterglaciar: { en: "Calyrex-Ice", es: "Calyrex-Glaciar" },
  calyrexespectral: { en: "Calyrex-Shadow", es: "Calyrex-Espectral" },
  calyrexjineteespectral: { en: "Calyrex-Shadow", es: "Calyrex-Espectral" },
  landorustotem: { en: "Landorus-Therian", es: "Landorus-Tótem" },
  tornadustotem: { en: "Tornadus-Therian", es: "Tornadus-Tótem" },
  thundurustotem: { en: "Thundurus-Therian", es: "Thundurus-Tótem" },
  enamorustotem: { en: "Enamorus-Therian", es: "Enamorus-Tótem" },
};

function resolveSpecies(rawName) {
  const key = normalizeKey(rawName);
  if (FORM_MAP[key]) return FORM_MAP[key];
  if (speciesLookup[key]) return speciesLookup[key];
  return { en: rawName, es: rawName };
}

function resolveNature(rawNature) {
  const key = normalizeKey(rawNature);
  if (natureLookup[key]) return natureLookup[key];
  return { en: rawNature, es: rawNature };
}

function resolveAbility(rawAbility) {
  const key = normalizeKey(rawAbility);
  if (abilityLookup[key]) return abilityLookup[key];
  return { en: rawAbility, es: rawAbility };
}

function resolveItem(rawItem) {
  const key = normalizeKey(rawItem);
  if (itemLookup[key]) return itemLookup[key];
  return { en: rawItem, es: rawItem };
}

function resolveMove(rawMove) {
  const key = normalizeKey(rawMove);
  if (moveLookup[key]) return moveLookup[key];
  return { en: rawMove, es: rawMove };
}

function resolvePokemon(pokemon) {
  const spec = resolveSpecies(pokemon.name);
  pokemon.speciesEn = spec.en;
  pokemon.speciesEs = spec.es;

  const nat = resolveNature(pokemon.nature);
  pokemon.natureEn = nat.en;
  pokemon.natureEs = nat.es;

  const ab = resolveAbility(pokemon.ability);
  pokemon.abilityEn = ab.en;
  pokemon.abilityEs = ab.es;

  const it = resolveItem(pokemon.item);
  pokemon.itemEn = it.en;
  pokemon.itemEs = it.es;

  pokemon.movesEn = [];
  pokemon.movesEs = [];
  pokemon.moves.forEach((move, i) => {
    if (move) {
      const mv = resolveMove(move);
      pokemon.movesEn[i] = mv.en;
      pokemon.movesEs[i] = mv.es;
    } else {
      pokemon.movesEn[i] = "";
      pokemon.movesEs[i] = "";
    }
  });
}


const NATURES = {
  Lonely: ["Atk", "Def"],
  Adamant: ["Atk", "SpA"],
  Naughty: ["Atk", "SpD"],
  Brave: ["Atk", "Spe"],

  Bold: ["Def", "Atk"],
  Impish: ["Def", "SpA"],
  Lax: ["Def", "SpD"],
  Relaxed: ["Def", "Spe"],

  Modest: ["SpA", "Atk"],
  Mild: ["SpA", "Def"],
  Rash: ["SpA", "SpD"],
  Quiet: ["SpA", "Spe"],

  Calm: ["SpD", "Atk"],
  Gentle: ["SpD", "Def"],
  Careful: ["SpD", "SpA"],
  Sassy: ["SpD", "Spe"],

  Timid: ["Spe", "Atk"],
  Hasty: ["Spe", "Def"],
  Jolly: ["Spe", "SpA"],
  Naive: ["Spe", "SpD"],

  Hardy: [],
  Docile: [],
  Bashful: [],
  Quirky: [],
  Serious: [],
};


const baseStatsCache = {};

const POKEAPI_BASE_URL = "https://pokeapi.co/api/v2";

// Nomes do Showdown cujo equivalente na PokéAPI é diferente.
const POKEAPI_NAME_OVERRIDES = {
  "tauros-paldea-combat": "tauros-paldea-combat-breed",
  "tauros-paldea-blaze": "tauros-paldea-blaze-breed",
  "tauros-paldea-aqua": "tauros-paldea-aqua-breed",
  "meowstic-m": "meowstic-male",
  "meowstic-f": "meowstic-female",
  "meowstic-m-mega": "meowstic-male-mega",
  "meowstic-f-mega": "meowstic-female-mega",
  "indeedee-m": "indeedee-male",
  "indeedee-f": "indeedee-female",
  "basculegion-m": "basculegion-male",
  "basculegion-f": "basculegion-female",
  "oinkologne-m": "oinkologne-male",
  "oinkologne-f": "oinkologne-female",
  "necrozma-dusk-mane": "necrozma-dusk",
  "necrozma-dawn-wings": "necrozma-dawn",
  "maushold-four": "maushold-family-of-four",
  "darmanitan-galar": "darmanitan-galar-standard",
  "minior-meteor": "minior-red-meteor",
  "ogerpon-teal-tera": "ogerpon",
  "ogerpon-wellspring": "ogerpon-wellspring-mask",
  "ogerpon-wellspring-tera": "ogerpon-wellspring-mask",
  "ogerpon-hearthflame": "ogerpon-hearthflame-mask",
  "ogerpon-hearthflame-tera": "ogerpon-hearthflame-mask",
  "ogerpon-cornerstone": "ogerpon-cornerstone-mask",
  "ogerpon-cornerstone-tera": "ogerpon-cornerstone-mask",
};

// Espécies cujas formas por gênero têm atributos diferentes.
const GENDERED_SPECIES = ["basculegion", "indeedee", "meowstic", "oinkologne"];

// Formas apenas cosméticas: os atributos são os mesmos da espécie base.
const COSMETIC_FORM_BASES = [
  "pikachu", "pichu", "burmy", "cherrim", "shellos", "gastrodon", "arceus",
  "deerling", "sawsbuck", "genesect", "greninja", "vivillon", "furfrou",
  "silvally", "sinistea", "polteageist", "alcremie", "squawkabilly",
  "poltchageist", "sinistcha", "rockruff",
];


function normalizePokemonName(name, gender = "") {
  let slug = name
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/♀/g, "-f")
    .replace(/♂/g, "-m")
    .replace(/[.'’:%]/g, "")
    .replace(/\s+/g, "-")
    .replace(/[^a-z0-9-]/g, "")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");

  slug = slug.replace(/-gmax$/, "");

  const cosmeticBase = COSMETIC_FORM_BASES.find((base) =>
    slug.startsWith(`${base}-`),
  );

  if (cosmeticBase) {
    slug = cosmeticBase;
  }

  if (GENDERED_SPECIES.includes(slug)) {
    return gender === "F" ? `${slug}-female` : `${slug}-male`;
  }

  return POKEAPI_NAME_OVERRIDES[slug] || slug;
}


async function fetchPokemonData(slug) {
  const response = await fetch(`${POKEAPI_BASE_URL}/pokemon/${slug}`);

  if (response.ok) {
    return response.json();
  }

  if (response.status !== 404) {
    throw new UserFacingError(
      `Falha ao consultar a PokéAPI (HTTP ${response.status}). Tente novamente.`,
    );
  }

  // Espécies como Landorus ou Urshifu só existem na PokéAPI com o nome da
  // forma padrão (landorus-incarnate, urshifu-single-strike...).
  const speciesResponse = await fetch(
    `${POKEAPI_BASE_URL}/pokemon-species/${slug}`,
  );

  if (!speciesResponse.ok) {
    return null;
  }

  const species = await speciesResponse.json();
  const defaultVariety = species.varieties.find((v) => v.is_default);

  if (!defaultVariety) {
    return null;
  }

  const varietyResponse = await fetch(defaultVariety.pokemon.url);

  return varietyResponse.ok ? varietyResponse.json() : null;
}


// Uma consulta por Pokémon na PokéAPI, compartilhada entre atributos e tipos.
const pokemonDataCache = {};

function getPokemonData(pokemonName, gender = "") {
  const key = normalizePokemonName(pokemonName, gender);

  if (!pokemonDataCache[key]) {
    pokemonDataCache[key] = fetchPokemonData(key).catch((error) => {
      // Falha de rede não fica no cache, para tentar de novo depois.
      delete pokemonDataCache[key];
      throw error;
    });
  }

  return pokemonDataCache[key];
}


// Tipos do Pokémon (ex.: ["grass"]) ou null se não for encontrado.
async function getPokemonTypes(pokemonName, gender = "") {
  if (!pokemonName) return null;

  const data = await getPokemonData(pokemonName, gender);

  return data ? data.types.map((entry) => entry.type.name) : null;
}


async function getBaseStats(pokemonName, gender = "") {
  const key = normalizePokemonName(pokemonName, gender);

  if (baseStatsCache[key]) {
    return baseStatsCache[key];
  }

  const data = await getPokemonData(pokemonName, gender);

  if (!data) {
    throw new UserFacingError(
      `Não encontrei os atributos base de "${pokemonName}". Verifique o nome ou use a forma completa, como Ogerpon-Wellspring.`,
    );
  }
  const stats = {};

  data.stats.forEach((stat) => {
    stats[stat.stat.name] = stat.base_stat;
  });

  const base = {
    hp: stats.hp,
    atk: stats.attack,
    def: stats.defense,
    spa: stats["special-attack"],
    spd: stats["special-defense"],
    spe: stats.speed,
  };

  baseStatsCache[key] = base;

  return base;
}


function getNatureModifier(nature, stat) {
  const alignment = NATURES[nature];

  if (!alignment || alignment.length !== 2) {
    return 1;
  }

  if (alignment[0] === stat) return 1.1;
  if (alignment[1] === stat) return 0.9;

  return 1;
}


function calculateFinalStats(base, statPoints, nature) {
  const hp =
    Math.floor(((2 * base.hp + 31) * 50) / 100) +
    60 +
    Number(statPoints.HP || 0);

  function calculateOther(baseStat, statPointsValue, statName) {
    const beforeNature =
      Math.floor(((2 * baseStat + 31) * 50) / 100) +
      5 +
      Number(statPointsValue || 0);

    return Math.floor(beforeNature * getNatureModifier(nature, statName));
  }

  return {
    HP: hp,
    Atk: calculateOther(base.atk, statPoints.Atk, "Atk"),
    Def: calculateOther(base.def, statPoints.Def, "Def"),
    SpA: calculateOther(base.spa, statPoints.SpA, "SpA"),
    SpD: calculateOther(base.spd, statPoints.SpD, "SpD"),
    Spe: calculateOther(base.spe, statPoints.Spe, "Spe"),
  };
}


function parseEvs(line) {
  const statPoints = {
    HP: "",
    Atk: "",
    Def: "",
    SpA: "",
    SpD: "",
    Spe: "",
  };

  const cleaned = line.replace(/^(EVs|Puntos de esfuerzo|Stat Points|Puntos):/i, "");

  cleaned.split("/").forEach((part) => {
    const match = part
      .trim()
      .match(
        /^(\d+)\s*(HP|PS|Atk|Atq|Ataque|Def|Defensa|SpA|Spa|At\.?\s*Esp|SAtk|SpD|Spd|Def\.?\s*Esp|SDef|Spe|Vel|Velocidad)$/i,
      );

    if (match) {
      const val = match[1];
      const statRaw = normalizeKey(match[2]);

      if (statRaw === "hp" || statRaw === "ps") statPoints.HP = val;
      else if (statRaw === "atk" || statRaw === "atq" || statRaw === "ataque") statPoints.Atk = val;
      else if (statRaw === "def" || statRaw === "defensa") statPoints.Def = val;
      else if (statRaw === "spa" || statRaw === "atesp" || statRaw === "satk") statPoints.SpA = val;
      else if (statRaw === "spd" || statRaw === "defesp" || statRaw === "sdef") statPoints.SpD = val;
      else if (statRaw === "spe" || statRaw === "vel" || statRaw === "velocidad") statPoints.Spe = val;
    }
  });

  return statPoints;
}


function parsePokemon(block) {
  const lines = block
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  if (!lines.length) return null;

  const pokemon = {
    name: "",
    gender: "",
    item: "",
    ability: "",
    nature: "",
    shiny: "",
    statPoints: {
      HP: "",
      Atk: "",
      Def: "",
      SpA: "",
      SpD: "",
      Spe: "",
    },
    moves: ["", "", "", ""],
    base: null,
    finalStats: null,
  };

  const firstLine = lines[0];
  let namePart = firstLine.split("@")[0].trim();

  const genderRegex = /\s*\((M|F|H|♂|♀)\)\s*$/i;
  const genderMatch = namePart.match(genderRegex);

  if (genderMatch) {
    const g = genderMatch[1].toUpperCase();
    pokemon.gender = g === "H" ? "F" : g === "♂" ? "M" : g === "♀" ? "F" : g;
    namePart = namePart.replace(genderRegex, "");
  }

  // Formato com apelido do Showdown: "Apelido (Espécie)".
  const nicknameMatch = namePart.match(/^.+\(([^()]+)\)$/);

  if (nicknameMatch) {
    namePart = nicknameMatch[1].trim();
  }

  pokemon.name = namePart;

  if (firstLine.includes("@")) {
    pokemon.item = firstLine.split("@")[1].trim();
  }

  let moveIndex = 0;

  for (const line of lines.slice(1)) {
    const lower = line.toLowerCase();

    if (lower.startsWith("ability:") || lower.startsWith("habilidad:")) {
      pokemon.ability = line.split(":")[1].trim();
    } else if (
      lower.startsWith("evs:") ||
      lower.startsWith("puntos de esfuerzo:") ||
      lower.startsWith("stat points:") ||
      lower.startsWith("puntos:")
    ) {
      pokemon.statPoints = parseEvs(line);
    } else if (lower.endsWith("nature")) {
      pokemon.nature = line.replace(/nature/i, "").trim();
    } else if (lower.startsWith("naturaleza ") || lower.startsWith("naturaleza:")) {
      pokemon.nature = line.replace(/^naturaleza:?\s*/i, "").trim();
    } else if (
      lower.startsWith("shiny:") ||
      lower.startsWith("variocolor:") ||
      lower.startsWith("brillante:")
    ) {
      pokemon.shiny = line.split(":")[1].trim();
    } else if (line.startsWith("-")) {
      if (moveIndex < 4) {
        pokemon.moves[moveIndex] = line.slice(1).trim();
        moveIndex++;
      }
    } else if (natureLookup[normalizeKey(line)]) {
      // Linha contendo só o nome da natureza (ex.: "Alegre").
      // Outras linhas (Level, Tera Type, IVs...) são ignoradas.
      pokemon.nature = line;
    }
  }

  return pokemon;
}


function parseTeam(text) {
  return text
    .split(/\n\s*\n/)
    .map(parsePokemon)
    .filter(Boolean)
    .slice(0, 6);
}


// Idiomas disponíveis para o PDF. A folha multilíngue tem uma coluna para cada um.
// Para um novo idioma: inclua aqui e trate o código em getLocalizedPokemon.
const PDF_LANGUAGES = [
  { code: "en", label: "English", name: "inglês" },
  { code: "es", label: "Español", name: "espanhol" },
];


// Textos de um Pokémon já traduzidos para o idioma pedido.
function getLocalizedPokemon(pokemon, lang) {
  const isEs = lang === "es";

  return {
    name: getPokemonDisplayName(pokemon, lang),
    item: isEs ? pokemon.itemEs : pokemon.itemEn,
    ability: isEs ? pokemon.abilityEs : pokemon.abilityEn,
    nature: isEs ? pokemon.natureEs : pokemon.natureEn,
    moves: isEs ? pokemon.movesEs : pokemon.movesEn,
  };
}


function getPokemonDisplayName(pokemon, lang = "en") {
  let name =
    lang === "es"
      ? pokemon.speciesEs || pokemon.name
      : pokemon.speciesEn || pokemon.name;

  if (pokemon.gender) {
    name += ` (${pokemon.gender})`;
  }

  if (/^(yes|true|sim|si|sí)$/i.test(pokemon.shiny)) {
    name += " *";
  }

  return name;
}


const PAGE_HEIGHT = 792;
const SLOT_COLUMNS = [27, 319];
const SLOT_ROW_TOPS = {
  page1: [170.9, 372.3, 573.7],
  page2: [168.6, 370.0, 571.4],
};

// Largura máxima (em pontos) de cada campo, medida no layout oficial.
// Textos mais longos têm a fonte reduzida para caber.
const FIELD_MAX_WIDTH = {
  headerLeft: 165, // de x=145 até o fim da linha (x≈310)
  headerRight: 150, // de x=435 até o fim da linha (x≈590)
  slotName: 200, // linhas "Pokémon" e "Stat Alignment" ocupam o slot todo
  slotPage1: 150, // termina antes da coluna de atributos (x≈247)
  slotPage2: 200, // a página 2 não tem coluna de atributos
};


// Coordenadas de todos os campos de um slot de Pokémon (0 a 5).
// "row3" em offsets substitui campos só na terceira linha.
function slotCoords(offsets, rowTops, slotIndex) {
  const x = SLOT_COLUMNS[slotIndex % 2];
  const rowIndex = Math.floor(slotIndex / 2);
  const top = rowTops[rowIndex];
  const rowOverrides = rowIndex === 2 && offsets.row3 ? offsets.row3 : {};

  const coords = {};

  for (const [field, offset] of Object.entries(offsets)) {
    if (field === "row3") continue;

    const [dx, dy] = rowOverrides[field] || offset;
    coords[field] = [x + dx, PAGE_HEIGHT - (top + dy) - 1];
  }

  return coords;
}


// Páginas marcadas no passo 3, na ordem em que saem no PDF.
function getSelectedPages() {
  return [...document.querySelectorAll('input[name="pages"]:checked')].map(
    (input) => input.value,
  );
}


// Monta um PDF só com as páginas pedidas, na ordem dada.
async function exportSelectedPages(pdfDoc, pageIndexes) {
  const outputDoc = await PDFDocument.create();
  const copiedPages = await outputDoc.copyPages(pdfDoc, pageIndexes);

  copiedPages.forEach((page) => outputDoc.addPage(page));

  return await outputDoc.save();
}


// Garante que o texto cabe na codificação das fontes padrão do PDF (WinAnsi).
function ensureEncodable(font, content) {
  try {
    font.encodeText(content);
  } catch {
    throw new UserFacingError(
      `O texto "${content}" tem caracteres que o PDF não suporta (como emoji ou letras não latinas). Ajuste esse campo e tente novamente.`,
    );
  }
}


// Escreve um texto reduzindo a fonte até caber na largura disponível.
function drawFittedText(page, value, { x, y, maxWidth, size, minSize = 5.5, font, color = rgb(0, 0, 0) }) {
  if (!value) return;

  const content = String(value);
  ensureEncodable(font, content);

  let fontSize = size;
  const width = font.widthOfTextAtSize(content, fontSize);

  if (width > maxWidth) {
    fontSize = Math.max(minSize, Math.floor(((fontSize * maxWidth) / width) * 10) / 10);
  }

  page.drawText(content, { x, y, size: fontSize, font, color });
}


const MULTI_SHEET = {
  margin: 27,
  columnGap: 26,
  headerTop: 104, // distância do topo da página até a primeira linha de vagas
  rowHeight: 21,
  blockGap: 22,
  labelWidth: 64,
  rowLabels: [
    "Pokémon",
    "Held Item",
    "Ability",
    "Stat Alignment",
    "Move 1",
    "Move 2",
    "Move 3",
    "Move 4",
  ],
};


// Folha extra (não oficial) com o time em todos os idiomas de PDF_LANGUAGES,
// na mesma grade de 6 vagas da Team List.
function drawMultilingualPage(page, { regular, bold }, data, team) {
  const { width: pageWidth, height: pageHeight } = page.getSize();
  const S = MULTI_SHEET;
  const black = rgb(0, 0, 0);
  const grey = rgb(0.35, 0.35, 0.35);
  const lineColor = rgb(0.25, 0.25, 0.25);
  const headerFill = rgb(0.9, 0.9, 0.9);

  const centered = (content, y, font, size, color = black) => {
    ensureEncodable(font, content);
    const w = font.widthOfTextAtSize(content, size);
    page.drawText(content, { x: (pageWidth - w) / 2, y, size, font, color });
  };

  // Título
  centered("Pokémon Video Game Team List", pageHeight - 40, bold, 13);
  centered(
    `Multilingual reference: ${PDF_LANGUAGES.map((lang) => lang.label).join(", ")}`,
    pageHeight - 55,
    regular,
    9,
    grey,
  );

  // Dados públicos do jogador (os mesmos da página 2)
  const headerFields = [
    ["Player Name:", data.playerName],
    ["Trainer Name in Game:", data.trainerName],
    ["Battle Team Number / Name:", data.teamName],
  ];
  const fieldWidth = (pageWidth - S.margin * 2) / headerFields.length;
  const headerY = pageHeight - 80;

  headerFields.forEach(([label, value], index) => {
    const x = S.margin + fieldWidth * index;
    const labelWidth = bold.widthOfTextAtSize(label, 7.5);

    page.drawText(label, { x, y: headerY, size: 7.5, font: bold, color: black });
    drawFittedText(page, value, {
      x: x + labelWidth + 4,
      y: headerY,
      maxWidth: fieldWidth - labelWidth - 12,
      size: 10,
      font: regular,
    });
    page.drawLine({
      start: { x: x + labelWidth + 2, y: headerY - 3 },
      end: { x: x + fieldWidth - 8, y: headerY - 3 },
      thickness: 0.5,
      color: lineColor,
    });
  });

  // Vagas
  const blockWidth = (pageWidth - S.margin * 2 - S.columnGap) / 2;
  const langWidth = (blockWidth - S.labelWidth) / PDF_LANGUAGES.length;
  const rowCount = S.rowLabels.length + 1;
  const blockHeight = rowCount * S.rowHeight;

  for (let slot = 0; slot < 6; slot++) {
    const x0 = S.margin + (slot % 2) * (blockWidth + S.columnGap);
    const top = pageHeight - S.headerTop - Math.floor(slot / 2) * (blockHeight + S.blockGap);
    const pokemon = team[slot];
    const localized = pokemon
      ? PDF_LANGUAGES.map((lang) => getLocalizedPokemon(pokemon, lang.code))
      : null;

    // Linha de cabeçalho com os idiomas
    page.drawRectangle({
      x: x0,
      y: top - S.rowHeight,
      width: blockWidth,
      height: S.rowHeight,
      color: headerFill,
    });

    page.drawText(`#${slot + 1}`, {
      x: x0 + 5,
      y: top - S.rowHeight + 7,
      size: 9,
      font: bold,
      color: black,
    });

    PDF_LANGUAGES.forEach((lang, i) => {
      page.drawText(lang.label, {
        x: x0 + S.labelWidth + langWidth * i + 5,
        y: top - S.rowHeight + 7,
        size: 8.5,
        font: bold,
        color: black,
      });
    });

    // Linhas de dados
    S.rowLabels.forEach((label, rowIndex) => {
      const rowTop = top - S.rowHeight * (rowIndex + 1);
      const baseline = rowTop - S.rowHeight + 7;

      page.drawText(label, {
        x: x0 + 5,
        y: baseline,
        size: 7.5,
        font: bold,
        color: black,
      });

      if (!localized) return;

      localized.forEach((entry, i) => {
        const values = [entry.name, entry.item, entry.ability, entry.nature, ...entry.moves];

        drawFittedText(page, values[rowIndex], {
          x: x0 + S.labelWidth + langWidth * i + 5,
          y: baseline,
          maxWidth: langWidth - 9,
          size: 9,
          font: regular,
        });
      });
    });

    // Grade
    page.drawRectangle({
      x: x0,
      y: top - blockHeight,
      width: blockWidth,
      height: blockHeight,
      borderColor: lineColor,
      borderWidth: 0.8,
    });

    for (let row = 1; row < rowCount; row++) {
      page.drawLine({
        start: { x: x0, y: top - S.rowHeight * row },
        end: { x: x0 + blockWidth, y: top - S.rowHeight * row },
        thickness: row === 1 ? 0.8 : 0.4,
        color: lineColor,
      });
    }

    for (let col = 0; col < PDF_LANGUAGES.length; col++) {
      const x = x0 + S.labelWidth + langWidth * col;
      page.drawLine({
        start: { x, y: top },
        end: { x, y: top - blockHeight },
        thickness: col === 0 ? 0.8 : 0.4,
        color: lineColor,
      });
    }
  }

  centered(
    "Reference translation generated from the player's team list. Not an official Play! Pokémon document.",
    30,
    regular,
    7,
    grey,
  );
}


const STAT_POINTS_MAX_PER_STAT = 32;
const STAT_POINTS_MAX_TOTAL = 66;


function validateStatPoints(team) {
  const problems = [];

  team.forEach((pokemon, index) => {
    const label = pokemon.name || `Pokémon ${index + 1}`;
    const values = Object.entries(pokemon.statPoints).map(([stat, value]) => [
      stat,
      Number(value || 0),
    ]);

    const overLimit = values
      .filter(([, value]) => value > STAT_POINTS_MAX_PER_STAT)
      .map(([stat, value]) => `${value} ${stat}`);

    if (overLimit.length) {
      problems.push(
        `${label}: ${overLimit.join(", ")} (máximo ${STAT_POINTS_MAX_PER_STAT} por atributo)`,
      );
    }

    const total = values.reduce((sum, [, value]) => sum + value, 0);

    if (total > STAT_POINTS_MAX_TOTAL) {
      problems.push(
        `${label}: total de ${total} (máximo ${STAT_POINTS_MAX_TOTAL})`,
      );
    }
  });

  return problems;
}


async function generatePdf() {
  generateBtn.disabled = true;

  try {
    await buildFilledPdf();
  } catch (error) {
    console.error(error);

    setStatus(
      error instanceof UserFacingError
        ? error.message
        : `Erro inesperado ao gerar o PDF: ${error.message}`,
      "error",
    );
  } finally {
    generateBtn.disabled = false;
  }
}


async function buildFilledPdf() {
  if (!basePdfBytes) {
    setStatus(
      "O PDF oficial não foi carregado. Recarregue a página ou selecione outro PDF.",
      "error",
    );
    return;
  }

  const missingFields = validateRequiredFields();

  if (missingFields.length) {
    setStatus(
      `Preencha os campos obrigatórios: ${missingFields.join(", ")}.`,
      "error",
    );
    return;
  }

  const birthDateError = validateBirthDate();

  if (birthDateError) {
    throw new UserFacingError(birthDateError);
  }

  const selectedPages = getSelectedPages();

  if (!selectedPages.length) {
    throw new UserFacingError("Marque pelo menos uma página para gerar.");
  }

  setStatus("Buscando atributos base dos Pokémon...");

  const pdfLanguage = pdfLanguageEl ? pdfLanguageEl.value : "en";
  const isEs = pdfLanguage === "es";

  const team = parseTeam(document.getElementById("teamText").value);

  const statPointProblems = validateStatPoints(team);

  if (statPointProblems.length) {
    throw new UserFacingError(
      `Stat Points inválidos. ${statPointProblems.join("; ")}. Se você colou EVs do sistema antigo (ex.: 252), converta para Stat Points.`,
    );
  }

  try {
    for (const pokemon of team) {
      resolvePokemon(pokemon);

      pokemon.base = await getBaseStats(pokemon.speciesEn, pokemon.gender);

      pokemon.finalStats = calculateFinalStats(
        pokemon.base,
        pokemon.statPoints,
        pokemon.natureEn,
      );
    }
  } catch (error) {
    if (error instanceof UserFacingError) throw error;

    throw new UserFacingError(
      "Não foi possível acessar a PokéAPI. Verifique sua conexão com a internet e tente novamente.",
    );
  }

  setStatus("Gerando PDF preenchido...");

  const data = {
    playerName: document.getElementById("playerName").value.trim(),
    trainerName: document.getElementById("trainerName").value.trim(),
    playerId: document.getElementById("playerId").value.trim(),
    birthDay: document.getElementById("birthDay").value.trim(),
    birthMonth: document.getElementById("birthMonth").value.trim(),
    birthYear: document.getElementById("birthYear").value.trim(),
    switchProfile: document.getElementById("switchProfile").value.trim(),
    supportId: document.getElementById("supportId").value.trim(),
    teamName: document.getElementById("teamName").value.trim(),
    ageDivision: document.getElementById("ageDivision").value,
  };

  let pdfDoc;

  try {
    pdfDoc = await PDFDocument.load(basePdfBytes);
  } catch {
    throw new UserFacingError(
      usingEmbeddedPdf
        ? "Não foi possível ler o PDF oficial incluído. Recarregue a página."
        : "Não foi possível ler o PDF selecionado. Verifique se é um PDF válido ou volte ao PDF incluído.",
    );
  }

  const helvetica = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const helveticaBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
  const pages = pdfDoc.getPages();

  if (pages.length < 2) {
    throw new UserFacingError(
      `O PDF base precisa ter 2 páginas (o selecionado tem ${pages.length}). Use o layout oficial da Team List ou volte ao PDF incluído.`,
    );
  }

  const DEFAULT_FONT_SIZE = 16;
  const MIN_FONT_SIZE = 8;

  function text(page, value, coords, maxWidth = Infinity) {
    if (!value) return;

    const content = String(value);

    // A fonte padrão só aceita caracteres WinAnsi (latinos).
    ensureEncodable(helvetica, content);

    let size = DEFAULT_FONT_SIZE;
    const width = helvetica.widthOfTextAtSize(content, size);

    if (width > maxWidth) {
      size = Math.max(
        MIN_FONT_SIZE,
        Math.floor(((size * maxWidth) / width) * 10) / 10,
      );
    }

    page.drawText(content, {
      x: coords[0],
      y: coords[1],
      size,
      font: helvetica,
      color: rgb(0, 0, 0),
    });
  }

  function drawAgeDivision(page, layout) {
    const key = data.ageDivision.toLowerCase();

    if (layout[key]) {
      text(page, "X", layout[key]);
    }
  }

  function drawPokemonSlot(page, coords, pokemon, slotWidth, withStats) {
    const { name, nature, ability, item, moves } = getLocalizedPokemon(pokemon, pdfLanguage);

    text(
      page,
      name,
      coords.name,
      FIELD_MAX_WIDTH.slotName,
    );
    text(page, nature, coords.nature, FIELD_MAX_WIDTH.slotName);
    text(page, ability, coords.ability, slotWidth);
    text(page, item, coords.item, slotWidth);

    moves.forEach((move, moveIndex) => {
      text(page, move, coords[`move${moveIndex + 1}`], slotWidth);
    });

    if (!withStats) return;

    text(page, pokemon.finalStats.HP, coords.hp);
    text(page, pokemon.finalStats.Atk, coords.atk);
    text(page, pokemon.finalStats.Def, coords.def);
    text(page, pokemon.finalStats.SpA, coords.spa);
    text(page, pokemon.finalStats.SpD, coords.spd);
    text(page, pokemon.finalStats.Spe, coords.spe);
  }

  const { headerLeft, headerRight } = FIELD_MAX_WIDTH;

  const page1 = pages[0];
  const p1 = LAYOUT.page1;

  text(page1, data.playerName, p1.playerName, headerLeft);
  text(page1, data.trainerName, p1.trainerName, headerLeft);
  text(page1, data.playerId, p1.playerId, headerRight);
  text(page1, data.teamName, p1.teamName, headerLeft);
  text(page1, data.birthDay, p1.birthDay);
  text(page1, data.birthMonth, p1.birthMonth);
  text(page1, data.birthYear, p1.birthYear);
  text(page1, data.switchProfile, p1.switchProfile, headerLeft);
  text(page1, data.supportId, p1.supportId, headerRight);
  drawAgeDivision(page1, p1);

  team.forEach((pokemon, index) => {
    const coords = slotCoords(LAYOUT.pokemonPage1, SLOT_ROW_TOPS.page1, index);
    drawPokemonSlot(page1, coords, pokemon, FIELD_MAX_WIDTH.slotPage1, true);
  });

  const page2 = pages[1];
  const p2 = LAYOUT.page2;

  text(page2, data.playerName, p2.playerName, headerLeft);
  text(page2, data.trainerName, p2.trainerName, headerLeft);
  text(page2, data.teamName, p2.teamName, headerLeft);
  text(page2, data.switchProfile, p2.switchProfile, headerLeft);
  drawAgeDivision(page2, p2);

  team.forEach((pokemon, index) => {
    const coords = slotCoords(LAYOUT.pokemonPage2, SLOT_ROW_TOPS.page2, index);
    drawPokemonSlot(page2, coords, pokemon, FIELD_MAX_WIDTH.slotPage2, false);
  });

  const pageIndexes = [];

  if (selectedPages.includes("page1")) pageIndexes.push(0);
  if (selectedPages.includes("page2")) pageIndexes.push(1);

  if (selectedPages.includes("multi")) {
    const { width, height } = page1.getSize();
    const multiPage = pdfDoc.addPage([width, height]);

    drawMultilingualPage(multiPage, { regular: helvetica, bold: helveticaBold }, data, team);
    pageIndexes.push(pdfDoc.getPageCount() - 1);
  }

  const pdfBytes = await exportSelectedPages(pdfDoc, pageIndexes);
  const blob = new Blob([pdfBytes], { type: "application/pdf" });

  if (currentPdfUrl) {
    URL.revokeObjectURL(currentPdfUrl);
  }

  const url = URL.createObjectURL(blob);
  currentPdfUrl = url;

  preview.src = url;
  pdfStaleNote.hidden = true;
  tabPdf.disabled = false;
  showSheetTab("pdf");

  const sheet = document.querySelector(".sheet");
  const sheetTop = sheet.getBoundingClientRect().top;

  if (sheetTop < 0 || sheetTop > window.innerHeight * 0.5) {
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    sheet.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });
  }

  downloadArea.innerHTML = "";

  const link = document.createElement("a");
  link.href = url;

  const PAGE_FILE_PARTS = { page1: "pagina-1", page2: "pagina-2", multi: "multilingue" };
  const PAGE_NAMES = { page1: "página 1", page2: "página 2", multi: "folha multilíngue" };

  const isOfficialPair = selectedPages.join() === "page1,page2";
  const fileBase = isOfficialPair
    ? "preenchida"
    : selectedPages.map((pageKey) => PAGE_FILE_PARTS[pageKey]).join("-");

  link.download = `pokemon-team-list-${fileBase}${isEs ? "-es" : ""}.pdf`;
  link.className = "download-button";
  link.textContent = "Baixar PDF";

  downloadArea.appendChild(link);

  // Versão para celular da aba "PDF gerado".
  const openLink = document.getElementById("pdfOpenLink");
  const mobileDownloadLink = document.getElementById("pdfDownloadLink");
  openLink.href = url;
  mobileDownloadLink.href = url;
  mobileDownloadLink.download = link.download;

  const pageList = selectedPages.map((pageKey) => PAGE_NAMES[pageKey]);
  const pageText =
    pageList.length > 1
      ? `${pageList.slice(0, -1).join(", ")} e ${pageList.at(-1)}`
      : pageList[0];

  const langLabel = PDF_LANGUAGES.find((lang) => lang.code === pdfLanguage)?.name || pdfLanguage;

  document.getElementById("pdfSummary").textContent =
    `PDF em ${langLabel} com ${pageText}.`;

  setStatus(`PDF pronto em ${langLabel}: ${pageText}.`, "success");
}


// ---------- Folha do time (conferência ao vivo) ----------

const SHEET_STATS = ["HP", "Atk", "Def", "SpA", "SpD", "Spe"];

const TYPE_NAMES = {
  normal: "Normal", fire: "Fogo", water: "Água", electric: "Elétrico",
  grass: "Planta", ice: "Gelo", fighting: "Lutador", poison: "Venenoso",
  ground: "Terrestre", flying: "Voador", psychic: "Psíquico", bug: "Inseto",
  rock: "Pedra", ghost: "Fantasma", dragon: "Dragão", dark: "Sombrio",
  steel: "Aço", fairy: "Fada",
};

// Tipos já conhecidos, para a folha não piscar a cada tecla digitada.
const knownTypes = {};
let typesTimer = null;


function createEl(tag, className = "", text = "") {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (text) el.textContent = text;
  return el;
}


function isKnown(lookup, value) {
  return Boolean(lookup[normalizeKey(value)]);
}


function getSlotWarnings(pokemon) {
  const warnings = [];
  const notFound = (kind, value) =>
    `${kind} “${value}” não está no dicionário e vai sair no PDF como foi escrito.`;

  if (!pokemon.ability) warnings.push("Falta a habilidade.");
  else if (!isKnown(abilityLookup, pokemon.ability)) warnings.push(notFound("Habilidade", pokemon.ability));

  if (!pokemon.nature) warnings.push("Falta a natureza.");
  else if (!isKnown(natureLookup, pokemon.nature)) warnings.push(notFound("Natureza", pokemon.nature));

  if (pokemon.item && !isKnown(itemLookup, pokemon.item)) {
    warnings.push(notFound("Item", pokemon.item));
  }

  pokemon.moves.filter(Boolean).forEach((move) => {
    if (!isKnown(moveLookup, move)) warnings.push(notFound("Golpe", move));
  });

  const missingMoves = pokemon.moves.filter((move) => !move).length;
  if (missingMoves) {
    warnings.push(missingMoves === 1 ? "Falta 1 golpe." : `Faltam ${missingMoves} golpes.`);
  }

  const values = SHEET_STATS.map((stat) => Number(pokemon.statPoints[stat] || 0));
  const total = values.reduce((sum, value) => sum + value, 0);

  if (values.some((value) => value > STAT_POINTS_MAX_PER_STAT)) {
    warnings.push(
      `Nenhum atributo pode passar de ${STAT_POINTS_MAX_PER_STAT} Stat Points. ` +
        "Valores como 252 são EVs do sistema antigo e precisam ser convertidos.",
    );
  }

  if (total > STAT_POINTS_MAX_TOTAL) {
    warnings.push(`O total de Stat Points passa de ${STAT_POINTS_MAX_TOTAL}.`);
  }

  return warnings;
}


function renderFilledSlot(pokemon, index, lang) {
  const isEs = lang === "es";
  const slot = createEl("li", "slot");

  const nameRow = createEl("div", "slot-name-row");
  nameRow.append(createEl("span", "slot-index", String(index + 1)));

  const name = createEl("h3", "slot-name", isEs ? pokemon.speciesEs : pokemon.speciesEn);
  if (pokemon.gender) {
    name.append(" ", createEl("span", "slot-gender", `(${pokemon.gender})`));
  }
  nameRow.append(name);

  if (/^(yes|true|sim|si|sí)$/i.test(pokemon.shiny)) {
    nameRow.append(createEl("span", "slot-shiny", "★ Shiny"));
  }

  slot.append(nameRow);

  const types = createEl("ul", "slot-types");
  types.setAttribute("aria-label", "Tipos");
  slot.append(types);

  slot.dataset.species = pokemon.speciesEn || "";
  slot.dataset.gender = pokemon.gender || "";

  const cached = knownTypes[normalizePokemonName(slot.dataset.species, pokemon.gender)];
  if (cached) applySlotTypes(slot, cached);

  const facts = createEl("dl", "slot-facts");
  [
    ["Item", isEs ? pokemon.itemEs : pokemon.itemEn],
    ["Habilidade", isEs ? pokemon.abilityEs : pokemon.abilityEn],
    ["Natureza", isEs ? pokemon.natureEs : pokemon.natureEn],
  ].forEach(([term, value]) => {
    facts.append(createEl("dt", "", term), createEl("dd", "", value || "—"));
  });
  slot.append(facts);

  const moves = createEl("ul", "slot-moves");
  moves.setAttribute("aria-label", "Golpes");
  pokemon.moves.forEach((move, i) => {
    const moveName = isEs ? pokemon.movesEs[i] : pokemon.movesEn[i];
    moves.append(
      moveName ? createEl("li", "", moveName) : createEl("li", "is-missing", "—"),
    );
  });
  slot.append(moves);

  // Stat Points no formato do Showdown: só os atributos com valor.
  const stats = createEl("p", "slot-stats");
  const spread = createEl("span");
  let total = 0;

  SHEET_STATS.forEach((stat) => {
    const value = Number(pokemon.statPoints[stat] || 0);
    if (!value) return;

    total += value;

    if (spread.childNodes.length) spread.append(" / ");
    spread.append(
      value > STAT_POINTS_MAX_PER_STAT
        ? createEl("span", "is-over", `${value} ${stat}`)
        : `${value} ${stat}`,
    );
  });

  if (!spread.childNodes.length) spread.textContent = "Sem Stat Points";

  const totalEl = createEl(
    "span",
    total > STAT_POINTS_MAX_TOTAL ? "slot-stats-total is-over" : "slot-stats-total",
    `${total}/${STAT_POINTS_MAX_TOTAL}`,
  );
  totalEl.setAttribute("aria-label", `Total de Stat Points: ${total} de ${STAT_POINTS_MAX_TOTAL}`);

  stats.append(spread, totalEl);
  slot.append(stats);

  const warnings = getSlotWarnings(pokemon);
  if (warnings.length) {
    slot.classList.add("slot-has-warning");
    const list = createEl("ul", "slot-warnings");
    warnings.forEach((warning) => list.append(createEl("li", "", warning)));
    slot.append(list);
  }

  return slot;
}


function applySlotTypes(slot, types) {
  const list = slot.querySelector(".slot-types");
  if (!list || !types?.length) return;

  list.replaceChildren(
    ...types.map((type) => createEl("li", `type-chip type-${type}`, TYPE_NAMES[type] || type)),
  );

  slot.classList.add("slot-typed", `type-${types[0]}`);
}


// Busca os tipos na PokéAPI depois que a pessoa para de digitar.
function scheduleTypeLookup() {
  clearTimeout(typesTimer);

  typesTimer = setTimeout(() => {
    teamSlotsEl.querySelectorAll(".slot[data-species]").forEach(async (slot) => {
      const { species, gender } = slot.dataset;
      const key = normalizePokemonName(species, gender);

      if (!species || knownTypes[key]) return;

      try {
        const types = await getPokemonTypes(species, gender);
        if (!types) return;

        knownTypes[key] = types;

        // A folha pode ter sido redesenhada enquanto a consulta acontecia.
        if (slot.isConnected) applySlotTypes(slot, types);
      } catch {
        // Sem conexão: a folha segue sem os tipos, que não são essenciais.
      }
    });
  }, 500);
}


function renderEmptySlot(index) {
  const slot = createEl("li", "slot slot-empty");
  slot.append(createEl("span", "slot-index", String(index + 1)), createEl("span", "", "Vaga livre"));
  return slot;
}


function renderTeamSheet() {
  const lang = pdfLanguageEl ? pdfLanguageEl.value : "en";
  const blocks = teamTextEl.value
    .split(/\n\s*\n/)
    .map(parsePokemon)
    .filter(Boolean);

  const team = blocks.slice(0, 6);
  team.forEach(resolvePokemon);

  const slots = [];
  for (let i = 0; i < 6; i++) {
    slots.push(team[i] ? renderFilledSlot(team[i], i, lang) : renderEmptySlot(i));
  }
  teamSlotsEl.replaceChildren(...slots);

  teamCountEl.textContent = `${team.length}/6`;
  scheduleTypeLookup();

  const warningCount = teamSlotsEl.querySelectorAll(".slot-has-warning").length;

  if (!team.length) {
    teamSheetNoteEl.textContent =
      "Cole o time no passo 2 para conferir aqui como cada Pokémon vai sair no PDF.";
  } else if (blocks.length > 6) {
    teamSheetNoteEl.textContent =
      `O texto tem ${blocks.length} Pokémon. Só os 6 primeiros entram no PDF.`;
  } else if (warningCount) {
    teamSheetNoteEl.textContent = warningCount === 1
      ? "1 Pokémon tem avisos. Confira antes de gerar o PDF."
      : `${warningCount} Pokémon têm avisos. Confira antes de gerar o PDF.`;
  } else {
    teamSheetNoteEl.textContent = "Assim o time vai sair no PDF.";
  }
}


// ---------- Abas do painel: "Seu time" / "PDF gerado" ----------

function showSheetTab(name) {
  const showPdf = name === "pdf";

  tabTeam.setAttribute("aria-selected", String(!showPdf));
  tabPdf.setAttribute("aria-selected", String(showPdf));
  tabTeam.tabIndex = showPdf ? -1 : 0;
  tabPdf.tabIndex = showPdf ? 0 : -1;

  panelTeam.hidden = showPdf;
  pdfResult.hidden = !showPdf;
}


function setupSheetTabs() {
  tabTeam.addEventListener("click", () => showSheetTab("team"));
  tabPdf.addEventListener("click", () => showSheetTab("pdf"));

  // Setas alternam entre as abas, como pede o padrão de abas acessíveis.
  [tabTeam, tabPdf].forEach((tab) => {
    tab.addEventListener("keydown", (event) => {
      if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
      if (tabPdf.disabled) return;

      const next = tab === tabTeam ? "pdf" : "team";
      showSheetTab(next);
      (next === "pdf" ? tabPdf : tabTeam).focus();
    });
  });

  // Qualquer mudança nos passos depois de gerar deixa o PDF desatualizado.
  const markStale = (event) => {
    if (currentPdfUrl && event.target.closest(".step")) {
      pdfStaleNote.hidden = false;
    }
  };

  document.addEventListener("input", markStale);
  document.addEventListener("change", markStale);
}


function closeInfoTooltips(except = null) {
  document.querySelectorAll(".info-wrapper.open").forEach((item) => {
    if (item === except) return;

    item.classList.remove("open");
    item.querySelector(".info-button")?.setAttribute("aria-expanded", "false");
  });
}


// Desloca o balão para dentro da tela quando ele passaria da borda.
function placeInfoBox(box) {
  const margin = 8;

  box.style.setProperty("--shift", "0px");

  const rect = box.getBoundingClientRect();
  if (!rect.width) return;

  const viewportWidth = document.documentElement.clientWidth;
  let shift = 0;

  if (rect.right > viewportWidth - margin) shift = viewportWidth - margin - rect.right;
  if (rect.left + shift < margin) shift = margin - rect.left;

  box.style.setProperty("--shift", `${Math.round(shift)}px`);
}


function setupInfoTooltips() {
  document.querySelectorAll(".info-button").forEach((button, index) => {
    const wrapper = button.closest(".info-wrapper");
    const box = wrapper.querySelector(".info-box");

    if (box) {
      const place = () => placeInfoBox(box);
      wrapper.addEventListener("mouseenter", place);
      wrapper.addEventListener("focusin", place);
    }

    if (box) {
      box.id = box.id || `info-box-${index}`;
      button.setAttribute("aria-describedby", box.id);
    }

    button.setAttribute("aria-expanded", "false");

    button.addEventListener("click", (event) => {
      event.stopPropagation();

      closeInfoTooltips(wrapper);

      const isOpen = wrapper.classList.toggle("open");
      button.setAttribute("aria-expanded", String(isOpen));

      if (isOpen && box) placeInfoBox(box);
    });
  });

  document.addEventListener("click", () => closeInfoTooltips());

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      closeInfoTooltips();
    }
  });
}


document
  .getElementById("birthYear")
  .addEventListener("input", updateAgeDivision);


document
  .getElementById("birthYear")
  .addEventListener("change", updateAgeDivision);


REQUIRED_FIELDS.forEach(({ id }) => {
  const input = document.getElementById(id);

  if (!input) return;

  input.addEventListener("input", () => {
    if (input.value.trim()) {
      const field = input.closest(".field");

      if (field) {
        field.classList.remove("field-error");

        const message = field.querySelector(".error-message");

        if (message) {
          message.remove();
        }
      }
    }
  });
});


setupInfoTooltips();
setupSheetTabs();

if (pdfLanguageEl) {
  pdfLanguageEl.addEventListener("change", (event) => {
    updateTeamTemplate(event.target.value);
    renderTeamSheet();
  });
}

if (insertTemplateBtn) {
  insertTemplateBtn.addEventListener("click", () => {
    const teamInput = document.getElementById("teamText");
    if (!teamInput) return;

    const selectedLang = pdfLanguageEl ? pdfLanguageEl.value : "en";
    teamInput.value = TEAM_TEMPLATES[selectedLang] || TEAM_TEMPLATES.en;
    renderTeamSheet();

    if (currentPdfUrl) pdfStaleNote.hidden = false;

    const field = teamInput.closest(".field");
    if (field) {
      field.classList.remove("field-error");
      const message = field.querySelector(".error-message");
      if (message) {
        message.remove();
      }
    }
  });
}


generateBtn.addEventListener("click", generatePdf);


document.addEventListener("submit", (event) => {
  event.preventDefault();
});


document.getElementById("currentYear").textContent = new Date().getFullYear();


teamTextEl.addEventListener("input", renderTeamSheet);


const multiLanguageListEl = document.getElementById("multiLanguageList");

if (multiLanguageListEl) {
  const names = PDF_LANGUAGES.map((lang) => lang.name);
  multiLanguageListEl.textContent =
    names.length > 1 ? `${names.slice(0, -1).join(", ")} e ${names.at(-1)}` : names[0];
}


loadEmbeddedPdf();
updateAgeDivision();
renderTeamSheet();
updateTeamTemplate();