-- AlterTable
ALTER TABLE "Asset" ADD COLUMN     "altGerman" TEXT;

-- AlterTable
ALTER TABLE "Milestone" ADD COLUMN     "german" JSONB;

-- AlterTable
ALTER TABLE "Post" ADD COLUMN     "german" JSONB,
ADD COLUMN     "publishedGerman" JSONB;

-- AlterTable
ALTER TABLE "Project" ADD COLUMN     "german" JSONB;

-- AlterTable
ALTER TABLE "SiteSettings" ADD COLUMN     "german" JSONB;
