begin;
create extension if not exists http with schema extensions;
create extension if not exists pg_cron;
alter table public.tipperne_sesonger
  add column if not exists statistikk jsonb,
  add column if not exists kontrollert timestamptz;
create schema if not exists tipperne_intern;
revoke all on schema tipperne_intern from public;
create or replace function tipperne_intern.hent(slutt boolean default false)
returns void language plpgsql security definer set search_path = '' as $$
declare
  frist constant timestamptz := '2026-12-13 20:00 Europe/Oslo';
  sist timestamptz;
  gamle jsonb;
  svar extensions.http_response;
  treff text[];
  navn jsonb := '[]';
  tall jsonb := '[]';
  pos integer := 0;
begin
  select kontrollert, tabell into strict sist, gamle from public.tipperne_sesonger where aar=2026 for update;
  if slutt then
    if now() < frist or now() >= frist + interval '1 minute' or sist >= frist then return; end if;
  elsif clock_timestamp() >= frist or sist > now() - interval '30 seconds' then return;
  end if;
  svar := extensions.http_get('https://www.eliteserien.no/tabell');
  if svar.status <> 200 then raise exception 'Tabellkilden svarte %', svar.status; end if;
  for treff in select regexp_matches(svar.content,
    '<tr class="table__row">\s*<td>(\d+)</td>\s*<td>\s*<span class="table__typo--full">([^<]+)</span>\s*<span[^>]*>[^<]+</span>\s*</td>\s*<td>(\d+)</td>\s*<td>(\d+)</td>\s*<td>(\d+)</td>\s*<td>(\d+)</td>\s*<td>(\d+)</td>\s*<td>(\d+)</td>\s*<td>(-?\d+)</td>\s*<td>(-?\d+)</td>', 'g')
  loop
    pos := pos + 1;
    if treff[1]::integer <> pos or navn ? treff[2] then raise exception 'Ugyldig plassering'; end if;
    navn := navn || to_jsonb(treff[2]);
    tall := tall || jsonb_build_array(to_jsonb(treff[3:10]::integer[]));
  end loop;
  if pos <> 16 or not navn @> gamle then raise exception 'Ufullstendig eller ukjent lagliste'; end if;
  update public.tipperne_sesonger set tabell=navn, statistikk=tall, kontrollert=clock_timestamp() where aar=2026;
  if slutt then
    perform cron.unschedule(jobid) from cron.job where jobname='tipperne-slutt-2026';
  end if;
end $$;
revoke all on function tipperne_intern.hent(boolean) from public;
create or replace function public.oppdater_tabell() returns void language sql security definer set search_path='' as $$
  select tipperne_intern.hent(false);
$$;
revoke all on function public.oppdater_tabell() from public;
grant execute on function public.oppdater_tabell() to anon,authenticated;
select cron.unschedule(jobid) from cron.job where jobname='tipperne-natt-2026';
select cron.schedule('tipperne-slutt-2026','0 19 13 12 *','select tipperne_intern.hent(true)');
commit;
