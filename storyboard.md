# Storyboard — Fluxo de dados WEG PLC500 + Node-RED + ML

Formato: 16:9, 1920×1080, aproximadamente 24 segundos, animação técnica em estilo SCADA clássico.

| Tempo | Cena | Visual e movimento | Informação principal |
|---|---|---|---|
| 0–3 s | Abertura | Fundo azul-preto de sala de controle; título “Fluxo de dados industrial” e subtítulo “WEG PLC500 + Node-RED + ML”. Um pulso verde percorre uma linha horizontal. | Apresentar o sistema e a direção do fluxo. |
| 3–7 s | Aquisição OT | Bloco “PLC500 / Simulador” à esquerda com LEDs DI0–DI3, DO0–DO3 e ciclo de 10 ms. Pacotes “telemetria” saem em pulsos. | O CLP gera sinais determinísticos e estados de segurança. |
| 7–11 s | Transporte | Bloco “Modbus TCP/IP” no centro; os pacotes passam por registradores FC01/02/03/04/05/06. Um contador 0,5 s aparece como ritmo de polling. | A telemetria e os comandos atravessam o mapa Modbus. |
| 11–15 s | Edge | Bloco “Node-RED” recebe os pacotes, mostra uma janela deslizante de 60 s e ramifica para aquisição, regras e atuação. | Node-RED orquestra aquisição, histórico e controle supervisório. |
| 15–19 s | ML/API | Bloco “FastAPI + ML” com indicadores “z-score”, “IsolationForest” e “severidade”. Um evento muda de NORMAL para ATENÇÃO e depois CRÍTICO; a saída segura é destacada em âmbar. | A análise híbrida detecta anomalias, mas a segurança permanece determinística. |
| 19–22 s | Persistência e SCADA | Pacotes duplicam para “PostgreSQL” e “FUXA / SCADA”. No FUXA, um mini painel escuro mostra tanque, bomba, válvula e alarme. | Dados históricos e supervisão visual recebem o mesmo fluxo. |
| 22–24 s | Fechamento | Todos os blocos permanecem ligados; o pulso retorna ao PLC. Texto: “Observabilidade sem perder o intertravamento”. | Encerrar reforçando o ciclo fechado e a prioridade da segurança OT. |

Paleta: fundo #0b1217, painéis #18252c, verde #4bd39a, âmbar #f3c45d, vermelho #e65d65, texto #d8ebe7. A animação usará tipografia sem serifa disponível no ambiente e manterá todos os rótulos dentro da área segura.