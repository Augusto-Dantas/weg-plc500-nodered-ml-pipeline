# Demonstração SCADA genérica

Este diretório contém uma interface SCADA estática para demonstração. Os dados
são gerados no navegador e não representam equipamentos reais.

## Executar

Na raiz do repositório:

```bash
python -m http.server 8080
```

Abra `http://localhost:8080/demo-scada/`.

## Recursos

- Painel operacional responsivo.
- Indicadores de produção, temperatura e pressão.
- Esquema visual de processo.
- Controle simulado de bomba e válvula.
- Tendências atualizadas no navegador.
- Lista e reconhecimento de alarmes.
