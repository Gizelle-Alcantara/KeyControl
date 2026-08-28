CREATE TABLE `audit_events` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`entity_type` text NOT NULL,
	`entity_id` text NOT NULL,
	`action` text NOT NULL,
	`actor_id` text NOT NULL,
	`request_id` text NOT NULL,
	`detail` text NOT NULL,
	`occurred_at` text NOT NULL,
	FOREIGN KEY (`actor_id`) REFERENCES `members`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `audit_entity` ON `audit_events` (`entity_type`,`entity_id`,`id`);--> statement-breakpoint
CREATE TABLE `environments` (
	`id` text PRIMARY KEY NOT NULL,
	`code` text NOT NULL,
	`name` text NOT NULL,
	`kind` text NOT NULL,
	`location` text NOT NULL,
	`capacity` integer NOT NULL,
	`features` text DEFAULT '' NOT NULL,
	`key_code` text NOT NULL,
	`status` text DEFAULT 'active' NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	`updated_by` text NOT NULL,
	`request_id` text NOT NULL,
	FOREIGN KEY (`updated_by`) REFERENCES `members`(`id`) ON UPDATE no action ON DELETE no action,
	CONSTRAINT "environment_capacity" CHECK("environments"."capacity" BETWEEN 1 AND 10000),
	CONSTRAINT "environment_status" CHECK("environments"."status" IN ('active','maintenance','archived'))
);
--> statement-breakpoint
CREATE UNIQUE INDEX `environments_code_unique` ON `environments` (`code`);--> statement-breakpoint
CREATE UNIQUE INDEX `environments_key_code_unique` ON `environments` (`key_code`);--> statement-breakpoint
CREATE TABLE `members` (
	`id` text PRIMARY KEY NOT NULL,
	`email` text NOT NULL,
	`name` text NOT NULL,
	`role` text NOT NULL,
	`active` integer DEFAULT 1 NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	`updated_by` text NOT NULL,
	`request_id` text NOT NULL,
	CONSTRAINT "member_role" CHECK("members"."role" IN ('ADMIN','GESTOR','OPERADOR','RESERVANTE','AUDITOR')),
	CONSTRAINT "member_active" CHECK("members"."active" IN (0,1))
);
--> statement-breakpoint
CREATE UNIQUE INDEX `members_email_unique` ON `members` (`email`);--> statement-breakpoint
CREATE TABLE `receipts` (
	`id` text PRIMARY KEY NOT NULL,
	`reservation_id` text NOT NULL,
	`token_hash` text NOT NULL,
	`version` integer NOT NULL,
	`issued_by` text NOT NULL,
	`issued_at` text NOT NULL,
	`expires_at` text NOT NULL,
	`revoked_at` text,
	FOREIGN KEY (`reservation_id`) REFERENCES `reservations`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`issued_by`) REFERENCES `members`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `receipts_token_hash_unique` ON `receipts` (`token_hash`);--> statement-breakpoint
CREATE TABLE `reservations` (
	`id` text PRIMARY KEY NOT NULL,
	`code` text NOT NULL,
	`environment_id` text NOT NULL,
	`user_id` text NOT NULL,
	`starts_at` text NOT NULL,
	`ends_at` text NOT NULL,
	`status` text DEFAULT 'CONFIRMED' NOT NULL,
	`purpose` text NOT NULL,
	`attendees` integer NOT NULL,
	`version` integer DEFAULT 1 NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	`created_by` text NOT NULL,
	`updated_by` text NOT NULL,
	`idempotency_key` text NOT NULL,
	`request_hash` text NOT NULL,
	`request_id` text NOT NULL,
	`reason` text DEFAULT '' NOT NULL,
	`checkout_at` text,
	`returned_at` text,
	FOREIGN KEY (`environment_id`) REFERENCES `environments`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`user_id`) REFERENCES `members`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`created_by`) REFERENCES `members`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`updated_by`) REFERENCES `members`(`id`) ON UPDATE no action ON DELETE no action,
	CONSTRAINT "reservation_window_valid" CHECK("reservations"."ends_at" > "reservations"."starts_at"),
	CONSTRAINT "reservation_attendees" CHECK("reservations"."attendees" > 0),
	CONSTRAINT "reservation_version" CHECK("reservations"."version" > 0),
	CONSTRAINT "reservation_status" CHECK("reservations"."status" IN ('CONFIRMED','CHECKED_OUT','COMPLETED','CANCELLED'))
);
--> statement-breakpoint
CREATE UNIQUE INDEX `reservations_code_unique` ON `reservations` (`code`);--> statement-breakpoint
CREATE UNIQUE INDEX `reservation_request_unique` ON `reservations` (`created_by`,`idempotency_key`);--> statement-breakpoint
CREATE UNIQUE INDEX `one_key_out_per_environment` ON `reservations` (`environment_id`) WHERE "reservations"."status" = 'CHECKED_OUT';--> statement-breakpoint
CREATE INDEX `reservation_window` ON `reservations` (`environment_id`,`starts_at`,`ends_at`);--> statement-breakpoint
CREATE INDEX `reservation_user` ON `reservations` (`user_id`,`starts_at`);