-- PRII DOCES — Supabase: execute uma única vez no Editor SQL.
-- Não exclui a tabela public.produtos criada anteriormente.
create table if not exists public.painel_administradores (
 usuario_id uuid primary key references auth.users(id) on delete cascade
);
alter table public.painel_administradores enable row level security;
grant select on public.painel_administradores to authenticated;
drop policy if exists "Consultar o próprio cadastro de administrador" on public.painel_administradores;
create policy "Consultar o próprio cadastro de administrador" on public.painel_administradores
 for select to authenticated using (usuario_id = (select auth.uid()));

create table if not exists public.painel_catalogo (
 id integer primary key check (id=1),
 produtos jsonb not null default '[]'::jsonb,
 loja_aberta boolean not null default true,
 atualizado_em timestamptz not null default now(),
 constraint produtos_lista check (jsonb_typeof(produtos) = 'array'),
 constraint produtos_tamanho check (pg_column_size(produtos) < 5000000)
);
alter table public.painel_catalogo enable row level security;
grant select on public.painel_catalogo to anon, authenticated;
grant update on public.painel_catalogo to authenticated;
drop policy if exists "Ler catalogo do painel" on public.painel_catalogo;
create policy "Ler catalogo do painel" on public.painel_catalogo
 for select to anon,authenticated using (true);
drop policy if exists "Somente administradores editam" on public.painel_catalogo;
create policy "Somente administradores editam" on public.painel_catalogo
 for update to authenticated
 using (exists (select 1 from public.painel_administradores a where a.usuario_id=(select auth.uid())))
 with check (exists (select 1 from public.painel_administradores a where a.usuario_id=(select auth.uid())));
-- Carga inicial (não sobrescreve alterações futuras)
insert into public.painel_catalogo(id,produtos,loja_aberta)
values (1,'[{"id":"9","name":"Açaí","showName":true,"category":"Sobremesas","price":12.0,"description":"Uma deliciosa sobremesa.","image":"assets/produtos/produto-9.jpg","soldOut":false,"hidden":false},{"id":"10","name":"Bombom de Morango","showName":true,"category":"Sobremesas","price":12.0,"description":"Uma deliciosa sobremesa.","image":"assets/produtos/produto-10.jpg","soldOut":false,"hidden":false},{"id":"11","name":"Brownie Nuvem","showName":true,"category":"Sobremesas","price":12.0,"description":"Uma deliciosa sobremesa.","image":"assets/produtos/produto-11.jpg","soldOut":false,"hidden":false},{"id":"12","name":"Brownie Supremo","showName":true,"category":"Sobremesas","price":12.0,"description":"Uma deliciosa sobremesa.","image":"assets/produtos/produto-12.jpg","soldOut":false,"hidden":false},{"id":"13","name":"Caixa de Doces","showName":true,"category":"Sobremesas","price":12.0,"description":"Uma deliciosa sobremesa.","image":"assets/produtos/produto-13.jpg","soldOut":false,"hidden":false},{"id":"14","name":"Copo Brownie Ferrero Rocher","showName":true,"category":"Sobremesas","price":12.0,"description":"Uma deliciosa sobremesa.","image":"assets/produtos/produto-14.jpg","soldOut":false,"hidden":false},{"id":"15","name":"Copo Brownie Chocomelo","showName":true,"category":"Sobremesas","price":12.0,"description":"Uma deliciosa sobremesa.","image":"assets/produtos/produto-15.jpg","soldOut":false,"hidden":false},{"id":"16","name":"Copo da Felicidade de Morango","showName":true,"category":"Sobremesas","price":12.0,"description":"Uma deliciosa sobremesa.","image":"assets/produtos/produto-16.jpg","soldOut":false,"hidden":false},{"id":"17","name":"Fatia de Brownie","showName":true,"category":"Sobremesas","price":12.0,"description":"Uma deliciosa sobremesa.","image":"assets/produtos/produto-17.jpg","soldOut":false,"hidden":false},{"id":"18","name":"Fatia de Brownie Especial","showName":true,"category":"Sobremesas","price":12.0,"description":"Uma deliciosa sobremesa.","image":"assets/produtos/produto-18.jpg","soldOut":false,"hidden":false},{"id":"19","name":"Pote de Sorvete","showName":true,"category":"Sobremesas","price":12.0,"description":"Uma deliciosa sobremesa.","image":"assets/produtos/produto-19.jpg","soldOut":false,"hidden":false},{"id":"20","name":"Sanduíche de Brownie","showName":true,"category":"Sobremesas","price":12.0,"description":"Uma deliciosa sobremesa.","image":"assets/produtos/produto-20.jpg","soldOut":false,"hidden":false},{"id":"21","name":"Sobremesa de Brigadeiro com Morango","showName":true,"category":"Sobremesas","price":12.0,"description":"Uma deliciosa sobremesa.","image":"assets/produtos/produto-21.jpg","soldOut":false,"hidden":false},{"id":"22","name":"Sobremesa","showName":false,"category":"Sobremesas","price":12.0,"description":"","image":"assets/produtos/produto-22.jpg","soldOut":false,"hidden":false},{"id":"23","name":"Sobremesa","showName":false,"category":"Sobremesas","price":12.0,"description":"","image":"assets/produtos/produto-23.jpg","soldOut":false,"hidden":false}]'::jsonb,true)
on conflict (id) do nothing;

-- ETAPA MANUAL depois de confirmar o usuário em Autenticação > Usuários:
-- Copie o UUID desse usuário e rode separadamente:
-- insert into public.painel_administradores(usuario_id) values ('COLE_O_UUID_AQUI');
-- Não inclua o e-mail nem uma senha nesse SQL.
