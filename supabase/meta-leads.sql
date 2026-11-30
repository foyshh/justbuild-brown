-- Meta lead data for enquiries (30 Nov 2026). Run once in Supabase > SQL editor.
-- Safe to run again. Adds optional columns only; existing enquiries keep working.
--   phone              optional phone from the contact form
--   fbc, fbp           Meta click / browser ids from the visitor's cookies, so a
--                      server-side Lead can be matched to the ad click
--   user_agent, source_url   required by Meta's Conversions API for website events
--   lead_status        Steve's outcome for the lead: new, qualified, won, lost
--   meta_lead_sent_at, meta_status_sent_at   when each was sent to Meta (server side)
-- The public can still only add an enquiry, never read one (policies in setup.sql).

alter table public.enquiries
  add column if not exists phone        text not null default '' check (char_length(phone) <= 30),
  add column if not exists fbc          text not null default '' check (char_length(fbc) <= 500),
  add column if not exists fbp          text not null default '' check (char_length(fbp) <= 200),
  add column if not exists user_agent   text not null default '' check (char_length(user_agent) <= 500),
  add column if not exists source_url   text not null default '' check (char_length(source_url) <= 1000),
  add column if not exists lead_status  text not null default 'new' check (lead_status in ('new', 'qualified', 'won', 'lost')),
  add column if not exists meta_lead_sent_at   timestamptz,
  add column if not exists meta_status_sent_at timestamptz;

-- A new enquiry always starts as 'new' and unsent, whatever the browser sends,
-- so nobody can fake a qualified or won lead from the public form.
create or replace function public.enquiries_reset_meta()
returns trigger language plpgsql as $$
begin
  new.lead_status := 'new';
  new.meta_lead_sent_at := null;
  new.meta_status_sent_at := null;
  return new;
end $$;
drop trigger if exists enquiries_reset_meta on public.enquiries;
create trigger enquiries_reset_meta before insert on public.enquiries
  for each row execute function public.enquiries_reset_meta();

-- PostgREST caches the table shape; reload it so the website sees the new columns at once.
notify pgrst, 'reload schema';
