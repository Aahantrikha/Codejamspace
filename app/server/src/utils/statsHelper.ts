import { count } from 'drizzle-orm';
import { db, users, startups, hackathons, applications } from '../db/index.js';
// import { messageBroadcastService } from '../services/MessageBroadcastService.js';

/**
 * Get current platform statistics
 */
export async function getStats() {
  const [usersCount, startupsCount, hackathonsCount, applicationsCount] = await Promise.all([
    db.select({ count: count() }).from(users),
    db.select({ count: count() }).from(startups),
    db.select({ count: count() }).from(hackathons),
    db.select({ count: count() }).from(applications),
  ]);

  return {
    users: usersCount[0].count,
    startups: startupsCount[0].count,
    hackathons: hackathonsCount[0].count,
    applications: applicationsCount[0].count,
  };
}

/**
 * Broadcast stats update to all connected users
 */
export async function broadcastStatsUpdate() {
  try {
    const stats = await getStats();
    // messageBroadcastService.broadcastStatsUpdate(stats);
    console.log('Stats updated:', stats);
  } catch (error) {
    console.error('Failed to broadcast stats update:', error);
  }
}