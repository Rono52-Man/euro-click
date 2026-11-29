ALTER TABLE `orders` ADD `payment_status` text DEFAULT 'not_started' NOT NULL;
--> statement-breakpoint
ALTER TABLE `orders` ADD `source_json` text DEFAULT '{}' NOT NULL;
