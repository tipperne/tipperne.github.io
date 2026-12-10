const innhold = document.querySelector("#innhold");
const faner = [...document.querySelectorAll(".faner button")];
let sesonger, valgt, visTabell = false;

function lagTabell(overskrifter, rader, beholder = innhold) {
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
  beholder.replaceChildren(tabell);
  return tabell;
}

function felt(klasse, tekst) {
  const element = document.createElement("span");
  element.className = klasse;
  element.textContent = tekst;
  return element;
}

function visResultater(data) {
  const liste = document.createElement("div");
  liste.className = "resultater";
  const aapne = new Set([...innhold.querySelectorAll("details[open]")].map(rad => rad.dataset.navn));
  for (const r of data.resultater) {
    const rad = document.createElement("details");
    rad.dataset.navn = r.navn;
    rad.open = aapne.has(r.navn);
    const sammendrag = document.createElement("summary");
    const person = felt("person", "");
    person.append(felt("navn", r.navn), felt("poeng", r.eksakte + " eksakte treff · " + r.poeng + " poeng"));
    const treff = felt("treff", r.prosent.toLocaleString("nb-NO", {maximumFractionDigits: 1}) + " %");
    treff.append(felt("etikett", "Treffsikkerhet"));
    sammendrag.append(felt("plass", r.plass + "."), person, treff);
    const tips = document.createElement("div");
    tips.className = "tabellfelt";
    const rader = (r.lag || []).map((lag, i) => {
      const tippet = i + 1;
      const faktisk = data.tabell.indexOf(lag) + 1;
      return [tippet, lag, faktisk, Math.abs(tippet - faktisk)];
    });
    const tabell = lagTabell(["Tippet plass", "Lag", "Faktisk plass", "Avvikspoeng"], rader, tips);
    tabell.setAttribute("aria-label", "Tabelltipset til " + r.navn);
    rad.append(sammendrag, tips);
    liste.append(rad);
  }
  innhold.replaceChildren(liste);
}

function vis() {
  const data = sesonger[valgt];
  document.querySelector("#oppdatering").hidden = valgt !== "2026";
  tid.textContent = data.kontrollert ? "Sist oppdatert " + format.format(new Date(data.kontrollert)) + " (norsk tid)" : "";
  knapp.disabled = !config || opptatt || Date.now() >= frist;
  for (const knapp of document.querySelectorAll("#sesong button"))
    knapp.setAttribute("aria-pressed", knapp.textContent === valgt);
  faner.forEach((knapp, i) => knapp.setAttribute("aria-pressed", Boolean(i) === visTabell));
  if (visTabell && data.statistikk)
    lagTabell(["Plass", "Lag", "Spilt", "V", "U", "T", "+", "−", "+/−", "Poeng"],
      data.tabell.map((lag, i) => [i + 1, lag, ...data.statistikk[i]]));
  else if (visTabell && data.tabell.length)
    lagTabell(["Plass", "Lag"], data.tabell.map((lag, i) => [i + 1, lag]));
  else if (!visTabell && data.resultater.length)
    visResultater(data);
  else innhold.textContent = visTabell ? "Serietabellen er ikke lagt inn ennå."
    : data.antall ? "Tipsene er registrert. Resultatene beregnes når serietabellen er lagt inn." : "Ingen tabelltips er registrert ennå.";
}

const knapp = document.querySelector("#oppdater");
const tid = document.querySelector("#tid");
const melding = document.querySelector("#melding");
const frist = Date.parse("2026-12-13T20:00:00+01:00");
const format = new Intl.DateTimeFormat("nb-NO", {
  dateStyle: "long", timeStyle: "medium", timeZone: "Europe/Oslo"
});
let config, opptatt = false;

async function api(sti, method = "GET") {
  const svar = await fetch(config.url + "/rest/v1/" + sti, {
    method, headers: {apikey: config.anon_key}, cache: "no-store"
  });
  if (!svar.ok) throw new Error();
  return svar;
}

async function lesTabell() {
  const svar = await api("tipperne_sesonger?aar=eq.2026&select=tabell,tips,kontrollert,statistikk");
  const [rad] = await svar.json();
  const plass = new Map(rad.tabell.map((lag, i) => [lag, i]));
  const resultater = rad.tips.map(({navn, lag}) => {
    const avvik = lag.map((lagNavn, i) => Math.abs(plass.get(lagNavn) - i));
    const poeng = avvik.reduce((sum, verdi) => sum + verdi, 0);
    return {navn, lag, poeng, eksakte: avvik.filter(verdi => verdi === 0).length,
      prosent: 100 * (1 - poeng / 128)};
  }).sort((a, b) => a.poeng - b.poeng);
  resultater.forEach((r, i) => {
    r.plass = i && r.poeng === resultater[i - 1].poeng ? resultater[i - 1].plass : i + 1;
  });
  sesonger["2026"] = {...rad, antall: rad.tips.length, resultater};
  vis();
}

knapp.onclick = async () => {
  opptatt = true;
  knapp.disabled = true;
  melding.textContent = "Henter tabellen …";
  try {
    await api("rpc/oppdater_tabell", "POST");
    await lesTabell();
    melding.textContent = "Tabellen er à jour.";
  } catch {
    melding.textContent = "Oppdateringen mislyktes. Prøv igjen.";
  } finally {
    opptatt = false;
    vis();
  }
};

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
  try {
    config = await (await fetch("supabase-public.json")).json();
    await lesTabell();
  } catch {
    melding.textContent = "Viser sist publiserte tabell.";
    vis();
  }
  const tilFrist = frist - Date.now();
  if (tilFrist > 0 && tilFrist < 2147483647) setTimeout(vis, tilFrist + 1);
}
start().catch(() => { innhold.textContent = "Kunne ikke laste sesongdata. Prøv å laste siden på nytt."; });
