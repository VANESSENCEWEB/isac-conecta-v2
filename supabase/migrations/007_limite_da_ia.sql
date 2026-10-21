-- =============================================================================
-- 007 · LIMITE DE ANÁLISES COM IA POR DIA (decisão D17)
--
-- Para que serve: a IA é grátis para o morador, mas com um limite justo
-- (10 análises por dia), para ninguém gastar a cota do ISAC sozinho.
-- Passou do limite? O app NÃO trava: a função usa o motor de regras (plano B)
-- e a pessoa continua publicando normalmente. No dia seguinte a IA volta.
-- Comércio verificado e moderação não têm limite.
--
-- Quem conta é a Edge Function classificar-anuncio: a cada análise ela chama
-- contar_uso_ia() e compara com o limite (LIMITE_IA_POR_DIA, padrão 10).
--
-- Como rodar: Supabase → SQL Editor → cole este arquivo → Run. Depois do 006.
-- Testes: supabase/testes/uso_ia_testes.sql
-- =============================================================================

-- Uma linha por pessoa por dia: quantas análises ela pediu.
create table public.uso_ia (
  perfil_id  uuid not null references public.perfis (id) on delete cascade,
  dia        date not null,
  analises   integer not null default 0 check (analises >= 0),
  primary key (perfil_id, dia)
);

comment on table public.uso_ia is 'Quantas análises com IA cada pessoa pediu por dia (limite justo da IA grátis).';

-- Fechada: ninguém lê nem escreve pela API. Só a função abaixo mexe nela.
alter table public.uso_ia enable row level security;


-- Soma 1 análise para quem está logado, no dia de hoje (horário do Recife).
-- Não recebe nada: a pessoa vem do login (auth.uid()), nunca do que o app mandar.
-- Devolve quantas análises a pessoa já pediu hoje, contando esta.
-- Chamar por conta própria só aumenta o próprio contador (não afeta ninguém).
create or replace function public.contar_uso_ia()
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_usuario  uuid := (select auth.uid());
  v_total    integer;
begin
  if v_usuario is null then
    raise exception 'Entre na sua conta para usar a IA.';
  end if;

  insert into public.uso_ia (perfil_id, dia, analises)
  values (v_usuario, (now() at time zone 'America/Recife')::date, 1)
  on conflict (perfil_id, dia) do update set analises = public.uso_ia.analises + 1
  returning analises into v_total;

  return v_total;
end;
$$;

revoke execute on function public.contar_uso_ia() from public, anon, authenticated;
grant execute on function public.contar_uso_ia() to authenticated;
