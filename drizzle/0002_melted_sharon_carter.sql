CREATE INDEX `dialogue_members_user` ON `dialogue_members` (`user_id`);--> statement-breakpoint
CREATE INDEX `dialogue_messages_thread_date` ON `dialogue_messages` (`thread_id`,`created_at`);--> statement-breakpoint
CREATE INDEX `dialogue_threads_office_updated` ON `dialogue_threads` (`office_code`,`updated_at`);--> statement-breakpoint
CREATE INDEX `dialogue_threads_participant` ON `dialogue_threads` (`office_code`,`user_id`,`updated_at`);