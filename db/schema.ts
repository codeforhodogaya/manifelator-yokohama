import { index, integer, primaryKey, sqliteTable, text } from 'drizzle-orm/sqlite-core';
export const activityWorkspaces=sqliteTable('activity_workspaces',{
 userId:text('user_id').primaryKey().notNull(),
 data:text('data').notNull(),
 revision:integer('revision').notNull().default(1),
 updatedAt:text('updated_at').notNull()
});
export const dialogueOffices=sqliteTable('dialogue_offices',{
 code:text('code').primaryKey().notNull(),ownerId:text('owner_id').notNull().unique(),name:text('name').notNull(),guidance:text('guidance').notNull(),themes:text('themes').notNull(),updatedAt:text('updated_at').notNull()
});
export const dialogueMembers=sqliteTable('dialogue_members',{
 officeCode:text('office_code').notNull(),userId:text('user_id').notNull(),name:text('name').notNull(),note:text('note').notNull(),status:text('status').notNull(),updatedAt:text('updated_at').notNull()
},t=>[primaryKey({columns:[t.officeCode,t.userId]}),index('dialogue_members_user').on(t.userId)]);
export const dialogueThreads=sqliteTable('dialogue_threads',{
 id:text('id').primaryKey().notNull(),officeCode:text('office_code').notNull(),userId:text('user_id').notNull(),themeId:text('theme_id').notNull(),themeTitle:text('theme_title').notNull(),title:text('title').notNull(),status:text('status').notNull(),ownerSeen:text('owner_seen').notNull(),citizenSeen:text('citizen_seen').notNull(),updatedAt:text('updated_at').notNull()
},t=>[index('dialogue_threads_office_updated').on(t.officeCode,t.updatedAt),index('dialogue_threads_participant').on(t.officeCode,t.userId,t.updatedAt)]);
export const dialogueMessages=sqliteTable('dialogue_messages',{
 id:text('id').primaryKey().notNull(),threadId:text('thread_id').notNull(),role:text('role').notNull(),body:text('body').notNull(),createdAt:text('created_at').notNull()
},t=>[index('dialogue_messages_thread_date').on(t.threadId,t.createdAt)]);

export const githubPublications=sqliteTable('github_publications',{
 userId:text('user_id').primaryKey().notNull(),namespace:text('namespace').notNull().unique(),repository:text('repository').notNull(),pagesBase:text('pages_base').notNull(),pendingPr:integer('pending_pr'),activeRequest:text('active_request'),lastAttempt:integer('last_attempt').notNull().default(0)
});
export const githubRequests=sqliteTable('github_requests',{
 id:text('id').primaryKey().notNull(),userId:text('user_id').notNull(),branch:text('branch').notNull(),status:text('status').notNull(),prNumber:integer('pr_number')
});

export const manifestoRegistry=sqliteTable('manifesto_registry',{
 id:text('id').primaryKey().notNull(),data:text('data').notNull(),revision:integer('revision').notNull().default(0),updatedAt:text('updated_at').notNull()
});
export const manifestoRegistryHistory=sqliteTable('manifesto_registry_history',{
 id:text('id').primaryKey().notNull(),recordId:text('record_id').notNull(),data:text('data').notNull(),actor:text('actor').notNull(),createdAt:text('created_at').notNull()
},t=>[index('manifesto_registry_history_record').on(t.recordId,t.createdAt)]);
export const manifestoCitizenComments=sqliteTable('manifesto_citizen_comments',{
 id:text('id').primaryKey().notNull(),recordId:text('record_id').notNull(),userId:text('user_id').notNull(),body:text('body').notNull(),status:text('status').notNull(),createdAt:text('created_at').notNull(),updatedAt:text('updated_at').notNull()
},t=>[index('manifesto_comments_record').on(t.recordId,t.createdAt),index('manifesto_comments_user').on(t.userId,t.createdAt)]);
export const manifestoMapSubmissions=sqliteTable('manifesto_map_submissions',{
 id:text('id').primaryKey().notNull(),userId:text('user_id').notNull(),localPolicyId:text('local_policy_id').notNull(),data:text('data').notNull(),status:text('status').notNull(),withdrawn:integer('withdrawn').notNull().default(0),updatedAt:text('updated_at').notNull()
},t=>[index('manifesto_map_owner_policy').on(t.userId,t.localPolicyId),index('manifesto_map_pending').on(t.status)]);
