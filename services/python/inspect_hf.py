from pathlib import Path

import pandas as pd
import requests

BASE = "https://huggingface.co/datasets/eatpizzanot/soccer-dataset/resolve/main"
FILES = ["fixtures.parquet", "odds.parquet", "leagues.parquet", "teams.parquet", "data_dictionary.md"]
MAX_MB = 400
OUT = Path(__file__).parent / "hfdata"
OUT.mkdir(exist_ok=True)

pd.set_option("display.width", 220)
pd.set_option("display.max_columns", 40)

for name in FILES:
    url = f"{BASE}/{name}"
    print("=" * 70)
    print(name)
    try:
        r = requests.get(url, stream=True, timeout=60)
    except requests.RequestException as e:
        print(f"  error de red: {e.__class__.__name__}: {e}")
        continue
    if r.status_code != 200:
        print(f"  HTTP {r.status_code} (el archivo puede no existir con ese nombre)")
        continue

    size = int(r.headers.get("content-length", 0))
    print(f"  tamaño: {size / 1e6:.1f} MB")
    if size > MAX_MB * 1e6:
        print(f"  se omite: pesa más de {MAX_MB} MB")
        continue

    path = OUT / name
    with open(path, "wb") as f:
        for chunk in r.iter_content(chunk_size=1 << 20):
            f.write(chunk)

    if name.endswith(".parquet"):
        df = pd.read_parquet(path)
        print(f"  filas: {len(df)}  columnas: {len(df.columns)}")
        print("  columnas:", list(df.columns))
        print(df.head(3).to_string())
    else:
        print(path.read_text(encoding="utf-8", errors="replace")[:3000])