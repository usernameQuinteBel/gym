-- Stap 12: zelfgekozen accentkleur, gedeeld tussen site en pc-app
alter table public.profiles
  add column if not exists accent_color text check (accent_color is null or char_length(accent_color) <= 20);
select count(*) from public.profiles where accent_color is null;
