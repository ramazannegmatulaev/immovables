CREATE TABLE `properties` (
	`id` text PRIMARY KEY NOT NULL,
	`created` integer NOT NULL,
	`data` text
);
--> statement-breakpoint
CREATE TABLE `settings` (
	`id` text PRIMARY KEY NOT NULL,
	`data` text NOT NULL
);
