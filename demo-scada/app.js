const state = {
  running: true,
  pumpOn: true,
  temperature: 68,
  pressure: 4.8,
  production: 74,
  valve: 65,
  alarmActive: true,
  temperatureHistory: [],
  pressureHistory: []
};

const $ = (selector) => document.querySelector(selector);

function formatTime(date) {
  return new Intl.DateTimeFormat("pt-BR", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit"
  }).format(date);
}

function updateClock() {
  const now = new Date();
  const clock = $("#clock");
  clock.textContent = formatTime(now);
  clock.dateTime = now.toISOString();
}

function setRunning(running) {
  state.running = running;
  const runButton = $("#run-button");
  const processState = $("#process-state");
  const pumpWheel = $("#pump-wheel");
  runButton.textContent = running ? "Execução ligada" : "Execução parada";
  runButton.setAttribute("aria-pressed", String(running));
  processState.textContent = running ? "EXECUÇÃO" : "PARADO";
  processState.classList.toggle("stopped", !running);
  pumpWheel.classList.toggle("running", running && state.pumpOn);
  document.querySelectorAll(".flow").forEach((flow) => {
    flow.style.animationPlayState = running && state.pumpOn ? "running" : "paused";
  });
  $("#connection-time").textContent = running ? "Atualizando agora" : "Simulação pausada";
}

function setPump(on) {
  state.pumpOn = on;
  const toggle = $("#pump-toggle");
  toggle.classList.toggle("active", on);
  toggle.setAttribute("aria-checked", String(on));
  $("#pump-status").textContent = on ? "Ligada" : "Desligada";
  $("#pump-wheel").classList.toggle("running", state.running && on);
  document.querySelectorAll(".flow").forEach((flow) => {
    flow.style.animationPlayState = state.running && on ? "running" : "paused";
  });
}

function updateValues() {
  if (!state.running) return;

  const tempVariation = (Math.random() - 0.5) * 1.6;
  const pressureVariation = (Math.random() - 0.5) * 0.14;
  const productionVariation = (Math.random() - 0.5) * 2;

  state.temperature = Math.max(62, Math.min(74, state.temperature + tempVariation));
  state.pressure = Math.max(4.2, Math.min(5.4, state.pressure + pressureVariation));
  state.production = Math.max(68, Math.min(82, state.production + productionVariation));

  $("#temperature").textContent = state.temperature.toFixed(1);
  $("#reactor-temp").textContent = state.temperature.toFixed(1);
  $("#pressure").textContent = state.pressure.toFixed(1);
  $("#production").textContent = `${Math.round(state.production)}%`;
  $("#tank-level").style.transform = `scaleY(${0.54 + Math.sin(Date.now() / 5000) * 0.08})`;
  $("#vessel-level").style.transform = `scaleY(${0.48 + Math.sin(Date.now() / 7000) * 0.06})`;

  if (state.temperature >= 72) {
    $("#temperature-meta").textContent = "Acima da faixa";
    $("#temperature-meta").className = "kpi-meta warning";
  } else {
    $("#temperature-meta").textContent = "Estável";
    $("#temperature-meta").className = "kpi-meta neutral";
  }

  state.temperatureHistory.push(state.temperature);
  state.pressureHistory.push(state.pressure);
  if (state.temperatureHistory.length > 60) state.temperatureHistory.shift();
  if (state.pressureHistory.length > 60) state.pressureHistory.shift();

  drawTrend();
}

function drawTrend() {
  const canvas = $("#trend-chart");
  const rect = canvas.getBoundingClientRect();
  const dpr = window.devicePixelRatio || 1;
  canvas.width = Math.round(rect.width * dpr);
  canvas.height = Math.round(rect.height * dpr);

  const ctx = canvas.getContext("2d");
  ctx.scale(dpr, dpr);
  ctx.clearRect(0, 0, rect.width, rect.height);

  const pad = { left: 42, right: 16, top: 12, bottom: 28 };
  const chartWidth = rect.width - pad.left - pad.right;
  const chartHeight = rect.height - pad.top - pad.bottom;

  ctx.strokeStyle = "#e2e8f0";
  ctx.fillStyle = "#64748b";
  ctx.font = "11px Segoe UI";
  ctx.textAlign = "right";

  for (let i = 0; i <= 4; i += 1) {
    const y = pad.top + (chartHeight * i) / 4;
    ctx.beginPath();
    ctx.moveTo(pad.left, y);
    ctx.lineTo(rect.width - pad.right, y);
    ctx.stroke();
  }

  ctx.textAlign = "center";
  for (let i = 0; i <= 4; i += 1) {
    const x = pad.left + (chartWidth * i) / 4;
    ctx.fillText(`${60 - i * 15}s`, x, rect.height - 8);
  }

  drawSeries(ctx, state.temperatureHistory, 60, 80, pad, chartWidth, chartHeight, "#334155");
  drawSeries(ctx, state.pressureHistory, 4, 6, pad, chartWidth, chartHeight, "#b45309");
}

function drawSeries(ctx, values, min, max, pad, chartWidth, chartHeight, color) {
  if (values.length < 2) return;
  ctx.beginPath();
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  ctx.lineJoin = "round";

  values.forEach((value, index) => {
    const x = pad.left + (index / 59) * chartWidth;
    const y = pad.top + (1 - (value - min) / (max - min)) * chartHeight;
    if (index === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  });
  ctx.stroke();
}

function acknowledgeAlarms() {
  if (!state.alarmActive) return;
  state.alarmActive = false;
  const alarmRow = $(".alarm-row");
  alarmRow.dataset.active = "false";
  alarmRow.querySelector(".alarm-state").textContent = "Reconhecido";
  $("#alarm-count").textContent = "0";
  $("#alarm-total").textContent = "0 ativos";
  $(".kpi-meta.warning").textContent = "Nenhum crítico";
  $(".kpi-meta.warning").className = "kpi-meta positive";
}

$("#run-button").addEventListener("click", () => setRunning(!state.running));
$("#pump-toggle").addEventListener("click", () => setPump(!state.pumpOn));
$("#valve-control").addEventListener("input", (event) => {
  state.valve = Number(event.target.value);
  $("#valve-status").textContent = `${state.valve}% aberta`;
});
$("#ack-button").addEventListener("click", acknowledgeAlarms);

const menuButton = $("#menu-button");
const mobileNav = $("#mobile-nav");
menuButton.addEventListener("click", () => {
  mobileNav.showModal();
  menuButton.setAttribute("aria-expanded", "true");
});
$("#mobile-close").addEventListener("click", () => mobileNav.close());
mobileNav.addEventListener("close", () => menuButton.setAttribute("aria-expanded", "false"));
mobileNav.querySelectorAll("a").forEach((link) => {
  link.addEventListener("click", () => mobileNav.close());
});

for (let i = 0; i < 60; i += 1) {
  state.temperatureHistory.push(68 + Math.sin(i / 8) * 1.4 + (Math.random() - 0.5) * 0.8);
  state.pressureHistory.push(4.8 + Math.sin(i / 6) * 0.12 + (Math.random() - 0.5) * 0.08);
}

setRunning(true);
setPump(true);
updateClock();
updateValues();
setInterval(updateClock, 1000);
setInterval(updateValues, 2000);
