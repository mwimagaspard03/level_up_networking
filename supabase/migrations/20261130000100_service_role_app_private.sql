-- ==========================================================================
-- Accès du rôle service_role aux helpers privés.
-- Les triggers d'audit (updated_at) et de cohérence des quiz appellent des
-- fonctions du schéma app_private. Le rôle service_role, utilisé par les
-- routes d'administration, n'avait pas l'USAGE de ce schéma : toute mise à
-- jour d'un quiz (ou d'une table auditée) échouait avec 42501.
-- ==========================================================================

grant usage on schema app_private to service_role;
grant execute on all functions in schema app_private to service_role;
