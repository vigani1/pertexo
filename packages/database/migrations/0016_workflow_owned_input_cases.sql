ALTER TABLE "app"."workflow_input_cases" DROP CONSTRAINT "workflow_input_cases_workspace_id_workflow_id_workflow_ver_fkey";
--> statement-breakpoint
ALTER TABLE "app"."workflow_input_cases" DROP COLUMN "workflow_version_id";--> statement-breakpoint
ALTER TABLE "app"."workflow_input_cases" DROP COLUMN "version_checksum";