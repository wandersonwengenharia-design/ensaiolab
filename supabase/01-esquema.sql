-- =====================================================================
-- EnsaioLab · Rev. 05 · Banco de dados da colaboração
-- Como usar: Supabase › SQL Editor › New query › colar TUDO › Run.
-- Pode rodar de novo sem problema (o script não apaga dados).
-- =====================================================================

-- ---------- tabelas ----------
create table if not exists public.projetos (
  id               text primary key,
  dono             uuid not null default auth.uid() references auth.users(id) on delete cascade,
  dono_nome        text,
  titulo           text not null default 'Projeto',
  dados            jsonb not null,
  versao           integer not null default 1,
  editado_em       timestamptz not null default now(),
  editado_por      uuid default auth.uid(),
  editado_por_nome text,
  criado_em        timestamptz not null default now()
);

create table if not exists public.membros (
  projeto_id text not null references public.projetos(id) on delete cascade,
  user_id    uuid not null references auth.users(id) on delete cascade,
  nome       text,
  papel      text not null default 'editor' check (papel in ('editor', 'ouvinte')),
  entrou_em  timestamptz not null default now(),
  primary key (projeto_id, user_id)
);

create table if not exists public.convites (
  codigo     text primary key,
  projeto_id text not null references public.projetos(id) on delete cascade,
  papel      text not null default 'editor' check (papel in ('editor', 'ouvinte')),
  criado_por uuid default auth.uid(),
  criado_em  timestamptz not null default now(),
  expira_em  timestamptz not null default now() + interval '7 days',
  usos       integer not null default 0,
  max_usos   integer not null default 10
);

create table if not exists public.historico (
  id         bigint generated always as identity primary key,
  projeto_id text not null references public.projetos(id) on delete cascade,
  versao     integer,
  dados      jsonb not null,
  nota       text,
  autor      uuid default auth.uid(),
  autor_nome text,
  criado_em  timestamptz not null default now()
);
create index if not exists historico_projeto_idx on public.historico (projeto_id, criado_em desc);
create index if not exists membros_user_idx on public.membros (user_id);

-- ---------- funções de permissão (security definer evita laço nas regras) ----------
create or replace function public.eh_dono(pid text) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from projetos where id = pid and dono = auth.uid());
$$;

create or replace function public.pode_ver(pid text) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from projetos where id = pid and dono = auth.uid())
      or exists (select 1 from membros where projeto_id = pid and user_id = auth.uid());
$$;

create or replace function public.pode_editar(pid text) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from projetos where id = pid and dono = auth.uid())
      or exists (select 1 from membros where projeto_id = pid and user_id = auth.uid() and papel = 'editor');
$$;

-- o dono nunca muda numa edição; data e autor da edição são preenchidos pelo banco
create or replace function public.projetos_ao_editar() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  new.dono := old.dono;
  new.dono_nome := old.dono_nome;
  new.criado_em := old.criado_em;
  new.editado_em := now();
  new.editado_por := auth.uid();
  return new;
end $$;
drop trigger if exists projetos_ao_editar on public.projetos;
create trigger projetos_ao_editar before update on public.projetos
  for each row execute function public.projetos_ao_editar();

-- aceitar convite (o parceiro não consegue se adicionar sozinho sem um código válido)
create or replace function public.aceitar_convite(p_codigo text, p_nome text) returns text
language plpgsql security definer set search_path = public as $$
declare c convites%rowtype;
begin
  if auth.uid() is null then raise exception 'Entre na sua conta para aceitar o convite.'; end if;
  select * into c from convites where codigo = p_codigo for update;
  if not found then raise exception 'Convite não encontrado.'; end if;
  if c.expira_em < now() then raise exception 'Este convite venceu. Peça um novo.'; end if;
  if c.usos >= c.max_usos then raise exception 'Este convite já foi usado o número máximo de vezes.'; end if;
  if exists (select 1 from projetos where id = c.projeto_id and dono = auth.uid()) then return c.projeto_id; end if;
  insert into membros (projeto_id, user_id, nome, papel)
    values (c.projeto_id, auth.uid(), left(coalesce(p_nome, ''), 60), c.papel)
    on conflict (projeto_id, user_id) do update set nome = excluded.nome;
  update convites set usos = usos + 1 where codigo = p_codigo;
  return c.projeto_id;
end $$;
revoke all on function public.aceitar_convite(text, text) from public, anon;
grant execute on function public.aceitar_convite(text, text) to authenticated;

-- ---------- segurança por linha (RLS) ----------
alter table public.projetos  enable row level security;
alter table public.membros   enable row level security;
alter table public.convites  enable row level security;
alter table public.historico enable row level security;

drop policy if exists "projetos ver"     on public.projetos;
drop policy if exists "projetos criar"   on public.projetos;
drop policy if exists "projetos editar"  on public.projetos;
drop policy if exists "projetos apagar"  on public.projetos;
create policy "projetos ver"    on public.projetos for select to authenticated using (dono = auth.uid() or public.pode_ver(id));
create policy "projetos criar"  on public.projetos for insert to authenticated with check (dono = auth.uid());
create policy "projetos editar" on public.projetos for update to authenticated using (public.pode_editar(id)) with check (public.pode_editar(id));
create policy "projetos apagar" on public.projetos for delete to authenticated using (dono = auth.uid());

drop policy if exists "membros ver"     on public.membros;
drop policy if exists "membros mudar"   on public.membros;
drop policy if exists "membros remover" on public.membros;
create policy "membros ver"     on public.membros for select to authenticated using (public.pode_ver(projeto_id));
create policy "membros mudar"   on public.membros for update to authenticated using (public.eh_dono(projeto_id)) with check (public.eh_dono(projeto_id));
create policy "membros remover" on public.membros for delete to authenticated using (public.eh_dono(projeto_id) or user_id = auth.uid());

drop policy if exists "convites ver"    on public.convites;
drop policy if exists "convites criar"  on public.convites;
drop policy if exists "convites apagar" on public.convites;
create policy "convites ver"    on public.convites for select to authenticated using (public.eh_dono(projeto_id));
create policy "convites criar"  on public.convites for insert to authenticated with check (public.eh_dono(projeto_id) and criado_por = auth.uid());
create policy "convites apagar" on public.convites for delete to authenticated using (public.eh_dono(projeto_id));

drop policy if exists "historico ver"   on public.historico;
drop policy if exists "historico criar" on public.historico;
create policy "historico ver"   on public.historico for select to authenticated using (public.pode_ver(projeto_id));
create policy "historico criar" on public.historico for insert to authenticated with check (public.pode_editar(projeto_id) and autor = auth.uid());

grant select, insert, update, delete on public.projetos, public.membros, public.convites to authenticated;
grant select, insert on public.historico to authenticated;
revoke all on public.projetos, public.membros, public.convites, public.historico from anon;

-- ---------- tempo real (alterações aparecem na hora para os parceiros) ----------
do $$ begin
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'projetos') then
    alter publication supabase_realtime add table public.projetos;
  end if;
end $$;

-- ---------- áudios na nuvem (pasta = id do projeto) ----------
insert into storage.buckets (id, name, public, file_size_limit)
  values ('audios', 'audios', false, 52428800)
  on conflict (id) do nothing;

drop policy if exists "audios ver"     on storage.objects;
drop policy if exists "audios enviar"  on storage.objects;
drop policy if exists "audios trocar"  on storage.objects;
drop policy if exists "audios apagar"  on storage.objects;
create policy "audios ver"    on storage.objects for select to authenticated using (bucket_id = 'audios' and public.pode_ver((storage.foldername(name))[1]));
create policy "audios enviar" on storage.objects for insert to authenticated with check (bucket_id = 'audios' and public.pode_editar((storage.foldername(name))[1]));
create policy "audios trocar" on storage.objects for update to authenticated using (bucket_id = 'audios' and public.pode_editar((storage.foldername(name))[1]));
create policy "audios apagar" on storage.objects for delete to authenticated using (bucket_id = 'audios' and public.eh_dono((storage.foldername(name))[1]));

-- Pronto. Deve aparecer "Success. No rows returned".
