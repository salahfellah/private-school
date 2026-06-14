-- AlterTable
ALTER TABLE "payroll_entries" ADD COLUMN     "revenueBase" DECIMAL(12,2) NOT NULL DEFAULT 0,
ADD COLUMN     "revenueSharePct" DECIMAL(5,2) NOT NULL DEFAULT 0,
ALTER COLUMN "ratePerSession" SET DEFAULT 0;

-- AlterTable
ALTER TABLE "teachers" ADD COLUMN     "revenueSharePct" DECIMAL(5,2) NOT NULL DEFAULT 0;
