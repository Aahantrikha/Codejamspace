import { Router } from 'express';
import { z } from 'zod';
import { 
  db, 
  users, 
  hackathons, 
  applications, 
  teamSpaces, 
  teamMembers, 
  insertHackathonSchema,
  type User,
  type Hackathon,
  type Application,
  type TeamSpace,
  type TeamMember
} from '../db/index.js';
import { authenticateToken, AuthRequest, optionalAuth } from '../middleware/auth.js';
import { broadcastStatsUpdate } from '../utils/statsHelper.js';
import { eq, and, or, ilike, gte, desc, asc } from 'drizzle-orm';

const router = Router();

// Get user's own hackathons
router.get('/my', authenticateToken, async (req: AuthRequest, res) => {
  try {
    const userHackathons = await db.select({
      id: hackathons.id,
      name: hackathons.name,
      description: hackathons.description,
      teamSize: hackathons.teamSize,
      deadline: hackathons.deadline,
      skillsNeeded: hackathons.skillsNeeded,
      creatorId: hackathons.creatorId,
      createdAt: hackathons.createdAt,
      updatedAt: hackathons.updatedAt,
    })
    .from(hackathons)
    .where(eq(hackathons.creatorId, req.user!.id))
    .orderBy(desc(hackathons.createdAt));
    
    res.json({ hackathons: userHackathons });
  } catch (error) {
    console.error('Get user hackathons error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get all hackathons with optional filtering
router.get('/', optionalAuth, async (req: AuthRequest, res) => {
  try {
    const { search, upcoming, limit = '20', offset = '0' } = req.query;

    // Build query conditions
    const conditions = [];
    
    if (search) {
      conditions.push(
        or(
          ilike(hackathons.name, `%${search}%`),
          ilike(hackathons.description, `%${search}%`)
        )
      );
    }

    if (upcoming === 'true') {
      conditions.push(gte(hackathons.deadline, new Date()));
    }

    const result = await db.select({
      id: hackathons.id,
      name: hackathons.name,
      description: hackathons.description,
      teamSize: hackathons.teamSize,
      deadline: hackathons.deadline,
      skillsNeeded: hackathons.skillsNeeded,
      createdAt: hackathons.createdAt,
      creator: {
        id: users.id,
        name: users.name,
        avatar: users.avatar,
      }
    })
    .from(hackathons)
    .leftJoin(users, eq(hackathons.creatorId, users.id))
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(desc(hackathons.createdAt))
    .limit(parseInt(limit as string))
    .offset(parseInt(offset as string));

    res.json({ hackathons: result });
  } catch (error: any) {
    console.error('Get hackathons error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get hackathon by ID
router.get('/:id', optionalAuth, async (req: AuthRequest, res) => {
  try {
    const { id } = req.params;

    const [hackathon] = await db.select({
      id: hackathons.id,
      name: hackathons.name,
      description: hackathons.description,
      teamSize: hackathons.teamSize,
      deadline: hackathons.deadline,
      skillsNeeded: hackathons.skillsNeeded,
      createdAt: hackathons.createdAt,
      creator: {
        id: users.id,
        name: users.name,
        avatar: users.avatar,
        college: users.college,
        city: users.city,
        bio: users.bio,
      }
    })
    .from(hackathons)
    .leftJoin(users, eq(hackathons.creatorId, users.id))
    .where(eq(hackathons.id, id))
    .limit(1);

    if (!hackathon) {
      return res.status(404).json({ error: 'Hackathon not found' });
    }

    // Check if current user has applied or is the creator
    let hasApplied = false;
    let isCreator = false;
    if (req.user) {
      // Check if user is the creator
      isCreator = hackathon.creator?.id === req.user.id;

      // Only check for applications if user is not the creator
      if (!isCreator) {
        const [application] = await db.select()
          .from(applications)
          .where(
            and(
              eq(applications.applicantId, req.user.id),
              eq(applications.postId, id),
              eq(applications.postType, 'hackathon')
            )
          )
          .limit(1);

        hasApplied = !!application;
      }
    }

    res.json({ 
      hackathon,
      hasApplied,
      isCreator
    });
  } catch (error: any) {
    console.error('Get hackathon error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Create new hackathon
router.post('/', authenticateToken, async (req: AuthRequest, res) => {
  try {
    const hackathonData = insertHackathonSchema.parse(req.body);

    const [newHackathon] = await db.insert(hackathons).values({
      name: hackathonData.name,
      description: hackathonData.description,
      teamSize: hackathonData.teamSize,
      deadline: hackathonData.deadline,
      creatorId: req.user!.id,
      logo: hackathonData.logo,
      skillsNeeded: hackathonData.skillsNeeded || [],
    } as any).returning();

    // Auto-create Builder Space (workspace) for this hackathon
    const [workspace] = await db.insert(teamSpaces).values({
      postType: 'hackathon',
      postId: newHackathon.id,
      hackathonId: newHackathon.id,
      name: `${newHackathon.name} Workspace`,
      description: `Collaboration workspace for ${newHackathon.name}`,
    } as any).returning();

    // Add creator as first team member
    await db.insert(teamMembers).values({
      userId: req.user!.id,
      postType: 'hackathon',
      postId: newHackathon.id,
      hackathonId: newHackathon.id,
      role: 'founder',
    } as any);

    // Broadcast stats update
    broadcastStatsUpdate();

    res.status(201).json({
      message: 'Hackathon created successfully',
      hackathon: {
        id: newHackathon.id,
        name: newHackathon.name,
        description: newHackathon.description,
        teamSize: newHackathon.teamSize,
        deadline: newHackathon.deadline,
        skillsNeeded: newHackathon.skillsNeeded,
        createdAt: newHackathon.createdAt,
      },
      workspace: {
        id: workspace.id,
        postType: workspace.postType,
        postId: workspace.postId,
        name: workspace.name,
        description: workspace.description,
        createdAt: workspace.createdAt,
      },
    });
  } catch (error: any) {
    console.error('Create hackathon error:', error?.message || error);
    if (error instanceof z.ZodError) {
      console.error('Validation errors:', error.errors);
      return res.status(400).json({ error: error.errors[0].message });
    }
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Update hackathon (only by creator)
router.put('/:id', authenticateToken, async (req: AuthRequest, res) => {
  try {
    const { id } = req.params;
    const updateData = insertHackathonSchema.partial().parse(req.body);

    // Check if user is the creator
    const [hackathon] = await db.select()
      .from(hackathons)
      .where(eq(hackathons.id, id))
      .limit(1);

    if (!hackathon) {
      return res.status(404).json({ error: 'Hackathon not found' });
    }

    if (hackathon.creatorId !== req.user!.id) {
      return res.status(403).json({ error: 'Only the creator can update this hackathon' });
    }

    const [updatedHackathon] = await db.update(hackathons)
      .set(updateData)
      .where(eq(hackathons.id, id))
      .returning();

    res.json({
      message: 'Hackathon updated successfully',
      hackathon: updatedHackathon,
    });
  } catch (error: any) {
    console.error('Update hackathon error:', error);
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: error.errors[0].message });
    }
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Delete hackathon (only by creator)
router.delete('/:id', authenticateToken, async (req: AuthRequest, res) => {
  try {
    const { id } = req.params;

    // Check if user is the creator
    const [hackathon] = await db.select()
      .from(hackathons)
      .where(eq(hackathons.id, id))
      .limit(1);

    if (!hackathon) {
      return res.status(404).json({ error: 'Hackathon not found' });
    }

    if (hackathon.creatorId !== req.user!.id) {
      return res.status(403).json({ error: 'Only the creator can delete this hackathon' });
    }

    // Delete related applications first
    await db.delete(applications)
      .where(
        and(
          eq(applications.postId, id),
          eq(applications.postType, 'hackathon')
        )
      );

    // Delete hackathon
    await db.delete(hackathons)
      .where(eq(hackathons.id, id));

    res.json({ message: 'Hackathon deleted successfully' });
  } catch (error: any) {
    console.error('Delete hackathon error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;