# SCADA open source com FUXA

Este projeto usa o **FUXA** como alternativa SCADA/HMI open source ao
WEGnology. O FUXA oferece editor web, visualização em tempo real, alarmes,
tendências e conectores industriais como Modbus TCP.

## Iniciar

```bash
make compose-scada
```

Abra `http://localhost:1881`.

O serviço `scada-init` importa automaticamente `scada/project.production.json`
depois que o healthcheck do FUXA passa. Os dados persistem em volumes Docker
separados para projeto, banco, logs e imagens.

### Visual clássico de sala de controle

O provisionamento aplica automaticamente à tela **Visão Geral** um tema
clássico inspirado em SCADAs Java legadas: fundo escuro, painéis de alto
contraste, sinótico de processo, LEDs verde/âmbar/vermelho, alarmes destacados
e tipografia compacta. O tema altera somente a apresentação da HMI; os
intertravamentos continuam implementados no PLC500/gêmeo digital.

## Conexão com o simulador

Crie um dispositivo Modbus TCP no FUXA com:

| Configuração | Valor |
|---|---|
| Host | `plc-simulator` |
| Porta | `502` |
| Unit ID | `1` |
| Leitura DI | FC02, endereço `0`, quantidade `6` |
| Leitura IR | FC04, endereço `0`, quantidade `8` |
| Holding registers | FC03, endereço `0`, quantidade `4` |

Mapeamento principal:

| Tag | Função | Endereço | Uso |
|---|---|---|---|
| DI0..DI3 | FC02 | `0..3` | Presença, nível, sobretemperatura, emergência |
| FLAGS | FC02 | `4..5` | Emergência travada e watchdog |
| CONTADORES | FC04 | `0..3` | Contadores modulares |
| ESTADO_CLP | FC04 | `4` | Estado da máquina |
| MASCARA_DO | FC04 | `5` | Saídas reais |
| ECHO_HEARTBEAT | FC04 | `6` | Eco do heartbeat |
| COD_INTERTRAV | FC04 | `7` | Causa de intertravamento |
| CMDS | FC05 | `0..4` | Motor, válvula, alarme, reset e modo remoto |
| HEARTBEAT | FC06 | `0` | Heartbeat supervisionado |
| TIMEOUT_WD | FC06 | `1` | Timeout watchdog |
| SEVERIDADE_IA | FC06 | `2` | Severidade da análise |
| VERSAO_MAPA | FC06 | `3` | Deve permanecer `100` |

## Telas sugeridas

1. Visão geral com estado, máscara de saídas e alarmes.
2. Processo com DI0..DI3 e DO0..DO3.
3. Tendências de contadores, severidade e intertravamentos.
4. Alarmes com reconhecimento e histórico.
5. Comandos remotos com confirmação de estado real.

## Projeto completo de linha de produção

O perfil `scada` também inicia `scada-simulator`, que alimenta tags locais
simulados de uma linha de alta disponibilidade:

- disponibilidade e OEE;
- produção por hora e peças boas;
- correntes dos motores;
- temperatura e pressão;
- velocidade da linha e tempo de ciclo;
- estado da redundância e qualidade;
- contadores, refugos e trocas.

## Segurança

O FUXA é uma interface de demonstração e supervisão. Comandos físicos devem
ser protegidos por autenticação, autorização por perfil e intertravamentos no
PLC. Não use o projeto como controlador de segurança.
