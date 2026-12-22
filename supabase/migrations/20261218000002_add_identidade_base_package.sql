-- =============================================================================
-- NORMA — SISTEMAS DE MARCA
-- Migration 0002: Adiciona slug 'identidade-base' para catálogo focado
-- exclusivamente em 3 níveis de Identidade Visual e Branding.
-- =============================================================================

alter type public.package_slug add value if not exists 'identidade-base';
