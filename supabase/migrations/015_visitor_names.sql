-- PulseARR migration 015: a name for someone who hasn't signed in, so search can find them (docs/m7-visitors.md section 5).
--
--   visitor_alias(id)   "Calm Otter", from the visitor's random id alone. The same words in the same order as
--                       ADJECTIVES and ANIMALS in src/components/critters.ts, which shows the name and draws the face.
--                       tests/critters.test.ts and tests/db/visitors.test.ts keep the two the same.
--   visitor_list        searching also finds anonymous visitors by that name, and a browser matched to a Stripe
--                       customer by the customer's name or email

create or replace function public.visitor_alias(p_id uuid) returns text
language sql immutable strict parallel safe as $fn$
  select (array[
    'Agile', 'Airy', 'Autumn', 'Bold', 'Bouncy', 'Brave', 'Breezy', 'Bright', 'Bubbly', 'Buoyant', 'Calm', 'Candid', 'Charming', 'Cheerful', 'Chipper', 'Clever',
    'Cloudy', 'Coastal', 'Cosmic', 'Cozy', 'Curious', 'Dapper', 'Daring', 'Dashing', 'Dazzling', 'Dreamy', 'Eager', 'Early', 'Electric', 'Epic', 'Fearless', 'Festive',
    'Fleet', 'Floral', 'Forest', 'Friendly', 'Frosty', 'Funky', 'Gallant', 'Genial', 'Gentle', 'Glad', 'Gleaming', 'Graceful', 'Grand', 'Groovy', 'Handy', 'Happy',
    'Harbor', 'Hearty', 'Heroic', 'Honest', 'Hopeful', 'Humming', 'Inventive', 'Island', 'Jolly', 'Jovial', 'Joyful', 'Keen', 'Kind', 'Lake', 'Lively', 'Lofty',
    'Loyal', 'Lucky', 'Lunar', 'Magic', 'Meadow', 'Mellow', 'Merry', 'Mighty', 'Mindful', 'Misty', 'Musical', 'Neat', 'Nifty', 'Nimble', 'Noble', 'Northern',
    'Ocean', 'Patient', 'Peppy', 'Perky', 'Playful', 'Plucky', 'Poetic', 'Polar', 'Polite', 'Prairie', 'Proud', 'Quick', 'Quiet', 'Radiant', 'Rapid', 'River',
    'Roaming', 'Rustic', 'Savvy', 'Serene', 'Snowy', 'Solar', 'Sparkling', 'Spirited', 'Spring', 'Starry', 'Steady', 'Stellar', 'Stormy', 'Sturdy', 'Summer', 'Sunny',
    'Swift', 'Thoughtful', 'Tidy', 'Tranquil', 'Tropical', 'Trusty', 'Twilight', 'Upbeat', 'Valiant', 'Vibrant', 'Vivid', 'Wandering', 'Warm', 'Willow', 'Winter', 'Zesty'
  ])[1 + ('x' || substr(replace(p_id::text, '-', ''), 1, 6))::bit(24)::int % 128] || ' ' || (array[
    'Otter', 'Fox', 'Panda', 'Koala', 'Cat', 'Rabbit', 'Owl', 'Penguin', 'Duck', 'Frog', 'Mouse', 'Lion', 'Tiger', 'Deer', 'Hedgehog', 'Raccoon', 'Seal', 'Llama', 'Bear', 'Robin'
  ])[1 + ('x' || substr(replace(p_id::text, '-', ''), 27, 6))::bit(24)::int % 20]
$fn$;

create or replace function public.visitor_list(p_ws uuid, p_show text default 'all', p_search text default null, p_before timestamptz default null,
  p_before_id uuid default null, p_limit int default 50,
  p_source text default null, p_site uuid default null)
returns table (id uuid, person boolean, name text, email text, user_id text, channel text, source text, landing text, first_seen timestamptz,
  last_seen timestamptz, sessions bigint, pageviews bigint, customers bigint, mrr bigint, canceled boolean)
language plpgsql stable security definer set search_path = public as $fn$
declare
  lim int := least(greatest(coalesce(p_limit, 50), 1), 200);
  q text := nullif(trim(coalesce(p_search, '')), '');
begin
  if p_show is null or p_show not in ('all', 'identified', 'customers') then raise exception 'Pick all, identified or customers'; end if;
  if not coalesce(is_member(p_ws), false) then return; end if;
  if q is not null then q := '%' || replace(replace(replace(lower(q), '\', '\\'), '%', '\%'), '_', '\_') || '%'; end if;
  return query
  with page as (
    (select p.id as pid, null::uuid as vid, p.last_seen as at from site_people p
     where p.workspace_id = p_ws and (p_before is null or (p.last_seen, p.id) < (p_before, coalesce(p_before_id, '00000000-0000-0000-0000-000000000000')))
       and exists (select 1 from site_visitors v where v.person_id = p.id)
       and (p_site is null or p.site_id = p_site)
       and (p_source is null or p_source = (select v.first_source from site_visitors v where v.person_id = p.id order by v.first_seen, v.id limit 1))
       and (q is null or lower(p.email) like q or lower(p.name) like q or lower(p.user_id) like q)
       and (p_show <> 'customers' or exists (select 1 from site_customers c where c.person_id = p.id))
     order by p.last_seen desc, p.id desc limit lim)
    union all
    (select null, v.id, v.last_seen from site_visitors v
     where v.workspace_id = p_ws and v.person_id is null and p_show <> 'identified'
       and (q is null or case when exists (select 1 from site_customers c join stripe_customers k on k.source_id = c.source_id and k.id = c.customer_id
                                           where c.visitor_id = v.id and coalesce(k.name, k.email) is not null)
                              then exists (select 1 from site_customers c join stripe_customers k on k.source_id = c.source_id and k.id = c.customer_id
                                           where c.visitor_id = v.id and (lower(k.name) like q or lower(k.email) like q))
                              else lower(visitor_alias(v.id)) like q end)
       and (p_site is null or v.site_id = p_site) and (p_source is null or v.first_source = p_source)
       and (p_before is null or (v.last_seen, v.id) < (p_before, coalesce(p_before_id, '00000000-0000-0000-0000-000000000000')))
       and (p_show <> 'customers' or exists (select 1 from site_customers c where c.visitor_id = v.id))
     order by v.last_seen desc, v.id desc limit lim)
  )
  select coalesce(g.pid, g.vid), g.pid is not null, coalesce(p.name, sc.name), coalesce(p.email, sc.email), p.user_id, f.first_channel, f.first_source, f.first_landing, f.first_seen, g.at,
         tot.sessions, tot.pageviews, sc.cnt, sc.mrr, sc.mrr = 0 and sc.left_us
  from page g
  left join site_people p on p.id = g.pid
  cross join lateral (select v.* from site_visitors v where v.person_id = g.pid or v.id = g.vid order by v.first_seen, v.id limit 1) f
  cross join lateral (select sum(v.sessions)::bigint as sessions, sum(v.pageviews)::bigint as pageviews from site_visitors v where v.person_id = g.pid or v.id = g.vid) tot
  cross join lateral (
    select count(*) as cnt, min(k.name) as name, min(k.email) as email, coalesce(sum(d.mrr), 0)::bigint as mrr,
           coalesce(bool_or(exists (select 1 from mrr_movements m where m.source_id = c.source_id and m.customer_id = c.customer_id and m.kind = 'churn')), false) as left_us
    from site_customers c left join stripe_customers k on k.source_id = c.source_id and k.id = c.customer_id
    left join mrr_customer_days d on d.source_id = c.source_id and d.customer_id = c.customer_id and d.to_day is null
    where c.workspace_id = p_ws and (c.person_id = g.pid or c.visitor_id = g.vid)
  ) sc
  order by g.at desc, coalesce(g.pid, g.vid) desc limit lim;
end;
$fn$;

revoke all on function public.visitor_alias(uuid) from public, anon;
grant execute on function public.visitor_alias(uuid) to authenticated, service_role;
