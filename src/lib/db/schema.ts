import { integer, sqliteTable, text, uniqueIndex } from "drizzle-orm/sqlite-core";

export const seasons = sqliteTable("seasons", {
  id: text("id").primaryKey(),
  slug: text("slug").notNull().unique(),
  city: text("city").notNull(),
  timezone: text("timezone").notNull(),
  defaultLocale: text("default_locale").notNull(),
  supportedLocales: text("supported_locales").notNull(),
  googleFormId: text("google_form_id"),
  googleResponseSheetId: text("google_response_sheet_id"),
  startsAt: text("starts_at").notNull(),
  signupOpensAt: text("signup_opens_at"),
  dinnerWindowStart: text("dinner_window_start"),
  dinnerWindowEnd: text("dinner_window_end"),
});

export const people = sqliteTable("people", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  phone: text("phone"),
  email: text("email"),
  instagram: text("instagram"),
  city: text("city"),
  address: text("address").notNull(),
  diet: text("diet").notNull().default(""),
  seasonAdmin: integer("season_admin", { mode: "boolean" }).notNull().default(false),
});

export const signups = sqliteTable("signups", {
  id: text("id").primaryKey(),
  seasonId: text("season_id")
    .notNull()
    .references(() => seasons.id),
  personId: text("person_id")
    .notNull()
    .references(() => people.id),
  format: text("format").notNull(),
  partnerName: text("partner_name"),
  whoIKnow: text("who_i_know"),
  notes: text("notes"),
  sheetRowId: text("sheet_row_id"),
  status: text("status").notNull().default("pending"),
});

export const groups = sqliteTable("groups", {
  id: text("id").primaryKey(),
  seasonId: text("season_id")
    .notNull()
    .references(() => seasons.id),
  displayNumber: integer("display_number").notNull(),
  format: text("format").notNull(),
  whatsappInviteUrl: text("whatsapp_invite_url"),
  membershipsLocked: integer("memberships_locked", { mode: "boolean" }).notNull().default(false),
});

export const memberships = sqliteTable(
  "memberships",
  {
    id: text("id").primaryKey(),
    groupId: text("group_id")
      .notNull()
      .references(() => groups.id),
    personId: text("person_id")
      .notNull()
      .references(() => people.id),
    role: text("role").notNull().default("participant"),
  },
  (table) => [uniqueIndex("memberships_group_person").on(table.groupId, table.personId)],
);

export const hostUnits = sqliteTable("host_units", {
  id: text("id").primaryKey(),
  groupId: text("group_id")
    .notNull()
    .references(() => groups.id),
  kind: text("kind").notNull(),
  plusOneName: text("plus_one_name"),
});

export const hostUnitMembers = sqliteTable(
  "host_unit_members",
  {
    id: text("id").primaryKey(),
    hostUnitId: text("host_unit_id")
      .notNull()
      .references(() => hostUnits.id),
    personId: text("person_id")
      .notNull()
      .references(() => people.id),
  },
  (table) => [uniqueIndex("hum_unit_person").on(table.hostUnitId, table.personId)],
);

export const dinners = sqliteTable("dinners", {
  id: text("id").primaryKey(),
  groupId: text("group_id")
    .notNull()
    .references(() => groups.id),
  hostUnitId: text("host_unit_id")
    .notNull()
    .references(() => hostUnits.id),
  startsAt: text("starts_at"),
  address: text("address").notNull(),
  accessNotes: text("access_notes"),
  status: text("status").notNull().default("draft"),
  scoresRevealedAt: text("scores_revealed_at"),
  googleCalendarEventId: text("google_calendar_event_id"),
});

export const ballots = sqliteTable(
  "ballots",
  {
    id: text("id").primaryKey(),
    dinnerId: text("dinner_id")
      .notNull()
      .references(() => dinners.id),
    graderId: text("grader_id")
      .notNull()
      .references(() => people.id),
    food: integer("food").notNull(),
    hagasha: integer("hagasha").notNull(),
    hospitality: integer("hospitality").notNull(),
    general: integer("general").notNull(),
    submittedAt: text("submitted_at").notNull(),
  },
  (table) => [uniqueIndex("ballots_dinner_grader").on(table.dinnerId, table.graderId)],
);

export const polls = sqliteTable("polls", {
  id: text("id").primaryKey(),
  groupId: text("group_id")
    .notNull()
    .references(() => groups.id),
  dinnerId: text("dinner_id").references(() => dinners.id),
  lockedAt: text("locked_at"),
});

export const pollOptions = sqliteTable("poll_options", {
  id: text("id").primaryKey(),
  pollId: text("poll_id")
    .notNull()
    .references(() => polls.id),
  startsAt: text("starts_at").notNull(),
});

export const pollVotes = sqliteTable(
  "poll_votes",
  {
    id: text("id").primaryKey(),
    optionId: text("option_id")
      .notNull()
      .references(() => pollOptions.id),
    personId: text("person_id")
      .notNull()
      .references(() => people.id),
    choice: text("choice").notNull(),
  },
  (table) => [uniqueIndex("poll_votes_option_person").on(table.optionId, table.personId)],
);

export const media = sqliteTable("media", {
  id: text("id").primaryKey(),
  dinnerId: text("dinner_id")
    .notNull()
    .references(() => dinners.id),
  kind: text("kind").notNull(),
  storageKey: text("storage_key").notNull(),
  uploadedBy: text("uploaded_by").references(() => people.id),
  createdAt: text("created_at").notNull(),
});

export const tokens = sqliteTable("tokens", {
  id: text("id").primaryKey(),
  secret: text("secret").notNull().unique(),
  personId: text("person_id")
    .notNull()
    .references(() => people.id),
  scope: text("scope").notNull(),
  foreignId: text("foreign_id").notNull(),
  expiresAt: text("expires_at"),
});

export const acquaintances = sqliteTable("acquaintances", {
  id: text("id").primaryKey(),
  seasonId: text("season_id")
    .notNull()
    .references(() => seasons.id),
  personAId: text("person_a_id")
    .notNull()
    .references(() => people.id),
  personBId: text("person_b_id")
    .notNull()
    .references(() => people.id),
});

export const agentKeys = sqliteTable("agent_keys", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  prefix: text("prefix").notNull(),
  hash: text("hash").notNull(),
  scopes: text("scopes").notNull(),
  seasonIds: text("season_ids"),
  revokedAt: text("revoked_at"),
  createdAt: text("created_at").notNull(),
});

export const auditLogs = sqliteTable("audit_logs", {
  id: text("id").primaryKey(),
  agentKeyId: text("agent_key_id"),
  action: text("action").notNull(),
  seasonId: text("season_id"),
  createdAt: text("created_at").notNull(),
  meta: text("meta"),
});

export const backups = sqliteTable("backups", {
  id: text("id").primaryKey(),
  reason: text("reason").notNull(),
  storageKey: text("storage_key").notNull(),
  sizeBytes: integer("size_bytes").notNull(),
  createdAt: text("created_at").notNull(),
  agentKeyId: text("agent_key_id"),
});

export const idempotencyKeys = sqliteTable(
  "idempotency_keys",
  {
    id: text("id").primaryKey(),
    key: text("key").notNull(),
    agentKeyId: text("agent_key_id").notNull(),
    endpoint: text("endpoint").notNull(),
    requestHash: text("request_hash").notNull(),
    responseStatus: integer("response_status").notNull(),
    responseBody: text("response_body").notNull(),
    createdAt: text("created_at").notNull(),
  },
  (table) => [uniqueIndex("idem_key_agent_endpoint").on(table.key, table.agentKeyId, table.endpoint)],
);
