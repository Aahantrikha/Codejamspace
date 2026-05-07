import { eq, and, or, inArray, desc } from 'drizzle-orm';
import { db, applications, screeningMessages, users, startups, hackathons } from '../db/index.js';

export interface ScreeningChatParticipants {
  founderId: string;
  applicantId: string;
}

export interface ScreeningChatDetails {
  id: string;
  applicationId: string;
  founderId: string;
  applicantId: string;
  postType: 'startup' | 'hackathon';
  postId: string;
  postName: string;
  status: string;
  createdAt: Date;
  founder?: {
    id: string;
    name: string;
    email: string;
    avatar?: string;
  };
  applicant?: {
    id: string;
    name: string;
    email: string;
    avatar?: string;
  };
  application?: {
    post?: {
      name: string;
      postType: string;
    };
  };
}

export class ScreeningChatService {
  /**
   * Create a screening chat when an application is accepted
   * This is triggered automatically when a founder accepts an application
   * 
   * @param applicationId - The ID of the accepted application
   * @returns The screening chat details including participants
   * @throws Error if application not found or not accepted
   */
  async createScreeningChat(applicationId: string): Promise<ScreeningChatDetails> {
    // Get application details
    const [application] = await db.select()
      .from(applications)
      .where(eq(applications.id, applicationId))
      .limit(1);

    if (!application) {
      throw new Error('Application not found');
    }

    if (application.status !== 'accepted') {
      throw new Error('Application must be accepted to create screening chat');
    }

    // Get founder/creator ID based on post type
    let founderId: string;
    let postName: string;

    if (application.postType === 'startup') {
      const [startup] = await db.select()
        .from(startups)
        .where(eq(startups.id, application.postId))
        .limit(1);

      if (!startup) {
        throw new Error('Startup not found');
      }

      founderId = startup.founderId;
      postName = startup.name;
    } else {
      const [hackathon] = await db.select()
        .from(hackathons)
        .where(eq(hackathons.id, application.postId))
        .limit(1);

      if (!hackathon) {
        throw new Error('Hackathon not found');
      }

      founderId = hackathon.creatorId;
      postName = hackathon.name;
    }

    // Return screening chat details
    // Note: The screening chat is implicitly created by the accepted application
    // No separate chat entity is needed - the application itself represents the chat
    return {
      id: application.id,
      applicationId: application.id,
      founderId,
      applicantId: application.applicantId,
      postType: application.postType as 'startup' | 'hackathon',
      postId: application.postId,
      postName,
      status: application.status,
      createdAt: application.createdAt,
    };
  }

  /**
   * Get screening chat details with authorization check
   * Only the founder and applicant can access the screening chat
   * 
   * @param applicationId - The ID of the application (screening chat)
   * @param userId - The ID of the user requesting access
   * @returns The screening chat details
   * @throws Error if unauthorized or chat not found
   */
  async getScreeningChat(applicationId: string, userId: string): Promise<ScreeningChatDetails> {
    // Get application details
    const [application] = await db.select()
      .from(applications)
      .where(eq(applications.id, applicationId))
      .limit(1);

    if (!application) {
      throw new Error('Screening chat not found');
    }

    // Get founder/creator ID and post name based on post type
    let founderId: string;
    let postName: string;

    if (application.postType === 'startup') {
      const [startup] = await db.select()
        .from(startups)
        .where(eq(startups.id, application.postId))
        .limit(1);

      if (!startup) {
        throw new Error('Startup not found');
      }

      founderId = startup.founderId;
      postName = startup.name;
    } else {
      const [hackathon] = await db.select()
        .from(hackathons)
        .where(eq(hackathons.id, application.postId))
        .limit(1);

      if (!hackathon) {
        throw new Error('Hackathon not found');
      }

      founderId = hackathon.creatorId;
      postName = hackathon.name;
    }

    // Authorization check: only founder and applicant can access
    if (userId !== founderId && userId !== application.applicantId) {
      throw new Error('Access denied: You are not authorized to access this screening chat');
    }

    // Get founder and applicant details
    const [founderUser] = await db.select()
      .from(users)
      .where(eq(users.id, founderId))
      .limit(1);

    const [applicantUser] = await db.select()
      .from(users)
      .where(eq(users.id, application.applicantId))
      .limit(1);

    return {
      id: application.id,
      applicationId: application.id,
      founderId,
      applicantId: application.applicantId,
      postType: application.postType as 'startup' | 'hackathon',
      postId: application.postId,
      postName,
      status: application.status,
      createdAt: application.createdAt,
      founder: founderUser ? {
        id: founderUser.id,
        name: founderUser.name,
        email: founderUser.email,
        avatar: founderUser.avatar || undefined,
      } : undefined,
      applicant: applicantUser ? {
        id: applicantUser.id,
        name: applicantUser.name,
        email: applicantUser.email,
        avatar: applicantUser.avatar || undefined,
      } : undefined,
      application: {
        post: {
          name: postName,
          postType: application.postType,
        },
      },
    };
  }

  /**
   * Get all screening chats for a user (as founder or applicant)
   * 
   * @param userId - The ID of the user
   * @returns Array of screening chat details
   */
  async getUserScreeningChats(userId: string): Promise<ScreeningChatDetails[]> {
    // Get all accepted applications where user is applicant
    const applicantApplications = await db.select()
      .from(applications)
      .where(
        and(
          eq(applications.applicantId, userId),
          eq(applications.status, 'accepted')
        )
      );

    // Get all accepted applications for user's posts (as founder)
    const userStartups = await db.select({ id: startups.id })
      .from(startups)
      .where(eq(startups.founderId, userId));

    const userHackathons = await db.select({ id: hackathons.id })
      .from(hackathons)
      .where(eq(hackathons.creatorId, userId));

    const startupIds = userStartups.map(s => s.id);
    const hackathonIds = userHackathons.map(h => h.id);

    let founderApplications: any[] = [];

    if (startupIds.length > 0 || hackathonIds.length > 0) {
      const conditions = [];
      if (startupIds.length > 0) {
        conditions.push(
          and(
            eq(applications.postType, 'startup'),
            inArray(applications.postId, startupIds)
          )
        );
      }
      if (hackathonIds.length > 0) {
        conditions.push(
          and(
            eq(applications.postType, 'hackathon'),
            inArray(applications.postId, hackathonIds)
          )
        );
      }

      founderApplications = await db.select()
        .from(applications)
        .where(
          and(
            eq(applications.status, 'accepted'),
            or(...conditions)
          )
        );
    }

    // Combine and deduplicate
    const allApplications = [...applicantApplications, ...founderApplications];
    const uniqueApplications = Array.from(
      new Map(allApplications.map(app => [app.id, app])).values()
    );

    // Convert to screening chat details
    const screeningChats = await Promise.all(
      uniqueApplications.map(async (app: any) => {
        let founderId: string;
        let postName: string;

        if (app.postType === 'startup') {
          const [startup] = await db.select()
            .from(startups)
            .where(eq(startups.id, app.postId))
            .limit(1);
          founderId = startup?.founderId || '';
          postName = startup?.name || '';
        } else {
          const [hackathon] = await db.select()
            .from(hackathons)
            .where(eq(hackathons.id, app.postId))
            .limit(1);
          founderId = hackathon?.creatorId || '';
          postName = hackathon?.name || '';
        }

        // Get founder and applicant details
        const [founderUser] = await db.select()
          .from(users)
          .where(eq(users.id, founderId))
          .limit(1);

        const [applicantUser] = await db.select()
          .from(users)
          .where(eq(users.id, app.applicantId))
          .limit(1);

        // Get last message for this chat
        const [lastMessage] = await db.select()
          .from(screeningMessages)
          .where(eq(screeningMessages.applicationId, app.id))
          .orderBy(desc(screeningMessages.createdAt))
          .limit(1);

        return {
          id: app.id,
          applicationId: app.id,
          founderId,
          applicantId: app.applicantId,
          postType: app.postType as 'startup' | 'hackathon',
          postId: app.postId,
          postName,
          status: app.status,
          createdAt: app.createdAt || new Date(),
          founder: founderUser ? {
            id: founderUser.id,
            name: founderUser.name,
            email: founderUser.email,
            avatar: founderUser.avatar || undefined,
          } : undefined,
          applicant: applicantUser ? {
            id: applicantUser.id,
            name: applicantUser.name,
            email: applicantUser.email,
            avatar: applicantUser.avatar || undefined,
          } : undefined,
          application: {
            post: {
              name: postName,
              postType: app.postType,
            },
          },
          lastMessage: lastMessage ? {
            content: lastMessage.content,
            createdAt: lastMessage.createdAt,
            senderId: lastMessage.senderId,
          } : undefined,
        };
      })
    );

    return screeningChats;
  }

  /**
   * Validate if a user is authorized to access a screening chat
   * 
   * @param applicationId - The ID of the application (screening chat)
   * @param userId - The ID of the user to validate
   * @returns Object with authorization status and participants
   */
  async validateScreeningChatAccess(
    applicationId: string,
    userId: string
  ): Promise<{ authorized: boolean; participants?: ScreeningChatParticipants }> {
    try {
      const chat = await this.getScreeningChat(applicationId, userId);
      return {
        authorized: true,
        participants: {
          founderId: chat.founderId,
          applicantId: chat.applicantId,
        },
      };
    } catch (error) {
      return { authorized: false };
    }
  }
}

export const screeningChatService = new ScreeningChatService();