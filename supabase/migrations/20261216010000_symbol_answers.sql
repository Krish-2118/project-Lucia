-- Typed answers that are only a symbol (";") count too. Before, punctuation was ignored even when it was the whole answer.
create or replace function hunt.is_right(p_kind text, p_answers jsonb, p_given jsonb) returns boolean
language plpgsql immutable set search_path = '' as $$
begin
  if p_kind = 'text' then
    return jsonb_typeof(p_given) = 'string' and btrim(p_given #>> '{}') <> ''
      and exists (select 1 from jsonb_array_elements_text(p_answers) a
        where lower(btrim(a)) = lower(btrim(p_given #>> '{}'))
          or (hunt.plain(a) <> '' and hunt.plain(a) = hunt.plain(p_given #>> '{}')));
  elsif p_kind = 'line' then
    return jsonb_typeof(p_given) = 'number' and p_given = p_answers;
  elsif p_kind = 'fill' then -- answers[n] lists the words blank n accepts
    if jsonb_typeof(p_given) <> 'array' or jsonb_array_length(p_given) <> jsonb_array_length(p_answers) then return false; end if;
    return not exists (
      select 1 from generate_series(0, jsonb_array_length(p_answers) - 1) n
      where not exists (
        select 1 from jsonb_array_elements_text(p_answers -> n) a where lower(btrim(a)) = lower(btrim(p_given ->> n))));
  end if;
  return false;
end $$;
revoke execute on function hunt.is_right(text, jsonb, jsonb) from public, anon, authenticated, service_role;
