# backend/scripts/ddos_async_ddos.py
# usage: python ddos_async_ddos.py http://localhost:8080/hello 200 100 30 results/ddos/detail.log
import sys
import asyncio
import aiohttp
import time
from datetime import datetime
from pathlib import Path

URL = sys.argv[1] if len(sys.argv) > 1 else "http://localhost:8888/hello"
TOTAL = int(sys.argv[2]) if len(sys.argv) > 2 else 200   # total requests
CONC = int(sys.argv[3]) if len(sys.argv) > 3 else 100    # concurrency
DELAY = int(sys.argv[4]) if len(sys.argv) > 4 else 30    # seconds duration (ignored; we run TOTAL)
OUTFILE = Path(sys.argv[5]) if len(sys.argv) > 5 else Path("results/ddos/detail.log")
OUTFILE.parent.mkdir(parents=True, exist_ok=True)

sem = asyncio.Semaphore(CONC)

async def fetch(session, idx, out):
    async with sem:
        start = time.time()
        try:
            async with session.get(URL, timeout=30) as r:
                text = await r.text()
                latency = (time.time() - start) * 1000.0
                line = f"{datetime.utcnow().isoformat()} idx={idx} status={r.status} latency_ms={latency:.2f}\n"
                out.write(line)
        except Exception as e:
            latency = (time.time() - start) * 1000.0
            out.write(f"{datetime.utcnow().isoformat()} idx={idx} ERROR latency_ms={latency:.2f} err={repr(e)}\n")

async def run():
    async with aiohttp.ClientSession() as session:
        with OUTFILE.open("a", encoding="utf-8") as out:
            tasks = [asyncio.create_task(fetch(session, i, out)) for i in range(TOTAL)]
            await asyncio.gather(*tasks)

if __name__ == "__main__":
    asyncio.run(run())
    print("Done. Wrote to", OUTFILE)
