-- supabase/migrations/003_functions.sql
-- RPC functions for pipeline and admin operations

-- ============================================
-- TOPIC MANAGEMENT FUNCTIONS
-- ============================================

create or replace function increment_topic_position_count(
  topic_slug_param text, 
  amount_param int default 1
)
returns void as $$
begin
  update public.topics 
  set position_count = position_count + amount_param,
      updated_at = now()
  where slug = topic_slug_param;
end;
$$ language plpgsql;

create or replace function update_topic_disagreement_count(topic_slug_param text)
returns void as $$
begin
  update public.topics 
  set disagreement_count = (
    select count(*) 
    from public.disagreements 
    where topic_slug = topic_slug_param
  ),
  updated_at = now()
  where slug = topic_slug_param;
end;
$$ language plpgsql;

create or replace function get_or_create_topic(
  slug_param text,
  name_param text default null,
  category_param text default 'other'
)
returns text as $$
declare
  existing_slug text;
  clean_slug text;
begin
  clean_slug := lower(regexp_replace(slug_param, '[^a-z0-9-]', '-', 'g'));
  clean_slug := regexp_replace(clean_slug, '-+', '-', 'g');
  clean_slug := trim(both '-' from clean_slug);
  
  select slug into existing_slug
  from public.topics
  where slug = clean_slug
     or clean_slug = any(aliases);
  
  if existing_slug is not null then
    return existing_slug;
  end if;
  
  insert into public.topics (slug, name, category, is_suggested, is_approved)
  values (
    clean_slug,
    coalesce(name_param, initcap(replace(clean_slug, '-', ' '))),
    category_param,
    true,
    false
  )
  on conflict (slug) do nothing;
  
  return clean_slug;
end;
$$ language plpgsql;

create or replace function merge_topics(
  source_slug text,
  target_slug text
)
returns void as $$
begin
  update public.positions
  set topic_slug = target_slug
  where topic_slug = source_slug;
  
  update public.disagreements
  set topic_slug = target_slug
  where topic_slug = source_slug;
  
  update public.topics
  set aliases = array_append(aliases, source_slug)
  where slug = target_slug;
  
  delete from public.topics where slug = source_slug;
  
  perform update_topic_disagreement_count(target_slug);
end;
$$ language plpgsql;

create or replace function approve_topic(topic_slug_param text)
returns void as $$
begin
  update public.topics
  set is_approved = true,
      is_suggested = false,
      updated_at = now()
  where slug = topic_slug_param;
end;
$$ language plpgsql;

-- ============================================
-- ADMIN FUNCTIONS
-- ============================================

create or replace function publish_disagreement(disagreement_id_param uuid)
returns void as $$
begin
  update public.disagreements
  set status = 'published',
      updated_at = now()
  where id = disagreement_id_param;
end;
$$ language plpgsql;

create or replace function set_disagreement_review(disagreement_id_param uuid)
returns void as $$
begin
  update public.disagreements
  set status = 'review',
      updated_at = now()
  where id = disagreement_id_param;
end;
$$ language plpgsql;

create or replace function unpublish_disagreement(disagreement_id_param uuid)
returns void as $$
begin
  update public.disagreements
  set status = 'draft',
      updated_at = now()
  where id = disagreement_id_param;
end;
$$ language plpgsql;

create or replace function toggle_featured(disagreement_id_param uuid)
returns boolean as $$
declare
  new_featured boolean;
begin
  update public.disagreements
  set featured = not featured,
      updated_at = now()
  where id = disagreement_id_param
  returning featured into new_featured;
  
  return new_featured;
end;
$$ language plpgsql;
