const { PDFDocument, rgb, StandardFonts } = PDFLib;


const fileInput = document.getElementById("pdfFile");
const changePdfButton = document.getElementById("changePdf");
const restorePdfButton = document.getElementById("restorePdf");
const pdfStatusText = document.getElementById("pdfStatusText");
const generateBtn = document.getElementById("generate");
const statusEl = document.getElementById("status");
const preview = document.getElementById("preview");
const emptyPreview = document.getElementById("emptyPreview");
const downloadArea = document.getElementById("downloadArea");
const pdfLanguageEl = document.getElementById("pdfLanguage");
const insertTemplateBtn = document.getElementById("insertTemplateBtn");

const TEAM_TEMPLATES = {
  en: `Rillaboom (M) @ Grassy Seed\nAbility: Grassy Surge\nEVs: 2 HP / 32 Atk / 32 Spe\nJolly Nature\nShiny: Yes\n- Wood Hammer\n- Grassy Glide\n- High Horsepower\n- Fake Out`,
  es: `Rillaboom (M) @ Semilla Hierba\nHabilidad: Herbogénesis\nEVs: 2 PS / 32 Atq / 32 Vel\nNaturaleza Alegre\nVariocolor: Sí\n- Mazazo\n- Fitoimpulso\n- Fuerza Equina\n- Sorpresa`,
};

function updateTeamTemplate(lang) {
  const teamInput = document.getElementById("teamText");
  if (!teamInput) return;

  const selectedLang = lang || (pdfLanguageEl ? pdfLanguageEl.value : "en");
  teamInput.placeholder = TEAM_TEMPLATES[selectedLang] || TEAM_TEMPLATES.en;
}


let basePdfBytes = null;
let usingEmbeddedPdf = true;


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


function loadEmbeddedPdf() {
  try {
    const binary = atob(TEAM_LIST_PDF_BASE64);
    const bytes = new Uint8Array(binary.length);

    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }

    basePdfBytes = bytes.buffer;
    usingEmbeddedPdf = true;

    pdfStatusText.textContent =
      "Team List oficial já incluída na aplicação.";

    restorePdfButton.hidden = true;

    setStatus(
      "PDF oficial incluído carregado. Preencha os dados e clique em Gerar.",
      "success",
    );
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
      "PDF personalizado carregado para esta sessão.";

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
  loadEmbeddedPdf();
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
  { id: "teamName", label: "Nome / número do time" },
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

  ageDivision.value = category;
  ageDivision.disabled = !category;

  if (category) {
    setStatus(`Divisão definida automaticamente: ${category}.`, "success");
  } else {
    setStatus("");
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
  ogerponmascarafuentee: { en: "Ogerpon-Wellspring", es: "Ogerpon-Fuente" },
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


function normalizePokemonName(name, gender = "") {
  const normalizedName = name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-]/g, "")
    .replace(/♀/g, "-f")
    .replace(/♂/g, "-m");

  console.log(name)
  if (normalizedName === "basculegion") {
    if (gender === "M" || gender === "♂") {
      return "basculegion-male";
    }

    if (gender === "F" || gender === "♀") {
      return "basculegion-female";
    }
  }

  return normalizedName;
}


async function getBaseStats(pokemonName, gender = "") {
  const key = normalizePokemonName(pokemonName, gender);

  if (baseStatsCache[key]) {
    return baseStatsCache[key];
  }

  const response = await fetch(`https://pokeapi.co/api/v2/pokemon/${key}`);

  if (!response.ok) {
    throw new Error(
      `Não encontrei os atributos base de "${pokemonName}". Verifique o nome ou use a forma completa, como Ogerpon-Wellspring.`,
    );
  }

  const data = await response.json();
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

  const genderMatch = namePart.match(/\((M|F|H|♂|♀)\)/i);

  if (genderMatch) {
    const g = genderMatch[1].toUpperCase();
    pokemon.gender = g === "H" ? "F" : g === "♂" ? "M" : g === "♀" ? "F" : g;
    namePart = namePart.replace(/\s*\((M|F|H|♂|♀)\)/i, "");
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
    } else {
      const testNat = resolveNature(line.trim());
      if (
        testNat &&
        (testNat.en.toLowerCase() === line.trim().toLowerCase() ||
          testNat.es.toLowerCase() === line.trim().toLowerCase())
      ) {
        pokemon.nature = line.trim();
      }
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


function slotCoordsPage1(columnIndex, rowIndex) {
  const columns = [27, 319];
  const rowTops = [170.9, 372.3, 573.7];
  const pageHeight = 792;

  const x = columns[columnIndex];
  const top = rowTops[rowIndex];
  const offset = LAYOUT.pokemonPage1;

  const isLastRow = rowIndex === 2;
  const row3 = offset.row3;

  const y = (labelTop) => pageHeight - labelTop - 1;

  return {
    name: [x + offset.name[0], y(top + offset.name[1])],
    nature: [x + offset.nature[0], y(top + offset.nature[1])],
    ability: [x + offset.ability[0], y(top + offset.ability[1])],
    item: [x + offset.item[0], y(top + offset.item[1])],
    move1: [x + offset.move1[0], y(top + offset.move1[1])],
    move2: [x + offset.move2[0], y(top + offset.move2[1])],
    move3: [x + offset.move3[0], y(top + offset.move3[1])],

    move4: isLastRow
      ? [x + row3.move4[0], y(top + row3.move4[1])]
      : [x + offset.move4[0], y(top + offset.move4[1])],

    hp: [x + offset.hp[0], y(top + offset.hp[1])],
    atk: [x + offset.atk[0], y(top + offset.atk[1])],
    def: [x + offset.def[0], y(top + offset.def[1])],
    spa: [x + offset.spa[0], y(top + offset.spa[1])],
    spd: [x + offset.spd[0], y(top + offset.spd[1])],

    spe: isLastRow
      ? [x + row3.spe[0], y(top + row3.spe[1])]
      : [x + offset.spe[0], y(top + offset.spe[1])],
  };
}


async function exportSelectedPages(pdfDoc, pageMode) {
  if (pageMode === "both") {
    return await pdfDoc.save();
  }

  const outputDoc = await PDFDocument.create();

  const pageIndex = pageMode === "page1" ? 0 : 1;

  const [copiedPage] = await outputDoc.copyPages(pdfDoc, [pageIndex]);

  outputDoc.addPage(copiedPage);

  return await outputDoc.save();
}


async function generatePdf() {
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

  setStatus("Buscando atributos base dos Pokémon...");

  const pdfLanguage = pdfLanguageEl ? pdfLanguageEl.value : "en";
  const isEs = pdfLanguage === "es";

  const team = parseTeam(document.getElementById("teamText").value);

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
    setStatus(error.message, "error");
    return;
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

  const pdfDoc = await PDFDocument.load(basePdfBytes);
  const helvetica = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const pages = pdfDoc.getPages();

  function text(page, value, coords, size = 16) {
    if (!value) return;

    page.drawText(String(value), {
      x: coords[0],
      y: coords[1],
      size,
      font: helvetica,
      color: rgb(0, 0, 0),
    });
  }

  const page1 = pages[0];
  const p1 = LAYOUT.page1;

  text(page1, data.playerName, p1.playerName);
  text(page1, data.trainerName, p1.trainerName);
  text(page1, data.playerId, p1.playerId);
  text(page1, data.teamName, p1.teamName);
  text(page1, data.birthDay, p1.birthDay);
  text(page1, data.birthMonth, p1.birthMonth);
  text(page1, data.birthYear, p1.birthYear);
  text(page1, data.switchProfile, p1.switchProfile);
  text(page1, data.supportId, p1.supportId);

  if (data.ageDivision === "Juniors") {
    text(page1, "X", p1.juniors);
  }

  if (data.ageDivision === "Seniors") {
    text(page1, "X", p1.seniors);
  }

  if (data.ageDivision === "Masters") {
    text(page1, "X", p1.masters);
  }

  team.forEach((pokemon, index) => {
    const coords = slotCoordsPage1(index % 2, Math.floor(index / 2));

    const pNature = isEs ? pokemon.natureEs : pokemon.natureEn;
    const pAbility = isEs ? pokemon.abilityEs : pokemon.abilityEn;
    const pItem = isEs ? pokemon.itemEs : pokemon.itemEn;
    const pMoves = isEs ? pokemon.movesEs : pokemon.movesEn;

    text(page1, getPokemonDisplayName(pokemon, pdfLanguage), coords.name);
    text(page1, pNature, coords.nature);
    text(page1, pAbility, coords.ability);
    text(page1, pItem, coords.item);

    pMoves.forEach((move, moveIndex) => {
      text(page1, move, coords[`move${moveIndex + 1}`]);
    });

    text(page1, pokemon.finalStats.HP, coords.hp);
    text(page1, pokemon.finalStats.Atk, coords.atk);
    text(page1, pokemon.finalStats.Def, coords.def);
    text(page1, pokemon.finalStats.SpA, coords.spa);
    text(page1, pokemon.finalStats.SpD, coords.spd);
    text(page1, pokemon.finalStats.Spe, coords.spe);
  });

  const page2 = pages[1];
  const p2 = LAYOUT.page2;
  const pokemonOffset2 = LAYOUT.pokemonPage2;

  text(page2, data.playerName, p2.playerName);
  text(page2, data.trainerName, p2.trainerName);
  text(page2, data.teamName, p2.teamName);
  text(page2, data.switchProfile, p2.switchProfile);

  if (data.ageDivision === "Juniors") {
    text(page2, "X", p2.juniors);
  }

  if (data.ageDivision === "Seniors") {
    text(page2, "X", p2.seniors);
  }

  if (data.ageDivision === "Masters") {
    text(page2, "X", p2.masters);
  }

  const page2Columns = [27, 319];
  const page2RowTops = [168.6, 370.0, 571.4];
  const pageHeight = 792;

  team.forEach((pokemon, index) => {
    const x = page2Columns[index % 2];
    const top = page2RowTops[Math.floor(index / 2)];

    const y = (labelTop) => pageHeight - labelTop - 1;

    const pNature = isEs ? pokemon.natureEs : pokemon.natureEn;
    const pAbility = isEs ? pokemon.abilityEs : pokemon.abilityEn;
    const pItem = isEs ? pokemon.itemEs : pokemon.itemEn;
    const pMoves = isEs ? pokemon.movesEs : pokemon.movesEn;

    text(page2, getPokemonDisplayName(pokemon, pdfLanguage), [
      x + pokemonOffset2.name[0],
      y(top + pokemonOffset2.name[1]),
    ]);

    text(page2, pNature, [
      x + pokemonOffset2.nature[0],
      y(top + pokemonOffset2.nature[1]),
    ]);

    text(page2, pAbility, [
      x + pokemonOffset2.ability[0],
      y(top + pokemonOffset2.ability[1]),
    ]);

    text(page2, pItem, [
      x + pokemonOffset2.item[0],
      y(top + pokemonOffset2.item[1]),
    ]);

    pMoves.forEach((move, moveIndex) => {
      const offset = pokemonOffset2[`move${moveIndex + 1}`];

      text(page2, move, [x + offset[0], y(top + offset[1])]);
    });
  });

  const pageMode = document.getElementById("pageMode").value;

  const pdfBytes = await exportSelectedPages(pdfDoc, pageMode);
  const blob = new Blob([pdfBytes], { type: "application/pdf" });
  const url = URL.createObjectURL(blob);

  preview.src = url;
  preview.hidden = false;
  emptyPreview.hidden = true;

  downloadArea.innerHTML = "";

  const link = document.createElement("a");
  link.href = url;

  const langSuffix = isEs ? "-es" : "";

  const fileName =
    pageMode === "page1"
      ? `pokemon-team-list-pagina-1${langSuffix}.pdf`
      : pageMode === "page2"
        ? `pokemon-team-list-pagina-2${langSuffix}.pdf`
        : `pokemon-team-list-preenchida${langSuffix}.pdf`;

  link.download = fileName;
  link.className = "download-button";
  link.textContent = "⬇️ Baixar PDF";

  downloadArea.appendChild(link);

  const pageMessage =
    pageMode === "page1"
      ? "Página 1 gerada com sucesso."
      : pageMode === "page2"
        ? "Página 2 gerada com sucesso."
        : "Ambas as páginas foram geradas com sucesso.";

  const langLabel = isEs ? "Espanhol" : "Inglês";
  setStatus(
    `${team.length} Pokémon preenchido(s) no idioma ${langLabel}, com atributos finais calculados. ${pageMessage}`,
    "success",
  );
}


function setupInfoTooltips() {
  document.querySelectorAll(".info-button").forEach((button) => {
    button.addEventListener("click", (event) => {
      event.stopPropagation();

      const wrapper = button.closest(".info-wrapper");

      document.querySelectorAll(".info-wrapper.open").forEach((item) => {
        if (item !== wrapper) {
          item.classList.remove("open");
        }
      });

      wrapper.classList.toggle("open");
    });
  });

  document.addEventListener("click", () => {
    document.querySelectorAll(".info-wrapper.open").forEach((item) => {
      item.classList.remove("open");
    });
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

if (pdfLanguageEl) {
  pdfLanguageEl.addEventListener("change", (event) => {
    updateTeamTemplate(event.target.value);
  });
}

if (insertTemplateBtn) {
  insertTemplateBtn.addEventListener("click", () => {
    const teamInput = document.getElementById("teamText");
    if (!teamInput) return;

    const selectedLang = pdfLanguageEl ? pdfLanguageEl.value : "en";
    teamInput.value = TEAM_TEMPLATES[selectedLang] || TEAM_TEMPLATES.en;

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


loadEmbeddedPdf();
updateAgeDivision();
updateTeamTemplate();