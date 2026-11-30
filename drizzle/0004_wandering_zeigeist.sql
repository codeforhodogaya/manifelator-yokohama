CREATE TABLE `manifesto_citizen_comments` (
	`id` text PRIMARY KEY NOT NULL,
	`record_id` text NOT NULL,
	`user_id` text NOT NULL,
	`body` text NOT NULL,
	`status` text NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL
);
--> statement-breakpoint
CREATE INDEX `manifesto_comments_record` ON `manifesto_citizen_comments` (`record_id`,`created_at`);--> statement-breakpoint
CREATE INDEX `manifesto_comments_user` ON `manifesto_citizen_comments` (`user_id`,`created_at`);--> statement-breakpoint
CREATE TABLE `manifesto_registry` (
	`id` text PRIMARY KEY NOT NULL,
	`data` text NOT NULL,
	`revision` integer DEFAULT 0 NOT NULL,
	`updated_at` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `manifesto_registry_history` (
	`id` text PRIMARY KEY NOT NULL,
	`record_id` text NOT NULL,
	`data` text NOT NULL,
	`actor` text NOT NULL,
	`created_at` text NOT NULL
);
--> statement-breakpoint
CREATE INDEX `manifesto_registry_history_record` ON `manifesto_registry_history` (`record_id`,`created_at`);