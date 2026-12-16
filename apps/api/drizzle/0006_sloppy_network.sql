CREATE TABLE `challenge_events` (
	`id` text PRIMARY KEY NOT NULL,
	`area_id` text NOT NULL,
	`title` text NOT NULL,
	`description` text,
	`cover_image` text,
	`route_image` text,
	`ref_distance_km` real,
	`rules_version` integer DEFAULT 1 NOT NULL,
	`time_zone` text DEFAULT 'Asia/Taipei' NOT NULL,
	`disclaimer` text,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	FOREIGN KEY (`area_id`) REFERENCES `areas`(`id`) ON UPDATE cascade ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `challenge_runs` (
	`id` text PRIMARY KEY NOT NULL,
	`event_id` text NOT NULL,
	`month_key` text NOT NULL,
	`challenge_date` text NOT NULL,
	`attempt_no` integer NOT NULL,
	`started_at` text NOT NULL,
	`deadline_at` text NOT NULL,
	`status` text NOT NULL,
	`completed_at` text,
	`rules_version` integer NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	FOREIGN KEY (`event_id`) REFERENCES `challenge_events`(`id`) ON UPDATE cascade ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `challenge_runs_event_month_idx` ON `challenge_runs` (`event_id`,`month_key`);--> statement-breakpoint
CREATE UNIQUE INDEX `challenge_runs_active_unique` ON `challenge_runs` (`event_id`) WHERE "challenge_runs"."status" = 'active';--> statement-breakpoint
CREATE UNIQUE INDEX `challenge_runs_completed_month_unique` ON `challenge_runs` (`event_id`,`month_key`) WHERE "challenge_runs"."status" = 'completed';--> statement-breakpoint
CREATE TABLE `check_ins` (
	`id` text PRIMARY KEY NOT NULL,
	`run_id` text NOT NULL,
	`checkpoint_id` text NOT NULL,
	`photo_id` text,
	`accepted_at` text NOT NULL,
	`distance_meters` real,
	`accuracy_meters` real,
	`client_token` text NOT NULL,
	FOREIGN KEY (`run_id`) REFERENCES `challenge_runs`(`id`) ON UPDATE cascade ON DELETE cascade,
	FOREIGN KEY (`checkpoint_id`) REFERENCES `checkpoints`(`id`) ON UPDATE cascade ON DELETE cascade,
	FOREIGN KEY (`photo_id`) REFERENCES `photos`(`id`) ON UPDATE cascade ON DELETE set null
);
--> statement-breakpoint
CREATE INDEX `check_ins_run_id_idx` ON `check_ins` (`run_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `check_ins_run_checkpoint_unique` ON `check_ins` (`run_id`,`checkpoint_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `check_ins_client_token_unique` ON `check_ins` (`client_token`);--> statement-breakpoint
CREATE TABLE `checkpoints` (
	`id` text PRIMARY KEY NOT NULL,
	`event_id` text NOT NULL,
	`seq` integer NOT NULL,
	`name` text NOT NULL,
	`intro` text,
	`photo_hint` text,
	`display_x` real,
	`display_y` real,
	`latitude` real,
	`longitude` real,
	`coords_source` text,
	`coords_verified` integer DEFAULT false NOT NULL,
	`radius_meters` real DEFAULT 150 NOT NULL,
	`max_accuracy_meters` real DEFAULT 80 NOT NULL,
	FOREIGN KEY (`event_id`) REFERENCES `challenge_events`(`id`) ON UPDATE cascade ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `checkpoints_event_id_idx` ON `checkpoints` (`event_id`);