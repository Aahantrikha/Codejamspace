import { eq, and } from 'drizzle-orm';
import { db, spaceLinks, teamSpaces, users } from '../db/index.js';
import { BuilderSpaceService } from './BuilderSpaceService.js';
import { URLValidationService } from './URLValidationService.js';

export interface SharedLink {
  id: string;
  spaceId: string;
  creatorId: string;
  creatorName: string;
  title: string;
  url: string;
  description?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface AddSharedLinkParams {
  spaceId: string;
  creatorId: string;
  title: string;
  url: string;
  description?: string;
}

export class SharedLinkService {
  private builderSpaceService: BuilderSpaceService;
  private urlValidationService: URLValidationService;

  constructor() {
    this.builderSpaceService = new BuilderSpaceService();
    this.urlValidationService = new URLValidationService();
  }

  /**
   * Add a shared link to a Builder Space with validation
   * Only team members can add links
   * 
   * @param params - Link parameters including spaceId, creatorId, title, url, and description
   * @returns The created link with creator information
   * @throws Error if unauthorized or validation fails
   */
  async addSharedLink(params: AddSharedLinkParams): Promise<SharedLink> {
    const { spaceId, creatorId, title, url, description } = params;

    // Get the space to validate it exists and get post info
    const [space] = await db.select()
      .from(teamSpaces)
      .where(eq(teamSpaces.id, spaceId))
      .limit(1);

    if (!space) {
      throw new Error('Builder Space not found');
    }

    // Validate authorization - only team members can add links
    const isAuthorized = await this.builderSpaceService.validateTeamMemberAccess(
      creatorId,
      space.postType as 'startup' | 'hackathon',
      space.postId
    );

    if (!isAuthorized) {
      throw new Error('Access denied: You are not authorized to add links to this Builder Space');
    }

    // Validate URL
    const urlValidation = this.urlValidationService.validateURL(url);
    if (!urlValidation.isValid) {
      throw new Error(`Invalid URL: ${urlValidation.error}`);
    }

    // Validate title
    if (!title || title.trim().length === 0) {
      throw new Error('Link title is required');
    }

    if (title.length > 200) {
      throw new Error('Link title cannot exceed 200 characters');
    }

    // Validate description if provided
    if (description && description.length > 1000) {
      throw new Error('Link description cannot exceed 1000 characters');
    }

    // Get creator information
    const [creator] = await db.select()
      .from(users)
      .where(eq(users.id, creatorId))
      .limit(1);

    if (!creator) {
      throw new Error('Creator not found');
    }

    // Create link
    const [link] = await db.insert(spaceLinks).values({
      spaceId,
      creatorId,
      title: title.trim(),
      url: urlValidation.sanitizedURL!,
      description: description?.trim() || null,
    } as any).returning();

    return {
      id: link.id,
      spaceId: link.spaceId,
      creatorId: link.creatorId,
      creatorName: creator.name,
      title: link.title,
      url: link.url,
      description: link.description || undefined,
      createdAt: link.createdAt,
      updatedAt: link.updatedAt,
    };
  }

  /**
   * Get all shared links in a Builder Space with team member authorization
   * Returns links in reverse chronological order (newest first)
   * 
   * @param spaceId - The ID of the Builder Space
   * @param userId - The ID of the user requesting links
   * @returns Array of links with creator information
   * @throws Error if unauthorized
   */
  async getSharedLinks(spaceId: string, userId: string): Promise<SharedLink[]> {
    // Get the space to validate it exists and get post info
    const [space] = await db.select()
      .from(teamSpaces)
      .where(eq(teamSpaces.id, spaceId))
      .limit(1);

    if (!space) {
      throw new Error('Builder Space not found');
    }

    // Validate authorization - only team members can view links
    const isAuthorized = await this.builderSpaceService.validateTeamMemberAccess(
      userId,
      space.postType as 'startup' | 'hackathon',
      space.postId
    );

    if (!isAuthorized) {
      throw new Error('Access denied: You are not authorized to view links in this Builder Space');
    }

    // Get links with creator information
    const links = await db.select({
      id: spaceLinks.id,
      spaceId: spaceLinks.spaceId,
      creatorId: spaceLinks.creatorId,
      title: spaceLinks.title,
      url: spaceLinks.url,
      description: spaceLinks.description,
      createdAt: spaceLinks.createdAt,
      updatedAt: spaceLinks.updatedAt,
      creatorName: users.name,
    })
    .from(spaceLinks)
    .leftJoin(users, eq(spaceLinks.creatorId, users.id))
    .where(eq(spaceLinks.spaceId, spaceId))
    .orderBy(spaceLinks.createdAt); // Newest first

    return links.map((link) => ({
      id: link.id,
      spaceId: link.spaceId,
      creatorId: link.creatorId,
      creatorName: link.creatorName || 'Unknown User',
      title: link.title,
      url: link.url,
      description: link.description || undefined,
      createdAt: link.createdAt,
      updatedAt: link.updatedAt,
    }));
  }

  /**
   * Remove a shared link with authorization check
   * Only the creator or team founders can remove links
   * 
   * @param linkId - The ID of the link to remove
   * @param userId - The ID of the user requesting removal
   * @throws Error if unauthorized or link not found
   */
  async removeSharedLink(linkId: string, userId: string): Promise<void> {
    // Get the link to validate it exists and get space info
    const [link] = await db.select({
      id: spaceLinks.id,
      spaceId: spaceLinks.spaceId,
      creatorId: spaceLinks.creatorId,
      postType: teamSpaces.postType,
      postId: teamSpaces.postId,
    })
    .from(spaceLinks)
    .leftJoin(teamSpaces, eq(spaceLinks.spaceId, teamSpaces.id))
    .where(eq(spaceLinks.id, linkId))
    .limit(1);

    if (!link) {
      throw new Error('Shared link not found');
    }

    // Check if user is the creator
    if (link.creatorId === userId) {
      // Creator can always remove their own links
      await db.delete(spaceLinks).where(eq(spaceLinks.id, linkId));
      return;
    }

    // Check if user is a team member (for additional authorization if needed)
    const isAuthorized = await this.builderSpaceService.validateTeamMemberAccess(
      userId,
      link.postType as 'startup' | 'hackathon',
      link.postId
    );

    if (!isAuthorized) {
      throw new Error('Access denied: You are not authorized to remove links from this Builder Space');
    }

    // For now, only creators can remove their own links
    // You could extend this to allow founders to remove any link
    throw new Error('Access denied: You can only remove links that you created');
  }

  /**
   * Get a specific shared link with authorization check
   * 
   * @param linkId - The ID of the link to get
   * @param userId - The ID of the user requesting the link
   * @returns The link with creator information
   * @throws Error if unauthorized or link not found
   */
  async getSharedLink(linkId: string, userId: string): Promise<SharedLink> {
    // Get the link with space and creator information
    const [link] = await db.select({
      id: spaceLinks.id,
      spaceId: spaceLinks.spaceId,
      creatorId: spaceLinks.creatorId,
      title: spaceLinks.title,
      url: spaceLinks.url,
      description: spaceLinks.description,
      createdAt: spaceLinks.createdAt,
      updatedAt: spaceLinks.updatedAt,
      creatorName: users.name,
      postType: teamSpaces.postType,
      postId: teamSpaces.postId,
    })
    .from(spaceLinks)
    .leftJoin(users, eq(spaceLinks.creatorId, users.id))
    .leftJoin(teamSpaces, eq(spaceLinks.spaceId, teamSpaces.id))
    .where(eq(spaceLinks.id, linkId))
    .limit(1);

    if (!link) {
      throw new Error('Shared link not found');
    }

    // Validate authorization - only team members can view links
    const isAuthorized = await this.builderSpaceService.validateTeamMemberAccess(
      userId,
      link.postType as 'startup' | 'hackathon',
      link.postId
    );

    if (!isAuthorized) {
      throw new Error('Access denied: You are not authorized to view this link');
    }

    return {
      id: link.id,
      spaceId: link.spaceId,
      creatorId: link.creatorId,
      creatorName: link.creatorName || 'Unknown User',
      title: link.title,
      url: link.url,
      description: link.description || undefined,
      createdAt: link.createdAt,
      updatedAt: link.updatedAt,
    };
  }
}

export const sharedLinkService = new SharedLinkService();