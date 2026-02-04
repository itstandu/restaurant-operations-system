-- Replace name (String) + nameTranslations (Json) with single name (Json)
ALTER TABLE "categories" ADD COLUMN "name_new" JSONB NOT NULL DEFAULT '{}';
UPDATE "categories" SET "name_new" = COALESCE("nameTranslations", to_jsonb(json_build_object('vi', "name")));
ALTER TABLE "categories" DROP COLUMN "name";
ALTER TABLE "categories" DROP COLUMN "nameTranslations";
ALTER TABLE "categories" RENAME COLUMN "name_new" TO "name";
ALTER TABLE "categories" ALTER COLUMN "name" DROP DEFAULT;
