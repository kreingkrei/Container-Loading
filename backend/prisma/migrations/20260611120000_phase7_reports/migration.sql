CREATE TABLE "report_snapshots" (
    "id" TEXT NOT NULL,
    "loading_plan_id" TEXT NOT NULL,
    "snapshot_name" TEXT NOT NULL,
    "snapshot_data" JSONB NOT NULL,
    "created_by" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "report_snapshots_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "shared_reports" (
    "id" TEXT NOT NULL,
    "token" TEXT NOT NULL,
    "loading_plan_id" TEXT NOT NULL,
    "expires_at" TIMESTAMP(3) NOT NULL,
    "revoked_at" TIMESTAMP(3),
    "created_by" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "shared_reports_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "shared_reports_token_key" ON "shared_reports"("token");

ALTER TABLE "report_snapshots" ADD CONSTRAINT "report_snapshots_loading_plan_id_fkey"
    FOREIGN KEY ("loading_plan_id") REFERENCES "loading_plans"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "report_snapshots" ADD CONSTRAINT "report_snapshots_created_by_fkey"
    FOREIGN KEY ("created_by") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "shared_reports" ADD CONSTRAINT "shared_reports_loading_plan_id_fkey"
    FOREIGN KEY ("loading_plan_id") REFERENCES "loading_plans"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "shared_reports" ADD CONSTRAINT "shared_reports_created_by_fkey"
    FOREIGN KEY ("created_by") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
