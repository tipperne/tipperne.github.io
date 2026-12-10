# Tipperne

Oppdater raden for 2026 i Supabase-tabellen `public.tipperne_sesonger`. Feltet `tabell` inneholder de 16 lagnavnene i faktisk tabellrekkefølge. Hvert element i `tips` har feltene `navn` og `lag`, der `lag` er de samme 16 navnene i tippet rekkefølge. Tom faktisk tabell er tillatt mens tips samles inn.

Kjør `python3 build.py` og deretter `python3 -m http.server 8000 --directory dist` for lokal visning. Åpne http://localhost:8000.

Velg GitHub Actions under Settings → Pages → Source i repoet. Ved push til main validerer byggesteget dataene og publiserer siden til https://tipperne.github.io. Etter endringer i Supabase velger du Actions → Publiser Tipperne → Run workflow for å oppdatere siden.
