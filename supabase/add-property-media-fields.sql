-- Extensão dos campos usados no cadastro do imóvel.
-- Aplicar após a criação da tabela properties e a revisão do esquema/RLS.
-- Este arquivo não configura políticas, usuários ou buckets.
ALTER TABLE public.properties
  ADD COLUMN IF NOT EXISTS category TEXT DEFAULT 'Casa',
  ADD COLUMN IF NOT EXISTS tour_url TEXT;
