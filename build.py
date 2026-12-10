"""Bygg nettstedet og beregn resultatlisten fra sesongfilene."""
import json
from hashlib import sha256
from urllib.request import Request, urlopen
from pathlib import Path
from shutil import copyfile, copytree

ROOT = Path(__file__).resolve().parent


def sjekk_lag(lag):
    if not isinstance(lag, list) or len(lag) != 16 or not all(
        isinstance(navn, str) and navn and navn == navn.strip() for navn in lag
    ) or len(set(lag)) != 16:
        raise ValueError("Oppgi 16 forskjellige lagnavn i plasseringsrekkefølge.")


def beregn(data):
    tabell, tips = data["tabell"], data["tips"]
    if tabell != []:
        sjekk_lag(tabell)
    lagsett = set(tabell)
    plass = {lag: i for i, lag in enumerate(tabell)}
    resultater = []
    for deltaker in tips:
        lag, navn = deltaker["lag"], deltaker["navn"]
        sjekk_lag(lag)
        if not isinstance(navn, str) or not navn.strip():
            raise ValueError("Tipperen mangler navn.")
        if lagsett and set(lag) != lagsett:
            raise ValueError(f"Laglisten for {navn} avviker fra de øvrige.")
        lagsett = set(lag)
        if tabell:
            avvik = [abs(i - plass[l]) for i, l in enumerate(lag)]
            poeng = sum(avvik)
            resultater.append(dict(navn=navn, lag=lag, poeng=poeng, eksakte=avvik.count(0),
                                   prosent=100 * (1 - poeng / 128)))
    resultater.sort(key=lambda rad: rad["poeng"])
    for i, rad in enumerate(resultater):
        rad["plass"] = i + 1 if i == 0 or rad["poeng"] != resultater[i-1]["poeng"] else resultater[i-1]["plass"]
    return dict(tabell=tabell, statistikk=data.get("statistikk"), kontrollert=data.get("kontrollert"), antall=len(tips), resultater=resultater)


if __name__ == "__main__":
    config = json.loads((ROOT / "supabase-public.json").read_text())
    request = Request(config["url"] + "/rest/v1/tipperne_sesonger?select=aar,tabell,tips,statistikk,kontrollert",
                      headers={"apikey": config["anon_key"], "User-Agent": "Tipperne"})
    with urlopen(request, timeout=30) as response:
        sesonger = {str(row["aar"]): beregn(row) for row in json.load(response)}
    ut = ROOT / "dist"
    ut.mkdir(exist_ok=True)
    for fil in ("supabase-public.json", "stil.css", "app.js", "eliteserien_logo-D4HiY-iV.png"):
        copyfile(ROOT / fil, ut / fil)
    copytree(ROOT / "fonts", ut / "fonts", dirs_exist_ok=True)
    html = (ROOT / "index.html").read_text()
    for fil in ("app.js", "stil.css"):
        versjon = sha256((ut / fil).read_bytes()).hexdigest()[:12]
        html = html.replace(f'"{fil}"', f'"{fil}?v={versjon}"')
    (ut / "index.html").write_text(html)
    (ut / "sesonger.json").write_text(json.dumps(sesonger, ensure_ascii=False))
