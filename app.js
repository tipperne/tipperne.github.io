const innhold = document.querySelector("#innhold");
const faner = [...document.querySelectorAll(".faner button")];
let sesonger, valgt, visTabell = false;

function lagTabell(overskrifter, rader) {
  const tabell = document.createElement("table");
  const topp = tabell.createTHead().insertRow();
  for (const tekst of overskrifter) {
    const celle = document.createElement("th");
    celle.scope = "col";
    celle.textContent = tekst;
    topp.append(celle);
  }
  const kropp = tabell.createTBody();
  for (const verdier of rader) {
    const rad = kropp.insertRow();
    for (const verdi of verdier) rad.insertCell().textContent = verdi;
  }
  innhold.replaceChildren(tabell);
}

function vis() {
  const data = sesonger[valgt];
  for (const knapp of document.querySelectorAll("#sesong button"))
    knapp.setAttribute("aria-pressed", knapp.textContent === valgt);
  faner.forEach((knapp, i) => knapp.setAttribute("aria-pressed", Boolean(i) === visTabell));
  if (visTabell && data.tabell.length)
    lagTabell(["Plass", "Lag"], data.tabell.map((lag, i) => [i + 1, lag]));
  else if (!visTabell && data.resultater.length)
    lagTabell(["Plass", "Tipper", "Treffsikkerhet", "Eksakte treff", "Poeng"],
      data.resultater.map(r => [r.plass, r.navn, r.prosent.toLocaleString("nb-NO", {maximumFractionDigits: 1}) + " %", r.eksakte, r.poeng]));
  else innhold.textContent = visTabell ? "Serietabellen er ikke lagt inn ennå."
    : data.antall ? "Tipsene er registrert. Resultatene beregnes når serietabellen er lagt inn." : "Ingen tabelltips er registrert ennå.";
}

async function start() {
  const svar = await fetch("sesonger.json");
  if (!svar.ok) throw new Error();
  sesonger = await svar.json();
  const aar = Object.keys(sesonger).sort().reverse();
  valgt = aar[0];
  for (const sesong of aar) {
    const knapp = document.createElement("button");
    knapp.textContent = sesong;
    knapp.onclick = () => { valgt = sesong; vis(); };
    document.querySelector("#sesong").append(knapp);
  }
  faner.forEach((knapp, i) => knapp.onclick = () => { visTabell = Boolean(i); vis(); });
  vis();
}
start().catch(() => { innhold.textContent = "Kunne ikke laste sesongdata. Prøv å laste siden på nytt."; });
