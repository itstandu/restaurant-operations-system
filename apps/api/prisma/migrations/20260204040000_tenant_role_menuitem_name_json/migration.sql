-- Tenant: name String -> name Json
ALTER TABLE "tenants" ADD COLUMN "name_new" JSONB NOT NULL DEFAULT '{}';
UPDATE "tenants" SET "name_new" = to_jsonb(json_build_object('vi', "name"));
ALTER TABLE "tenants" DROP COLUMN "name";
ALTER TABLE "tenants" RENAME COLUMN "name_new" TO "name";
ALTER TABLE "tenants" ALTER COLUMN "name" DROP DEFAULT;

-- Role: drop unique on name, then name/description String -> Json
DROP INDEX IF EXISTS "roles_tenantId_name_key";
ALTER TABLE "roles" ADD COLUMN "name_new" JSONB NOT NULL DEFAULT '{}';
ALTER TABLE "roles" ADD COLUMN "description_new" JSONB;
UPDATE "roles" SET "name_new" = to_jsonb(json_build_object('vi', "name")), "description_new" = CASE WHEN "description" IS NULL THEN NULL ELSE to_jsonb(json_build_object('vi', "description")) END;
ALTER TABLE "roles" DROP COLUMN "name";
ALTER TABLE "roles" DROP COLUMN "description";
ALTER TABLE "roles" RENAME COLUMN "name_new" TO "name";
ALTER TABLE "roles" RENAME COLUMN "description_new" TO "description";
ALTER TABLE "roles" ALTER COLUMN "name" DROP DEFAULT;

-- MenuItem: name/description String -> Json
ALTER TABLE "menu_items" ADD COLUMN "name_new" JSONB NOT NULL DEFAULT '{}';
ALTER TABLE "menu_items" ADD COLUMN "description_new" JSONB;
UPDATE "menu_items" SET "name_new" = to_jsonb(json_build_object('vi', "name")), "description_new" = CASE WHEN "description" IS NULL THEN NULL ELSE to_jsonb(json_build_object('vi', "description")) END;
ALTER TABLE "menu_items" DROP COLUMN "name";
ALTER TABLE "menu_items" DROP COLUMN "description";
ALTER TABLE "menu_items" RENAME COLUMN "name_new" TO "name";
ALTER TABLE "menu_items" RENAME COLUMN "description_new" TO "description";
ALTER TABLE "menu_items" ALTER COLUMN "name" DROP DEFAULT;
