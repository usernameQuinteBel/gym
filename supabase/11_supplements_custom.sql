-- Stap 11: eigen supplementen in plaats van vaste creatine/proteïne.
-- profiles.supplements is de lijst namen; supplement_logs.kind bewaart de naam.

alter table public.profiles
  add column if not exists supplements text[] not null default '{}'
  check (cardinality(supplements) <= 12);

update public.profiles
set supplements = array_remove(array[
  case when creatine_enabled then 'Creatine' end,
  case when protein_enabled then 'Proteïne' end
], null)
where cardinality(supplements) = 0 and (creatine_enabled or protein_enabled);

alter table public.supplement_logs drop constraint if exists supplement_logs_kind_check;
update public.supplement_logs set kind = 'Creatine' where kind = 'creatine';
update public.supplement_logs set kind = 'Proteïne' where kind = 'protein';
alter table public.supplement_logs add constraint supplement_logs_kind_check check (char_length(kind) between 1 and 40);

select id, supplements from public.profiles where cardinality(supplements) > 0;
