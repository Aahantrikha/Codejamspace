import { eq, asc, desc, count } from 'drizzle-orm';
import { db, spaceMessages, teamSpaces, users } from '../db/index.js';
import { BuilderSpaceService } from './BuilderSpaceService.js';
import { messageBroadcastService, MessageType } from './MessageBroadcastService.js';
import DOMPurify from 'isomorphic-dompurify';

export interface GroupMessage {
  id: string;
  spaceId: string;
  senderId: string;
  senderName: string;
  content: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface SendGroupMessageParams {
  spaceId: string;
  senderId: string;
  content: string;
}

export class GroupChatService {
  private builderSpaceService: BuilderSpaceService;

  constructor() {
    this.builderSpaceService = new BuilderSpaceService();
  }

  /**
   * Validate and sanitize message content
   * Removes potentially harmful content and ensures message is not empty
   * 
   * @param content - The raw message content
   * @returns Sanitized content
   * @throws Error if content is empty after sanitization
   */
  private validateAndSanitizeContent(content: string): string {
    // Trim whitespace
    const trimmed = content.trim();

    if (!trimmed) {
      throw new Error('Message content cannot be empty');
    }

    // Sanitize HTML/XSS content
    const sanitized = DOMPurify.sanitize(trimmed, {
      ALLOWED_TAGS: [], // Strip all HTML tags
      ALLOWED_ATTR: [], // Strip all attributes
      KEEP_CONTENT: true, // Keep text content
    });

    if (!sanitized.trim()) {
      throw new Error('Message content cannot be empty after sanitization');
    }

    // Limit message length
    const maxLength = 5000;
    if (sanitized.length > maxLength) {
      throw new Error(`Message content cannot exceed ${maxLength} characters`);
    }

    return sanitized;
  }

  /**
   * Send a group message with team member validation
   * Only team members can send messages in the Builder Space
   * 
   * @param params - Message parameters including spaceId, senderId, and content
   * @returns The created message with sender information
   * @throws Error if unauthorized or validation fails
   */
  async sendGroupMessage(params: SendGroupMessageParams): Promise<GroupMessage> {
    const { spaceId, senderId, content } = params;

    // Get the space to validate it exists and get post info
    const [space] = await db.select()
      .from(teamSpaces)
      .where(eq(teamSpaces.id, spaceId))
      .limit(1);

    if (!space) {
      throw new Error('Builder Space not found');
    }

    // Validate authorization - only team members can send messages
    const isAuthorized = await this.builderSpaceService.validateTeamMemberAccess(
      senderId,
      space.postType as 'startup' | 'hackathon',
      space.postId
    );

    if (!isAuthorized) {
      throw new Error('Access denied: You are not authorized to send messages in this Builder Space');
    }

    // Validate and sanitize content
    const sanitizedContent = this.validateAndSanitizeContent(content);

    // Get sender information
    const [sender] = await db.select()
      .from(users)
      .where(eq(users.id, senderId))
      .limit(1);

    if (!sender) {
      throw new Error('Sender not found');
    }

    // Create message
    const [message] = await db.insert(spaceMessages).values({
      spaceId,
      senderId,
      content: sanitizedContent,
    } as any).returning();

    const messageData: GroupMessage = {
      id: message.id,
      spaceId,
      senderId,
      senderName: sender.name,
      content: sanitizedContent,
      createdAt: message.createdAt as Date,
      updatedAt: message.updatedAt as Date,
    };

    // Broadcast message to all team members in real-time (excluding sender)
    await messageBroadcastService.broadcastGroupMessage(
      spaceId,
      {
        type: MessageType.GROUP_MESSAGE,
        payload: messageData,
        timestamp: message.createdAt,
        senderId,
      },
      senderId // Exclude sender from broadcast
    );

    return messageData;
  }

  /**
   * Get group message history with team member authorization
   * Returns messages in chronological order (oldest first)
   * 
   * @param spaceId - The ID of the Builder Space
   * @param userId - The ID of the user requesting messages
   * @returns Array of messages with sender information
   * @throws Error if unauthorized
   */
  async getGroupMessages(spaceId: string, userId: string): Promise<GroupMessage[]> {
    // Get the space to validate it exists and get post info
    const [space] = await db.select()
      .from(teamSpaces)
      .where(eq(teamSpaces.id, spaceId))
      .limit(1);

    if (!space) {
      throw new Error('Builder Space not found');
    }

    // Validate authorization - only team members can view messages
    const isAuthorized = await this.builderSpaceService.validateTeamMemberAccess(
      userId,
      space.postType as 'startup' | 'hackathon',
      space.postId
    );

    if (!isAuthorized) {
      throw new Error('Access denied: You are not authorized to view messages in this Builder Space');
    }

    // Get messages with sender information
    const messages = await db.select({
      id: spaceMessages.id,
      spaceId: spaceMessages.spaceId,
      senderId: spaceMessages.senderId,
      content: spaceMessages.content,
      createdAt: spaceMessages.createdAt,
      updatedAt: spaceMessages.updatedAt,
      senderName: users.name,
    })
    .from(spaceMessages)
    .leftJoin(users, eq(spaceMessages.senderId, users.id))
    .where(eq(spaceMessages.spaceId, spaceId))
    .orderBy(asc(spaceMessages.createdAt)); // Chronological order (oldest first)

    return messages.map((msg) => ({
      id: msg.id,
      spaceId: msg.spaceId,
      senderId: msg.senderId,
      senderName: msg.senderName || 'Unknown User',
      content: msg.content,
      createdAt: msg.createdAt as Date,
      updatedAt: msg.updatedAt as Date,
    }));
  }

  /**
   * Get the most recent message in a Builder Space
   * Useful for displaying chat previews
   * 
   * @param spaceId - The ID of the Builder Space
   * @param userId - The ID of the user requesting the message
   * @returns The most recent message or null if no messages exist
   * @throws Error if unauthorized
   */
  async getLatestMessage(spaceId: string, userId: string): Promise<GroupMessage | null> {
    // Get the space to validate it exists and get post info
    const [space] = await db.select()
      .from(teamSpaces)
      .where(eq(teamSpaces.id, spaceId))
      .limit(1);

    if (!space) {
      throw new Error('Builder Space not found');
    }

    // Validate authorization
    const isAuthorized = await this.builderSpaceService.validateTeamMemberAccess(
      userId,
      space.postType as 'startup' | 'hackathon',
      space.postId
    );

    if (!isAuthorized) {
      throw new Error('Access denied: You are not authorized to view messages in this Builder Space');
    }

    // Get most recent message
    const [message] = await db.select({
      id: spaceMessages.id,
      spaceId: spaceMessages.spaceId,
      senderId: spaceMessages.senderId,
      content: spaceMessages.content,
      createdAt: spaceMessages.createdAt,
      updatedAt: spaceMessages.updatedAt,
      senderName: users.name,
    })
    .from(spaceMessages)
    .leftJoin(users, eq(spaceMessages.senderId, users.id))
    .where(eq(spaceMessages.spaceId, spaceId))
    .orderBy(desc(spaceMessages.createdAt))
    .limit(1);

    if (!message) {
      return null;
    }

    return {
      id: message.id,
      spaceId: message.spaceId,
      senderId: message.senderId,
      senderName: message.senderName || 'Unknown User',
      content: message.content,
      createdAt: message.createdAt as Date,
      updatedAt: message.updatedAt as Date,
    };
  }

  /**
   * Get message count for a Builder Space
   * Useful for displaying message counts or activity indicators
   * 
   * @param spaceId - The ID of the Builder Space
   * @param userId - The ID of the user requesting the count
   * @returns The number of messages in the Builder Space
   * @throws Error if unauthorized
   */
  async getMessageCount(spaceId: string, userId: string): Promise<number> {
    // Get the space to validate it exists and get post info
    const [space] = await db.select()
      .from(teamSpaces)
      .where(eq(teamSpaces.id, spaceId))
      .limit(1);

    if (!space) {
      throw new Error('Builder Space not found');
    }

    // Validate authorization
    const isAuthorized = await this.builderSpaceService.validateTeamMemberAccess(
      userId,
      space.postType as 'startup' | 'hackathon',
      space.postId
    );

    if (!isAuthorized) {
      throw new Error('Access denied: You are not authorized to view this Builder Space');
    }

    // Count messages
    const [result] = await db.select({ count: count() })
      .from(spaceMessages)
      .where(eq(spaceMessages.spaceId, spaceId));

    return result.count;
  }
}

export const groupChatService = new GroupChatService();