import { sql } from 'drizzle-orm';
import { pgTable, uuid, varchar, text, boolean, timestamp, integer, pgEnum } from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm';

// Enums
export const userStageEnum = pgEnum('user_stage', ['Idea', 'Prototype', 'Launched']);
export const postTypeEnum = pgEnum('post_type', ['startup', 'hackathon']);
export const memberRoleEnum = pgEnum('member_role', ['founder', 'member']);
export const applicationStatusEnum = pgEnum('application_status', ['pending', 'accepted', 'rejected']);

// Users table
export const users = pgTable('users', {
  id: uuid('id').primaryKey().defaultRandom(),
  email: varchar('email', { length: 255 }).notNull().unique(),
  name: varchar('name', { length: 255 }).notNull(),
  password: varchar('password', { length: 255 }),
  avatar: text('avatar'),
  college: varchar('college', { length: 255 }),
  city: varchar('city', { length: 255 }),
  bio: text('bio'),
  skills: text('skills').array().default(sql`'{}'`),
  joinStartup: boolean('join_startup').default(false),
  buildStartup: boolean('build_startup').default(false),
  joinHackathons: boolean('join_hackathons').default(false),
  googleId: varchar('google_id', { length: 255 }).unique(),
  emailVerified: boolean('email_verified').default(false),
  onboardingCompleted: boolean('onboarding_completed').default(false),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow(),
});

// Startups table
export const startups = pgTable('startups', {
  id: uuid('id').primaryKey().defaultRandom(),
  founderId: uuid('founder_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  name: varchar('name', { length: 255 }).notNull(),
  description: text('description').notNull(),
  logo: text('logo'),
  stage: userStageEnum('stage').notNull(),
  skillsNeeded: text('skills_needed').array().default(sql`'{}'`),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow(),
});

// Hackathons table
export const hackathons = pgTable('hackathons', {
  id: uuid('id').primaryKey().defaultRandom(),
  creatorId: uuid('creator_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  name: varchar('name', { length: 255 }).notNull(),
  description: text('description').notNull(),
  logo: text('logo'),
  teamSize: integer('team_size').notNull(),
  deadline: timestamp('deadline', { withTimezone: true }).notNull(),
  skillsNeeded: text('skills_needed').array().default(sql`'{}'`),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow(),
});

// Applications table
export const applications = pgTable('applications', {
  id: uuid('id').primaryKey().defaultRandom(),
  applicantId: uuid('applicant_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  postType: postTypeEnum('post_type').notNull(),
  postId: uuid('post_id').notNull(), // Generic reference to either startup or hackathon
  startupId: uuid('startup_id').references(() => startups.id, { onDelete: 'cascade' }),
  hackathonId: uuid('hackathon_id').references(() => hackathons.id, { onDelete: 'cascade' }),
  message: text('message').notNull(),
  status: applicationStatusEnum('status').default('pending'),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow(),
});

// Screening messages table
export const screeningMessages = pgTable('screening_messages', {
  id: uuid('id').primaryKey().defaultRandom(),
  applicationId: uuid('application_id').notNull().references(() => applications.id, { onDelete: 'cascade' }),
  senderId: uuid('sender_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  content: text('content').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow(),
});

// Team members table
export const teamMembers = pgTable('team_members', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  postType: postTypeEnum('post_type').notNull(),
  postId: uuid('post_id').notNull(), // Generic reference to either startup or hackathon
  startupId: uuid('startup_id').references(() => startups.id, { onDelete: 'cascade' }),
  hackathonId: uuid('hackathon_id').references(() => hackathons.id, { onDelete: 'cascade' }),
  role: memberRoleEnum('role').default('member'),
  joinedAt: timestamp('joined_at', { withTimezone: true }).defaultNow(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow(),
});

// Team spaces table
export const teamSpaces = pgTable('team_spaces', {
  id: uuid('id').primaryKey().defaultRandom(),
  postType: postTypeEnum('post_type').notNull(),
  postId: uuid('post_id').notNull(), // Generic reference to either startup or hackathon
  startupId: uuid('startup_id').references(() => startups.id, { onDelete: 'cascade' }),
  hackathonId: uuid('hackathon_id').references(() => hackathons.id, { onDelete: 'cascade' }),
  name: varchar('name', { length: 255 }).notNull(),
  description: text('description'),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow(),
});

// Space messages table
export const spaceMessages = pgTable('space_messages', {
  id: uuid('id').primaryKey().defaultRandom(),
  spaceId: uuid('space_id').notNull().references(() => teamSpaces.id, { onDelete: 'cascade' }),
  senderId: uuid('sender_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  content: text('content').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow(),
});

// Space links table
export const spaceLinks = pgTable('space_links', {
  id: uuid('id').primaryKey().defaultRandom(),
  spaceId: uuid('space_id').notNull().references(() => teamSpaces.id, { onDelete: 'cascade' }),
  creatorId: uuid('creator_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  title: varchar('title', { length: 255 }).notNull(),
  url: text('url').notNull(),
  description: text('description'),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow(),
});

// Space tasks table
export const spaceTasks = pgTable('space_tasks', {
  id: uuid('id').primaryKey().defaultRandom(),
  spaceId: uuid('space_id').notNull().references(() => teamSpaces.id, { onDelete: 'cascade' }),
  creatorId: uuid('creator_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  title: varchar('title', { length: 255 }).notNull(),
  description: text('description'),
  completed: boolean('completed').default(false),
  completedBy: uuid('completed_by').references(() => users.id),
  completedAt: timestamp('completed_at', { withTimezone: true }),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow(),
});

// Relations
export const usersRelations = relations(users, ({ many }) => ({
  startups: many(startups),
  hackathons: many(hackathons),
  applications: many(applications),
  teamMemberships: many(teamMembers),
  sentScreeningMessages: many(screeningMessages),
  sentSpaceMessages: many(spaceMessages),
  createdSpaceLinks: many(spaceLinks),
  createdSpaceTasks: many(spaceTasks),
}));

export const startupsRelations = relations(startups, ({ one, many }) => ({
  founder: one(users, {
    fields: [startups.founderId],
    references: [users.id],
  }),
  applications: many(applications),
  teamMembers: many(teamMembers),
  teamSpace: one(teamSpaces),
}));

export const hackathonsRelations = relations(hackathons, ({ one, many }) => ({
  creator: one(users, {
    fields: [hackathons.creatorId],
    references: [users.id],
  }),
  applications: many(applications),
  teamMembers: many(teamMembers),
  teamSpace: one(teamSpaces),
}));

export const applicationsRelations = relations(applications, ({ one, many }) => ({
  applicant: one(users, {
    fields: [applications.applicantId],
    references: [users.id],
  }),
  startup: one(startups, {
    fields: [applications.startupId],
    references: [startups.id],
  }),
  hackathon: one(hackathons, {
    fields: [applications.hackathonId],
    references: [hackathons.id],
  }),
  screeningMessages: many(screeningMessages),
}));

export const teamMembersRelations = relations(teamMembers, ({ one }) => ({
  user: one(users, {
    fields: [teamMembers.userId],
    references: [users.id],
  }),
  startup: one(startups, {
    fields: [teamMembers.startupId],
    references: [startups.id],
  }),
  hackathon: one(hackathons, {
    fields: [teamMembers.hackathonId],
    references: [hackathons.id],
  }),
}));

export const teamSpacesRelations = relations(teamSpaces, ({ one, many }) => ({
  startup: one(startups, {
    fields: [teamSpaces.startupId],
    references: [startups.id],
  }),
  hackathon: one(hackathons, {
    fields: [teamSpaces.hackathonId],
    references: [hackathons.id],
  }),
  messages: many(spaceMessages),
  links: many(spaceLinks),
  tasks: many(spaceTasks),
}));

export const spaceMessagesRelations = relations(spaceMessages, ({ one }) => ({
  space: one(teamSpaces, {
    fields: [spaceMessages.spaceId],
    references: [teamSpaces.id],
  }),
  sender: one(users, {
    fields: [spaceMessages.senderId],
    references: [users.id],
  }),
}));

export const spaceLinksRelations = relations(spaceLinks, ({ one }) => ({
  space: one(teamSpaces, {
    fields: [spaceLinks.spaceId],
    references: [teamSpaces.id],
  }),
  creator: one(users, {
    fields: [spaceLinks.creatorId],
    references: [users.id],
  }),
}));

export const spaceTasksRelations = relations(spaceTasks, ({ one }) => ({
  space: one(teamSpaces, {
    fields: [spaceTasks.spaceId],
    references: [teamSpaces.id],
  }),
  creator: one(users, {
    fields: [spaceTasks.creatorId],
    references: [users.id],
  }),
  completedByUser: one(users, {
    fields: [spaceTasks.completedBy],
    references: [users.id],
  }),
}));

// Export types
export type User = typeof users.$inferSelect;
export type NewUser = typeof users.$inferInsert;
export type Startup = typeof startups.$inferSelect;
export type NewStartup = typeof startups.$inferInsert;
export type Hackathon = typeof hackathons.$inferSelect;
export type NewHackathon = typeof hackathons.$inferInsert;
export type Application = typeof applications.$inferSelect;
export type NewApplication = typeof applications.$inferInsert;
export type TeamMember = typeof teamMembers.$inferSelect;
export type NewTeamMember = typeof teamMembers.$inferInsert;
export type TeamSpace = typeof teamSpaces.$inferSelect;
export type NewTeamSpace = typeof teamSpaces.$inferInsert;
export type SpaceMessage = typeof spaceMessages.$inferSelect;
export type NewSpaceMessage = typeof spaceMessages.$inferInsert;
export type SpaceLink = typeof spaceLinks.$inferSelect;
export type NewSpaceLink = typeof spaceLinks.$inferInsert;
export type SpaceTask = typeof spaceTasks.$inferSelect;
export type NewSpaceTask = typeof spaceTasks.$inferInsert;
export type ScreeningMessage = typeof screeningMessages.$inferSelect;
export type NewScreeningMessage = typeof screeningMessages.$inferInsert;