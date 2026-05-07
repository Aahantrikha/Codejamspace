// Export database connection and schema
export { db, connectDB } from './connection.js';
export * from './schema.js';
export * from './validation.js';

// Re-export specific tables for explicit imports
export { 
  users, 
  startups, 
  hackathons, 
  applications, 
  teamMembers, 
  teamSpaces, 
  spaceMessages, 
  spaceLinks, 
  spaceTasks, 
  screeningMessages 
} from './schema.js';

// Export types for TypeScript
export type {
  User,
  NewUser,
  Startup,
  NewStartup,
  Hackathon,
  NewHackathon,
  Application,
  NewApplication,
  TeamMember,
  NewTeamMember,
  TeamSpace,
  NewTeamSpace,
  SpaceMessage,
  NewSpaceMessage,
  SpaceLink,
  NewSpaceLink,
  SpaceTask,
  NewSpaceTask,
  ScreeningMessage,
  NewScreeningMessage
} from './schema.js';
