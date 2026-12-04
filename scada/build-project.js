const fs = require("fs");

const sourcePath = process.argv[2];
const targetUrl = process.argv[3] || "http://127.0.0.1:1881";

if (!sourcePath) {
  console.error("Usage: node scada/build-project.js <project.demo.fuxap> [fuxa-url]");
  process.exit(1);
}

const project = JSON.parse(
  fs.readFileSync(sourcePath, "utf8").replace(/^\uFEFF/, "")
);

const numberTag = (name, init) => ({
  id: name,
  name,
  type: "number",
  init
});

const boolTag = (name, init = false) => ({
  id: name,
  name,
  type: "boolean",
  init
});

project.name = "Linha de Produção - Alta Disponibilidade";
project.devices = {
  "Linha Simulada": {
    id: "linha-producao-ha",
    name: "Linha Simulada",
    type: "FuxaServer",
    enabled: true,
    property: {},
    tags: {
      "Byte 1": numberTag("Byte 1", 92),
      "Byte 2": numberTag("Byte 2", 480),
      "Byte 3": numberTag("Byte 3", 68),
      "Byte 4": numberTag("Byte 4", 48),
      "Byte 5": numberTag("Byte 5", 0),
      "Int 1": numberTag("Int 1", 18),
      "Int 2": numberTag("Int 2", 21),
      "Int 3": numberTag("Int 3", 16),
      "Int 4": numberTag("Int 4", 24),
      "Int 5": numberTag("Int 5", 12),
      "Word 1": numberTag("Word 1", 1180),
      "Word 2": numberTag("Word 2", 8450),
      "Word 3": numberTag("Word 3", 42),
      "Word 4": numberTag("Word 4", 99),
      "Word 5": numberTag("Word 5", 3),
      "DWord 1": numberTag("DWord 1", 125000),
      "Real 1": numberTag("Real 1", 2.5),
      "Bit 0.0": boolTag("Bit 0.0", true),
      "Bit 0.1": boolTag("Bit 0.1", true),
      "Bit 0.5": boolTag("Bit 0.5", true)
    }
  }
};

const labels = {
  "Byte 1": "OEE",
  "Byte 2": "Produção/h",
  "Byte 3": "Temperatura",
  "Byte 4": "Pressão",
  "Byte 5": "Alarmes",
  "Int 1": "Corrente M1",
  "Int 2": "Corrente M2",
  "Int 3": "Corrente M3",
  "Int 4": "Corrente M4",
  "Int 5": "Corrente M5",
  "Word 1": "Velocidade",
  "Word 2": "Boas peças",
  "Word 3": "Refugos",
  "Word 4": "Disponibilidade",
  "Word 5": "Trocas",
  "DWord 1": "Contador",
  "Real 1": "Ciclo",
  "Bit 0.0": "Linha",
  "Bit 0.1": "Redundância",
  "Bit 0.5": "Qualidade"
};

const viewNames = {
  DashboardView: "Visão Geral",
  MainView: "Linha de Produção",
  PlantView: "Processo"
};

// Classic industrial SCADA palette: dark mimic panel, high-contrast status
// colors and restrained green/amber/red indicators. This changes presentation
// only; tag bindings and safety logic remain untouched.
function applyClassicScadaTheme(project) {
  const view = (project.hmi?.views || []).find((item) => item.name === "Visão Geral");
  if (!view) return;

  view.profile = { ...view.profile, bkcolor: "#0b1217ff" };
  view.svgcontent = (view.svgcontent || "")
    .replaceAll("#f5f5f5ff", "#18252cff")
    .replaceAll("#f1f1f1ff", "#1c2b32ff")
    .replaceAll("#e7e7e7ff", "#1d2d34ff")
    .replaceAll("#dededeff", "#263b43ff")
    .replaceAll("#bfbfbf", "#38515aff")
    .replaceAll("#ffffff", "#d8ebe7")
    .replaceAll("#000000", "#a9c2c2")
    .replaceAll("#3f3f3f", "#c1d3d0")
    .replaceAll("#76a9ff", "#4bd39a")
    .replaceAll("#4484ef", "#4bd39a")
    .replaceAll("#00b050", "#4bd39a")
    .replaceAll("#0ac97d", "#4bd39a")
    .replaceAll("#ffd04a", "#f3c45d")
    .replaceAll("#ef0909", "#e65d65");
}

for (const view of project.hmi?.views || []) {
  if (viewNames[view.name]) view.name = viewNames[view.name];

  for (const item of Object.values(view.items || {})) {
    if (item.property?.variable && labels[item.property.variable]) {
      item.name = labels[item.property.variable];
    }
    if (
      item.property?.variableId?.startsWith("SPS^~^") ||
      item.property?.variableId?.startsWith("Linha Simulada^~^")
    ) {
      item.property.variableSrc = "Linha Simulada";
      // FUXA resolves the tag ID through variableSrc. The variableId must
      // remain the simple tag ID (for example, "Byte 3"), not a composite
      // "device^~^tag" identifier.
      item.property.variableId = item.property.variable;
    }
  }
}

applyClassicScadaTheme(project);

async function main() {
  try {
    fs.writeFileSync(
      require("path").join(__dirname, "project.production.json"),
      JSON.stringify(project)
    );
  } catch {
    // Read-only mounts (for example, scada-init in Docker) cannot cache the project.
  }

  const response = await fetch(`${targetUrl}/api/project`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(project)
  });

  if (!response.ok) {
    throw new Error(`FUXA project import failed: ${response.status}`);
  }

  console.log("FUXA production project installed");
}

main().catch((error) => {
  console.error(error.message);
  process.exit(1);
});
