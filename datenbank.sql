create table public.bewerbungen (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  status text not null default 'Neu' check (status in ('Neu','Offen','Angenommen','Abgelehnt','Archiviert')),
  roblox text not null check (char_length(roblox) <= 40),
  discord text not null check (char_length(discord) <= 40),
  alter_jahre int not null check (alter_jahre between 10 and 99),
  land text not null check (char_length(land) <= 60),
  rang text not null check (rang in ('Moderator','Supporter','Teamleitung')),
  dauer text not null check (char_length(dauer) <= 60),
  stunden int not null check (stunden between 1 and 100),
  erfahrung text not null check (char_length(erfahrung) <= 1500),
  motivation text not null check (char_length(motivation) <= 1500),
  szenario text not null check (char_length(szenario) <= 1500),
  warum text not null check (char_length(warum) <= 1500)
);
-- nur eine offene Bewerbung pro Discord-Name
create unique index eine_offene on public.bewerbungen (lower(discord)) where status in ('Neu','Offen');

-- Wer darf Bewerbungen lesen?
create table public.admins (user_id uuid primary key references auth.users on delete cascade);
alter table public.admins enable row level security;
create policy "eigenen Eintrag sehen" on public.admins for select to authenticated using (user_id = auth.uid());

alter table public.bewerbungen enable row level security;
grant insert on public.bewerbungen to anon, authenticated;
grant select, update on public.bewerbungen to authenticated;
grant select on public.admins to authenticated;

create policy "jeder darf sich bewerben" on public.bewerbungen for insert to anon, authenticated with check (status = 'Neu');
create policy "admins lesen" on public.bewerbungen for select to authenticated using (exists (select 1 from public.admins where user_id = auth.uid()));
create policy "admins bearbeiten" on public.bewerbungen for update to authenticated using (exists (select 1 from public.admins where user_id = auth.uid()));

-- DANACH: unter Authentication > Users deinen Account anlegen, dann mit deiner E-Mail ausführen:
-- insert into public.admins select id from auth.users where email = 'DEINE@EMAIL.de';

create table public.bewerbungen (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  status text not null default 'Neu' check (status in ('Neu','Offen','Angenommen','Abgelehnt','Archiviert')),
  roblox text not null check (char_length(roblox) <= 40),
  discord text not null check (char_length(discord) <= 40),
  alter_jahre int not null check (alter_jahre between 10 and 99),
  land text not null check (char_length(land) <= 60),
  rang text not null check (rang in ('Moderator','Supporter','Teamleitung')),
  dauer text not null check (char_length(dauer) <= 60),
  stunden int not null check (stunden between 1 and 100),
  erfahrung text not null check (char_length(erfahrung) <= 1500),
  motivation text not null check (char_length(motivation) <= 1500),
  szenario text not null check (char_length(szenario) <= 1500),
  warum text not null check (char_length(warum) <= 1500)
);
-- nur eine offene Bewerbung pro Discord-Name
create unique index eine_offene on public.bewerbungen (lower(discord)) where status in ('Neu','Offen');

-- Wer darf Bewerbungen lesen?
create table public.admins (user_id uuid primary key references auth.users on delete cascade);
alter table public.admins enable row level security;
create policy "eigenen Eintrag sehen" on public.admins for select to authenticated using (user_id = auth.uid());

alter table public.bewerbungen enable row level security;
grant insert on public.bewerbungen to anon, authenticated;
grant select, update on public.bewerbungen to authenticated;
grant select on public.admins to authenticated;

create policy "jeder darf sich bewerben" on public.bewerbungen for insert to anon, authenticated with check (status = 'Neu');
create policy "admins lesen" on public.bewerbungen for select to authenticated using (exists (select 1 from public.admins where user_id = auth.uid()));
create policy "admins bearbeiten" on public.bewerbungen for update to authenticated using (exists (select 1 from public.admins where user_id = auth.uid()));

-- Zusatzfragen und eigene Ränge (auch einzeln ausführbar)
alter table public.bewerbungen add column if not exists extra jsonb not null default '{}' check (pg_column_size(extra) < 12000);
alter table public.bewerbungen drop constraint if exists bewerbungen_rang_check;
alter table public.bewerbungen add constraint bewerbungen_rang_check check (char_length(rang) <= 40);

-- DANACH: unter Authentication > Users deinen Account anlegen, dann mit deiner E-Mail ausführen:
-- insert into public.admins select id from auth.users where email = 'DEINE@EMAIL.de';
