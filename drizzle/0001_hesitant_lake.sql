CREATE TABLE `dialogue_members` (
	`office_code` text NOT NULL,
	`user_id` text NOT NULL,
	`name` text NOT NULL,
	`note` text NOT NULL,
	`status` text NOT NULL,
	`updated_at` text NOT NULL,
	PRIMARY KEY(`office_code`, `user_id`)
);
--> statement-breakpoint
CREATE TABLE `dialogue_messages` (
	`id` text PRIMARY KEY NOT NULL,
	`thread_id` text NOT NULL,
	`role` text NOT NULL,
	`body` text NOT NULL,
	`created_at` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `dialogue_offices` (
	`code` text PRIMARY KEY NOT NULL,
	`owner_id` text NOT NULL,
	`name` text NOT NULL,
	`guidance` text NOT NULL,
	`themes` text NOT NULL,
	`updated_at` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `dialogue_offices_owner_id_unique` ON `dialogue_offices` (`owner_id`);--> statement-breakpoint
CREATE TABLE `dialogue_threads` (
	`id` text PRIMARY KEY NOT NULL,
	`office_code` text NOT NULL,
	`user_id` text NOT NULL,
	`theme_id` text NOT NULL,
	`theme_title` text NOT NULL,
	`title` text NOT NULL,
	`status` text NOT NULL,
	`owner_seen` text NOT NULL,
	`citizen_seen` text NOT NULL,
	`updated_at` text NOT NULL
);
