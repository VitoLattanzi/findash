-- ============================================================================
-- FinDash v1.9 — Corrección Security Advisor (0028 & 0029)
-- Revoca EXECUTE público sobre public.rls_auto_enable() (SECURITY DEFINER)
-- para que anon y authenticated no puedan invocarla vía /rest/v1/rpc.
-- El event trigger ensure_rls sigue ejecutándose normalmente con privilegios
-- del propietario (postgres).
-- ============================================================================

revoke execute on function public.rls_auto_enable() from public, anon, authenticated;
