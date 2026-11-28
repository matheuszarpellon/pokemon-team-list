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

  line
    .replace(/EVs:/i, "")
    .split("/")
    .forEach((part) => {
      const match = part.trim().match(/^(\d+)\s*(HP|Atk|Def|SpA|SpD|Spe)$/i);

      if (match) {
        statPoints[match[2]] = match[1];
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

  const genderMatch = namePart.match(/\((M|F|♂|♀)\)/i);

  if (genderMatch) {
    pokemon.gender = genderMatch[1];
    namePart = namePart.replace(/\s*\((M|F|♂|♀)\)/i, "");
  }

  pokemon.name = namePart;

  if (firstLine.includes("@")) {
    pokemon.item = firstLine.split("@")[1].trim();
  }

  let moveIndex = 0;

  for (const line of lines.slice(1)) {
    const lower = line.toLowerCase();

    if (lower.startsWith("ability:")) {
      pokemon.ability = line.split(":")[1].trim();
    } else if (lower.startsWith("evs:")) {
      pokemon.statPoints = parseEvs(line);
    } else if (lower.endsWith("nature")) {
      pokemon.nature = line.replace(/nature/i, "").trim();
    } else if (lower.startsWith("shiny:")) {
      pokemon.shiny = line.split(":")[1].trim();
    } else if (line.startsWith("-")) {
      if (moveIndex < 4) {
        pokemon.moves[moveIndex] = line.slice(1).trim();
        moveIndex++;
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


function getPokemonDisplayName(pokemon) {
  let name = pokemon.name;

  if (pokemon.gender) {
    name += ` (${pokemon.gender})`;
  }

  if (/^(yes|true|sim)$/i.test(pokemon.shiny)) {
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

  const team = parseTeam(document.getElementById("teamText").value);

  try {
    for (const pokemon of team) {
      pokemon.base = await getBaseStats(pokemon.name, pokemon.gender);

      pokemon.finalStats = calculateFinalStats(
        pokemon.base,
        pokemon.statPoints,
        pokemon.nature,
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

    text(page1, getPokemonDisplayName(pokemon), coords.name);
    text(page1, pokemon.nature, coords.nature);
    text(page1, pokemon.ability, coords.ability);
    text(page1, pokemon.item, coords.item);

    pokemon.moves.forEach((move, moveIndex) => {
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

    text(page2, getPokemonDisplayName(pokemon), [
      x + pokemonOffset2.name[0],
      y(top + pokemonOffset2.name[1]),
    ]);

    text(page2, pokemon.nature, [
      x + pokemonOffset2.nature[0],
      y(top + pokemonOffset2.nature[1]),
    ]);

    text(page2, pokemon.ability, [
      x + pokemonOffset2.ability[0],
      y(top + pokemonOffset2.ability[1]),
    ]);

    text(page2, pokemon.item, [
      x + pokemonOffset2.item[0],
      y(top + pokemonOffset2.item[1]),
    ]);

    pokemon.moves.forEach((move, moveIndex) => {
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

  const fileName =
    pageMode === "page1"
      ? "pokemon-team-list-pagina-1.pdf"
      : pageMode === "page2"
        ? "pokemon-team-list-pagina-2.pdf"
        : "pokemon-team-list-preenchida.pdf";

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

  setStatus(
    `${team.length} Pokémon preenchido(s), com atributos finais calculados. ${pageMessage}`,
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


generateBtn.addEventListener("click", generatePdf);


document.addEventListener("submit", (event) => {
  event.preventDefault();
});


document.getElementById("currentYear").textContent = new Date().getFullYear();


loadEmbeddedPdf();
updateAgeDivision();