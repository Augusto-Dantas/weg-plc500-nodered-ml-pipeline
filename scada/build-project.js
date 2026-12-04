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

for (const view of project.hmi?.views || []) {
  if (viewNames[view.name]) view.name = viewNames[view.name];

  for (const item of Object.values(view.items || {})) {
    if (item.property?.variable && labels[item.property.variable]) {
      item.name = labels[item.property.variable];
    }
    if (item.property?.variableId?.startsWith("SPS^~^")) {
      item.property.variableSrc = "Linha Simulada";
      item.property.variableId =
        `Linha Simulada^~^${item.property.variable}`;
    }
  }
}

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
