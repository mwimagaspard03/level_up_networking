-- Ajoute la catégorie « Services IP » au catalogue.
-- ADD VALUE est autorisé dans une transaction depuis PostgreSQL 12,
-- mais la valeur ne peut pas être utilisée dans la même transaction.
ALTER TYPE public.course_category ADD VALUE IF NOT EXISTS 'ip_services';
