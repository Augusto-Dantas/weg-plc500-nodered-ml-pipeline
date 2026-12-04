#!/usr/bin/env bash
set -Eeuo pipefail

REPO_URL="${REPO_URL:-https://github.com/Augusto-Dantas/weg-plc500-nodered-ml-pipeline.git}"
INSTALL_DIR="${SCADA_DIR:-${HOME}/weg-plc500-nodered-ml-pipeline}"
BRANCH="${SCADA_BRANCH:-main}"
FUXA_URL="${FUXA_URL:-http://localhost:1881}"

log()  { printf '\033[1;32m[SCADA]\033[0m %s\n' "$*"; }
warn() { printf '\033[1;33m[AVISO]\033[0m %s\n' "$*" >&2; }
fail() { printf '\033[1;31m[ERRO]\033[0m %s\n' "$*" >&2; exit 1; }

usage() {
  cat <<EOF
Uso: $(basename "$0") [opção]

Baixa/atualiza e inicia o sistema SCADA simulado com Docker Compose.

Opções:
  --start       Baixa/atualiza e inicia o stack (padrão)
  --status      Mostra o estado dos containers
  --logs        Mostra os logs do simulador que alimenta a IHM
  --down        Para os containers sem apagar os volumes
  --reset       Para os containers e apaga os volumes persistidos
  --no-update   Não faz git pull quando o diretório já existir
  -h, --help    Mostra esta ajuda

Variáveis opcionais:
  SCADA_DIR=/caminho     Diretório de instalação
  SCADA_BRANCH=main      Branch a utilizar
  REPO_URL=...            URL alternativa do repositório
EOF
}

USE_SUDO=""
if docker info >/dev/null 2>&1; then
  USE_SUDO=""
elif command -v sudo >/dev/null 2>&1 && sudo -n docker info >/dev/null 2>&1; then
  USE_SUDO="sudo"
else
  fail "Docker não está acessível. Instale/inicie o Docker ou conceda acesso ao socket /var/run/docker.sock."
fi

compose() {
  # shellcheck disable=SC2086
  $USE_SUDO docker compose --profile sim --profile scada "$@"
}

docker_cmd() {
  # shellcheck disable=SC2086
  $USE_SUDO docker "$@"
}

wait_for_url() {
  local url="$1"
  local attempts="${2:-60}"
  local i
  command -v curl >/dev/null 2>&1 || return 0
  for ((i = 1; i <= attempts; i++)); do
    if curl -fsS --max-time 3 "$url" >/dev/null 2>&1; then
      return 0
    fi
    sleep 2
  done
  return 1
}

ACTION="start"
NO_UPDATE=0
while (($#)); do
  case "$1" in
    --start) ACTION="start" ;;
    --status) ACTION="status" ;;
    --logs) ACTION="logs" ;;
    --down) ACTION="down" ;;
    --reset) ACTION="reset" ;;
    --no-update) NO_UPDATE=1 ;;
    -h|--help) usage; exit 0 ;;
    *) fail "Opção desconhecida: $1. Use --help." ;;
  esac
  shift
done

if [[ "$ACTION" != "start" ]]; then
  [[ -d "$INSTALL_DIR" ]] || fail "Diretório não encontrado: $INSTALL_DIR"
  cd "$INSTALL_DIR"
  case "$ACTION" in
    status)
      compose ps
      ;;
    logs)
      compose logs -f --tail=100 scada-simulator
      ;;
    down)
      compose down
      ;;
    reset)
      warn "Removendo volumes PostgreSQL/FUXA/Node-RED. Os dados persistidos serão apagados."
      compose down -v
      ;;
  esac
  exit 0
fi

if [[ ! -d "$INSTALL_DIR/.git" ]]; then
  log "Baixando o projeto em: $INSTALL_DIR"
  mkdir -p "$(dirname "$INSTALL_DIR")"
  git clone --branch "$BRANCH" "$REPO_URL" "$INSTALL_DIR"
elif ((NO_UPDATE == 0)); then
  log "Atualizando o repositório existente"
  git -C "$INSTALL_DIR" fetch origin "$BRANCH"
  git -C "$INSTALL_DIR" checkout "$BRANCH"
  git -C "$INSTALL_DIR" pull --ff-only origin "$BRANCH" || \
    warn "Não foi possível fazer pull fast-forward; usando a cópia local."
else
  log "Usando a cópia local sem atualizar"
fi

cd "$INSTALL_DIR"

if [[ ! -f docker-compose.yml ]]; then
  fail "docker-compose.yml não encontrado em $INSTALL_DIR"
fi

log "Iniciando PostgreSQL, FastAPI, Node-RED, simulador PLC500 e FUXA"
compose up -d --build

log "Estado dos serviços:"
compose ps

log "Aguardando a interface FUXA responder em $FUXA_URL"
if wait_for_url "$FUXA_URL" 60; then
  log "SCADA disponível em: $FUXA_URL"
else
  warn "FUXA ainda não respondeu. Consulte os logs com:"
  printf '  %q --logs\n' "$0"
fi

cat <<EOF

Sistema iniciado.

IHM FUXA/SCADA: $FUXA_URL
Node-RED:       http://localhost:1880
API ML:         http://localhost:8000/health
Simulador PLC:  http://localhost:8001/health

Comandos úteis:
  $0 --status
  $0 --logs
  $0 --down
  $0 --reset       # apaga também os volumes persistidos
EOF
