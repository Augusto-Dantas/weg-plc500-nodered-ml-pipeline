import json
import math
import os
import time
import urllib.request

FUXA_URL = os.getenv("FUXA_URL", "http://fuxa:1881").rstrip("/")
DEVICE = "Linha Simulada"
START = time.time()


def set_tags(values):
    try:
        # Send the complete snapshot in one request. Sending one HTTP request
        # per tag exceeded FUXA's rate limiter and caused HTTP 429 responses.
        payload = {"tags": [{"id": name, "value": value} for name, value in values.items()]}
        request = urllib.request.Request(
            f"{FUXA_URL}/api/setTagValue",
            data=json.dumps(payload).encode("utf-8"),
            headers={"Content-Type": "application/json"},
            method="POST",
        )
        response = urllib.request.urlopen(request, timeout=3)
        response.read()
    except Exception as exc:
        print(f"FUXA update failed: {exc}", flush=True)


while True:
    elapsed = time.time() - START
    set_tags({
        "Byte 1": round(91.5 + math.sin(elapsed / 18) * 2.2),
        "Byte 2": round(480 + math.sin(elapsed / 10) * 24),
        "Byte 3": round(68 + math.sin(elapsed / 14) * 3),
        "Byte 4": round(48 + math.cos(elapsed / 12) * 3),
        "Byte 5": 1 if round(elapsed) % 95 == 0 else 0,
        "Int 1": round(18 + math.sin(elapsed / 8) * 2),
        "Int 2": round(21 + math.cos(elapsed / 9) * 2),
        "Int 3": round(16 + math.sin(elapsed / 11) * 2),
        "Int 4": round(24 + math.cos(elapsed / 13) * 2),
        "Int 5": round(12 + math.sin(elapsed / 15) * 1),
        "Word 1": round(1180 + math.sin(elapsed / 7) * 35),
        "Word 2": 8450 + round(elapsed * 8),
        "Word 3": 42 + round(math.sin(elapsed / 20) * 3),
        "Word 4": round(98.8 + math.sin(elapsed / 25) * 0.8),
        "Word 5": 3,
        "DWord 1": 125000 + round(elapsed * 8),
        "Real 1": round(2.5 + math.sin(elapsed / 10) * 0.12, 2),
        "Bit 0.0": True,
        "Bit 0.1": True,
        "Bit 0.5": True,
    })
    time.sleep(1)
