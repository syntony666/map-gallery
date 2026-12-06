PRAGMA foreign_keys=OFF;--> statement-breakpoint
CREATE TABLE `__new_challenge_events` (
	`id` text PRIMARY KEY NOT NULL,
	`area_id` text,
	`album_enabled` integer DEFAULT true NOT NULL,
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
INSERT INTO `__new_challenge_events`("id", "area_id", "title", "description", "cover_image", "route_image", "ref_distance_km", "rules_version", "time_zone", "disclaimer", "created_at", "updated_at") SELECT "id", "area_id", "title", "description", "cover_image", "route_image", "ref_distance_km", "rules_version", "time_zone", "disclaimer", "created_at", "updated_at" FROM `challenge_events`;--> statement-breakpoint
DROP TABLE `challenge_events`;--> statement-breakpoint
ALTER TABLE `__new_challenge_events` RENAME TO `challenge_events`;--> statement-breakpoint
PRAGMA foreign_keys=ON;--> statement-breakpoint
ALTER TABLE `checkpoints` ADD `area_id` text REFERENCES areas(id);