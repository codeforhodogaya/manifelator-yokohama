CREATE TABLE `github_publications` (
	`user_id` text PRIMARY KEY NOT NULL,
	`namespace` text NOT NULL,
	`repository` text NOT NULL,
	`pages_base` text NOT NULL,
	`pending_pr` integer,
	`active_request` text,
	`last_attempt` integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `github_publications_namespace_unique` ON `github_publications` (`namespace`);--> statement-breakpoint
CREATE TABLE `github_requests` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`branch` text NOT NULL,
	`status` text NOT NULL,
	`pr_number` integer
);
