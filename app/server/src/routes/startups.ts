import { Router } from 'express';
import { z } from 'zod';
import { eq, and, or, ilike, desc, count } from 'drizzle-orm';
import { db, users, startups, applications, teamSpaces, teamMembers, insertStartupSchema } from '../db/index.js';
import { authenticateToken, AuthRequest, optionalAuth } from '../middleware/auth.js';
import { broadcastStatsUpdate } from '../utils/statsHelper.js';

const router = Router();

// Get user's own startups
router.get('/my', authenticateToken, async (req: AuthRequest, res) => {
  try {
    const userStartups = await db.query.startups.findMany({
      where: eq(startups.founderId, req.user!.id),
      columns: {
        id: true,
        name: true,
        description: true,
        stage: true,
        skillsNeeded: true,
        founderId: true,
        createdAt: true,
        updatedAt: true,
      },
      orderBy: [desc(startups.createdAt)]
    });
    
    res.json({ startups: userStartups });
  } catch (error) {
    console.error('Get user startups error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get all startups with optional filtering
router.get('/', optionalAuth, async (req: AuthRequest, res) => {
  try {
    const { search, stage, limit = '20', offset = '0' } = req.query;

    // Build where conditions
    const conditions = [];
    
    if (search) {
      conditions.push(
        or(
          ilike(startups.name, `%${search}%`),
          ilike(startups.description, `%${search}%`)
        )
      );
    }

    if (stage) {
      conditions.push(eq(startups.stage, stage as any));
    }

    const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

    const result = await db.query.startups.findMany({
      where: whereClause,
      with: {
        founder: {
          columns: {
            id: true,
            name: true,
            avatar: true,
          }
        }
      },
      columns: {
        id: true,
        name: true,
        description: true,
        stage: true,
        skillsNeeded: true,
        createdAt: true,
      },
      orderBy: [desc(startups.createdAt)],
      limit: parseInt(limit as string),
      offset: parseInt(offset as string),
    });

    // Transform to match expected format
    const startupsData = result.map((s) => ({
      id: s.id,
      name: s.name,
      description: s.description,
      stage: s.stage,
      skillsNeeded: s.skillsNeeded,
      createdAt: s.createdAt,
      founder: s.founder ? {
        id: s.founder.id,
        name: s.founder.name,
        avatar: s.founder.avatar,
      } : null,
    }));

    res.json({ startups: startupsData });
  } catch (error: any) {
    console.error('Get startups error:', error?.message || error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get startup by ID
router.get('/:id', optionalAuth, async (req: AuthRequest, res) => {
  try {
    const { id } = req.params;

    const startup = await db.query.startups.findFirst({
      where: eq(startups.id, id),
      with: {
        founder: {
          columns: {
            id: true,
            name: true,
            avatar: true,
            college: true,
            city: true,
            bio: true,
          }
        }
      }
    });

    if (!startup) {
      return res.status(404).json({ error: 'Startup not found' });
    }

    // Check if current user has applied or is the founder
    let hasApplied = false;
    let isFounder = false;
    if (req.user) {
      // Check if user is the founder
      isFounder = startup.founder && startup.founder.id === req.user.id;

      // Only check for applications if user is not the founder
      if (!isFounder) {
        const application = await db.query.applications.findFirst({
          where: and(
            eq(applications.applicantId, req.user.id),
            eq(applications.startupId, id),
            eq(applications.postType, 'startup')
          )
        });

        hasApplied = !!application;
      }
    }

    // Transform to match expected format
    const result = {
      id: startup.id,
      name: startup.name,
      description: startup.description,
      stage: startup.stage,
      skillsNeeded: startup.skillsNeeded,
      createdAt: startup.createdAt,
      founder: startup.founder ? {
        id: startup.founder.id,
        name: startup.founder.name,
        avatar: startup.founder.avatar,
        college: startup.founder.college,
        city: startup.founder.city,
        bio: startup.founder.bio,
      } : null,
    };

    res.json({ 
      startup: result,
      hasApplied,
      isFounder
    });
  } catch (error: any) {
    console.error('Get startup error:', error?.message || error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Create new startup
router.post('/', authenticateToken, async (req: AuthRequest, res) => {
  try {
    const startupData = insertStartupSchema.parse(req.body);

    const [newStartup] = await db.insert(startups).values({
      name: startupData.name,
      description: startupData.description,
      stage: startupData.stage,
      founderId: req.user!.id,
      logo: startupData.logo,
      skillsNeeded: startupData.skillsNeeded || [],
    } as any).returning();

    // Auto-create Builder Space (workspace) for this startup
    const [workspace] = await db.insert(teamSpaces).values({
      postType: 'startup',
      postId: newStartup.id,
      startupId: newStartup.id,
      name: `${newStartup.name} Workspace`,
      description: `Collaboration workspace for ${newStartup.name}`,
    } as any).returning();

    // Add founder as first team member
    await db.insert(teamMembers).values({
      userId: req.user!.id,
      postType: 'startup',
      postId: newStartup.id,
      startupId: newStartup.id,
      role: 'founder',
    } as any);

    // Broadcast stats update
    broadcastStatsUpdate();

    res.status(201).json({
      message: 'Startup created successfully',
      startup: {
        id: newStartup.id,
        name: newStartup.name,
        description: newStartup.description,
        stage: newStartup.stage,
        skillsNeeded: newStartup.skillsNeeded,
        createdAt: newStartup.createdAt,
      },
      workspace: {
        id: workspace.id,
        postType: workspace.postType,
        startupId: workspace.startupId,
        name: workspace.name,
        description: workspace.description,
        createdAt: workspace.createdAt,
      },
    });
  } catch (error) {
    console.error('Create startup error:', (error as any)?.message || error);
    if (error instanceof z.ZodError) {
      console.error('Validation errors:', error.errors);
      return res.status(400).json({ error: error.errors[0].message });
    }
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Update startup (only by founder)
router.put('/:id', authenticateToken, async (req: AuthRequest, res) => {
  try {
    const { id } = req.params;
    const updateData = insertStartupSchema.partial().parse(req.body);

    // Check if user is the founder
    const startup = await db.query.startups.findFirst({
      where: eq(startups.id, id)
    });

    if (!startup) {
      return res.status(404).json({ error: 'Startup not found' });
    }

    if (startup.founderId !== req.user!.id) {
      return res.status(403).json({ error: 'Only the founder can update this startup' });
    }

    const [updatedStartup] = await db.update(startups)
      .set(updateData)
      .where(eq(startups.id, id))
      .returning();

    res.json({
      message: 'Startup updated successfully',
      startup: updatedStartup,
    });
  } catch (error: any) {
    console.error('Update startup error:', error);
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: error.errors[0].message });
    }
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Delete startup (only by founder)
router.delete('/:id', authenticateToken, async (req: AuthRequest, res) => {
  try {
    const { id } = req.params;

    // Check if user is the founder
    const startup = await db.query.startups.findFirst({
      where: eq(startups.id, id)
    });

    if (!startup) {
      return res.status(404).json({ error: 'Startup not found' });
    }

    if (startup.founderId !== req.user!.id) {
      return res.status(403).json({ error: 'Only the founder can delete this startup' });
    }

    // Delete related applications first
    await db.delete(applications).where(
      and(
        eq(applications.startupId, id),
        eq(applications.postType, 'startup')
      )
    );

    // Delete startup (cascade will handle related records)
    await db.delete(startups).where(eq(startups.id, id));

    res.json({ message: 'Startup deleted successfully' });
  } catch (error: any) {
    console.error('Delete startup error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;