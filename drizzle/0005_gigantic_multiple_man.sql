CREATE TABLE `manifesto_map_submissions` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`local_policy_id` text NOT NULL,
	`data` text NOT NULL,
	`status` text NOT NULL,
	`withdrawn` integer DEFAULT 0 NOT NULL,
	`updated_at` text NOT NULL
);
--> statement-breakpoint
CREATE INDEX `manifesto_map_owner_policy` ON `manifesto_map_submissions` (`user_id`,`local_policy_id`);--> statement-breakpoint
CREATE INDEX `manifesto_map_pending` ON `manifesto_map_submissions` (`status`);