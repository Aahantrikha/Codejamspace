import { eq, and } from 'drizzle-orm';
import { db, spaceTasks, teamSpaces, users } from '../db/index.js';
import { BuilderSpaceService } from './BuilderSpaceService.js';

export interface Task {
  id: string;
  spaceId: string;
  creatorId: string;
  creatorName: string;
  title: string;
  description?: string;
  completed: boolean;
  completedBy?: string;
  completedByName?: string;
  completedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

export interface CreateTaskParams {
  spaceId: string;
  creatorId: string;
  title: string;
  description?: string;
}

export interface UpdateTaskStatusParams {
  taskId: string;
  userId: string;
  completed: boolean;
}

export class TaskService {
  private builderSpaceService: BuilderSpaceService;

  constructor() {
    this.builderSpaceService = new BuilderSpaceService();
  }

  /**
   * Create a task in a Builder Space with validation
   * Only team members can create tasks
   * 
   * @param params - Task parameters including spaceId, creatorId, title, and description
   * @returns The created task with creator information
   * @throws Error if unauthorized or validation fails
   */
  async createTask(params: CreateTaskParams): Promise<Task> {
    const { spaceId, creatorId, title, description } = params;

    // Get the space to validate it exists and get post info
    const [space] = await db.select()
      .from(teamSpaces)
      .where(eq(teamSpaces.id, spaceId))
      .limit(1);

    if (!space) {
      throw new Error('Builder Space not found');
    }

    // Validate authorization - only team members can create tasks
    const isAuthorized = await this.builderSpaceService.validateTeamMemberAccess(
      creatorId,
      space.postType as 'startup' | 'hackathon',
      space.postId
    );

    if (!isAuthorized) {
      throw new Error('Access denied: You are not authorized to create tasks in this Builder Space');
    }

    // Validate title
    if (!title || title.trim().length === 0) {
      throw new Error('Task title is required');
    }

    if (title.length > 200) {
      throw new Error('Task title cannot exceed 200 characters');
    }

    // Validate description if provided
    if (description && description.length > 2000) {
      throw new Error('Task description cannot exceed 2000 characters');
    }

    // Get creator information
    const [creator] = await db.select()
      .from(users)
      .where(eq(users.id, creatorId))
      .limit(1);

    if (!creator) {
      throw new Error('Creator not found');
    }

    // Create task
    const [task] = await db.insert(spaceTasks).values({
      spaceId,
      creatorId,
      title: title.trim(),
      description: description?.trim() || null,
      completed: false,
    } as any).returning();

    return {
      id: task.id,
      spaceId: task.spaceId,
      creatorId: task.creatorId,
      creatorName: creator.name,
      title: task.title,
      description: task.description || undefined,
      completed: task.completed,
      createdAt: task.createdAt,
      updatedAt: task.updatedAt,
    };
  }

  /**
   * Get all tasks in a Builder Space with team member authorization
   * Returns tasks in chronological order (oldest first)
   * 
   * @param spaceId - The ID of the Builder Space
   * @param userId - The ID of the user requesting tasks
   * @returns Array of tasks with creator and completion information
   * @throws Error if unauthorized
   */
  async getTasks(spaceId: string, userId: string): Promise<Task[]> {
    // Get the space to validate it exists and get post info
    const [space] = await db.select()
      .from(teamSpaces)
      .where(eq(teamSpaces.id, spaceId))
      .limit(1);

    if (!space) {
      throw new Error('Builder Space not found');
    }

    // Validate authorization - only team members can view tasks
    const isAuthorized = await this.builderSpaceService.validateTeamMemberAccess(
      userId,
      space.postType as 'startup' | 'hackathon',
      space.postId
    );

    if (!isAuthorized) {
      throw new Error('Access denied: You are not authorized to view tasks in this Builder Space');
    }

    // Get tasks with creator and completion information
    const tasks = await db.select({
      id: spaceTasks.id,
      spaceId: spaceTasks.spaceId,
      creatorId: spaceTasks.creatorId,
      title: spaceTasks.title,
      description: spaceTasks.description,
      completed: spaceTasks.completed,
      completedBy: spaceTasks.completedBy,
      completedAt: spaceTasks.completedAt,
      createdAt: spaceTasks.createdAt,
      updatedAt: spaceTasks.updatedAt,
      creatorName: users.name,
    })
    .from(spaceTasks)
    .leftJoin(users, eq(spaceTasks.creatorId, users.id))
    .where(eq(spaceTasks.spaceId, spaceId))
    .orderBy(spaceTasks.createdAt); // Chronological order

    // Get completion information for completed tasks
    const tasksWithCompletion = await Promise.all(
      tasks.map(async (task) => {
        let completedByName: string | undefined;
        
        if (task.completed && task.completedBy) {
          const [completedByUser] = await db.select({ name: users.name })
            .from(users)
            .where(eq(users.id, task.completedBy))
            .limit(1);
          
          completedByName = completedByUser?.name;
        }

        return {
          id: task.id,
          spaceId: task.spaceId,
          creatorId: task.creatorId,
          creatorName: task.creatorName || 'Unknown User',
          title: task.title,
          description: task.description || undefined,
          completed: task.completed,
          completedBy: task.completedBy || undefined,
          completedByName,
          completedAt: task.completedAt || undefined,
          createdAt: task.createdAt,
          updatedAt: task.updatedAt,
        };
      })
    );

    return tasksWithCompletion;
  }

  /**
   * Update task completion status with authorization check
   * Only team members can update task status
   * 
   * @param params - Update parameters including taskId, userId, and completed status
   * @returns The updated task with completion information
   * @throws Error if unauthorized or task not found
   */
  async updateTaskStatus(params: UpdateTaskStatusParams): Promise<Task> {
    const { taskId, userId, completed } = params;

    // Get the task with space information
    const [task] = await db.select({
      id: spaceTasks.id,
      spaceId: spaceTasks.spaceId,
      creatorId: spaceTasks.creatorId,
      title: spaceTasks.title,
      description: spaceTasks.description,
      completed: spaceTasks.completed,
      completedBy: spaceTasks.completedBy,
      completedAt: spaceTasks.completedAt,
      createdAt: spaceTasks.createdAt,
      updatedAt: spaceTasks.updatedAt,
      postType: teamSpaces.postType,
      postId: teamSpaces.postId,
    })
    .from(spaceTasks)
    .leftJoin(teamSpaces, eq(spaceTasks.spaceId, teamSpaces.id))
    .where(eq(spaceTasks.id, taskId))
    .limit(1);

    if (!task) {
      throw new Error('Task not found');
    }

    // Validate authorization - only team members can update tasks
    const isAuthorized = await this.builderSpaceService.validateTeamMemberAccess(
      userId,
      task.postType as 'startup' | 'hackathon',
      task.postId
    );

    if (!isAuthorized) {
      throw new Error('Access denied: You are not authorized to update tasks in this Builder Space');
    }

    // Update task status
    const updateData: any = {
      completed,
      updatedAt: new Date(),
    };

    if (completed) {
      updateData.completedBy = userId;
      updateData.completedAt = new Date();
    } else {
      updateData.completedBy = null;
      updateData.completedAt = null;
    }

    const [updatedTask] = await db.update(spaceTasks)
      .set(updateData)
      .where(eq(spaceTasks.id, taskId))
      .returning();

    // Get creator and completion user information
    const [creator] = await db.select({ name: users.name })
      .from(users)
      .where(eq(users.id, task.creatorId))
      .limit(1);

    let completedByName: string | undefined;
    if (updatedTask.completed && updatedTask.completedBy) {
      const [completedByUser] = await db.select({ name: users.name })
        .from(users)
        .where(eq(users.id, updatedTask.completedBy))
        .limit(1);
      
      completedByName = completedByUser?.name;
    }

    return {
      id: updatedTask.id,
      spaceId: updatedTask.spaceId,
      creatorId: updatedTask.creatorId,
      creatorName: creator?.name || 'Unknown User',
      title: updatedTask.title,
      description: updatedTask.description || undefined,
      completed: updatedTask.completed,
      completedBy: updatedTask.completedBy || undefined,
      completedByName,
      completedAt: updatedTask.completedAt || undefined,
      createdAt: updatedTask.createdAt,
      updatedAt: updatedTask.updatedAt,
    };
  }

  /**
   * Delete a task with authorization check
   * Only the creator or team founders can delete tasks
   * 
   * @param taskId - The ID of the task to delete
   * @param userId - The ID of the user requesting deletion
   * @throws Error if unauthorized or task not found
   */
  async deleteTask(taskId: string, userId: string): Promise<void> {
    // Get the task with space information
    const [task] = await db.select({
      id: spaceTasks.id,
      spaceId: spaceTasks.spaceId,
      creatorId: spaceTasks.creatorId,
      postType: teamSpaces.postType,
      postId: teamSpaces.postId,
    })
    .from(spaceTasks)
    .leftJoin(teamSpaces, eq(spaceTasks.spaceId, teamSpaces.id))
    .where(eq(spaceTasks.id, taskId))
    .limit(1);

    if (!task) {
      throw new Error('Task not found');
    }

    // Check if user is the creator
    if (task.creatorId === userId) {
      // Creator can always delete their own tasks
      await db.delete(spaceTasks).where(eq(spaceTasks.id, taskId));
      return;
    }

    // Check if user is a team member (for additional authorization if needed)
    const isAuthorized = await this.builderSpaceService.validateTeamMemberAccess(
      userId,
      task.postType as 'startup' | 'hackathon',
      task.postId
    );

    if (!isAuthorized) {
      throw new Error('Access denied: You are not authorized to delete tasks from this Builder Space');
    }

    // For now, only creators can delete their own tasks
    // You could extend this to allow founders to delete any task
    throw new Error('Access denied: You can only delete tasks that you created');
  }

  /**
   * Get a specific task with authorization check
   * 
   * @param taskId - The ID of the task to get
   * @param userId - The ID of the user requesting the task
   * @returns The task with creator and completion information
   * @throws Error if unauthorized or task not found
   */
  async getTask(taskId: string, userId: string): Promise<Task> {
    // Get the task with space and creator information
    const [task] = await db.select({
      id: spaceTasks.id,
      spaceId: spaceTasks.spaceId,
      creatorId: spaceTasks.creatorId,
      title: spaceTasks.title,
      description: spaceTasks.description,
      completed: spaceTasks.completed,
      completedBy: spaceTasks.completedBy,
      completedAt: spaceTasks.completedAt,
      createdAt: spaceTasks.createdAt,
      updatedAt: spaceTasks.updatedAt,
      creatorName: users.name,
      postType: teamSpaces.postType,
      postId: teamSpaces.postId,
    })
    .from(spaceTasks)
    .leftJoin(users, eq(spaceTasks.creatorId, users.id))
    .leftJoin(teamSpaces, eq(spaceTasks.spaceId, teamSpaces.id))
    .where(eq(spaceTasks.id, taskId))
    .limit(1);

    if (!task) {
      throw new Error('Task not found');
    }

    // Validate authorization - only team members can view tasks
    const isAuthorized = await this.builderSpaceService.validateTeamMemberAccess(
      userId,
      task.postType as 'startup' | 'hackathon',
      task.postId
    );

    if (!isAuthorized) {
      throw new Error('Access denied: You are not authorized to view this task');
    }

    // Get completion user information if task is completed
    let completedByName: string | undefined;
    if (task.completed && task.completedBy) {
      const [completedByUser] = await db.select({ name: users.name })
        .from(users)
        .where(eq(users.id, task.completedBy))
        .limit(1);
      
      completedByName = completedByUser?.name;
    }

    return {
      id: task.id,
      spaceId: task.spaceId,
      creatorId: task.creatorId,
      creatorName: task.creatorName || 'Unknown User',
      title: task.title,
      description: task.description || undefined,
      completed: task.completed,
      completedBy: task.completedBy || undefined,
      completedByName,
      completedAt: task.completedAt || undefined,
      createdAt: task.createdAt,
      updatedAt: task.updatedAt,
    };
  }
}

export const taskService = new TaskService();