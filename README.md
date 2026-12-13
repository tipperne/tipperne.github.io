# Tipperne

Oppdater raden for 2026 i Supabase-tabellen `public.tipperne_sesonger`. Feltet `tabell` inneholder de 16 lagnavnene i faktisk tabellrekkefølge. Hvert element i `tips` har feltene `navn` og `lag`, der `lag` er de samme 16 navnene i tippet rekkefølge. Tom faktisk tabell er tillatt mens tips samles inn.

Kjør `python3 build.py` og deretter `python3 -m http.server 8000 --directory dist` for lokal visning. Åpne http://localhost:8000.

Velg GitHub Actions under Settings → Pages → Source i repoet. Ved push til main validerer byggesteget dataene og publiserer siden til https://tipperne.github.io. Siden leser gjeldende tabell og tips fra Supabase ved åpning. Oppdater-knappen henter tabellen fra Eliteserien. Siste henting er planlagt 13. desember 2026 kl. 20.00 norsk tid i Supabase Cron. Databaseoppsettet ligger i `database/tabell.sql`.


Den arkiverte 2026-tabellen og tipsene ved siste synkronisering ligger i data/2026.json. Supabase er datakilden for publisering.
