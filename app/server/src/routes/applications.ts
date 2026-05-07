import { Router } from 'express';
import { z } from 'zod';
import { eq, and, or, desc, inArray } from 'drizzle-orm';
import { db, applications, startups, hackathons, users, teamMembers } from '../db/index.js';
import { authenticateToken, AuthRequest } from '../middleware/auth.js';
import { broadcastStatsUpdate } from '../utils/statsHelper.js';

const router = Router();

// Apply to startup or hackathon
router.post('/', authenticateToken, async (req: AuthRequest, res) => {
  try {
    const { postType, postId, message } = req.body;
    
    // Validate basic input
    if (!postType || !postId || !message) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    // Check if post exists
    if (postType === 'startup') {
      const [startup] = await db.select()
        .from(startups)
        .where(eq(startups.id, postId))
        .limit(1);

      if (!startup) {
        return res.status(404).json({ error: 'Startup not found' });
      }

      // Check if user is not the founder
      if (startup.founderId === req.user!.id) {
        return res.status(400).json({ error: 'You cannot apply to your own startup' });
      }
    } else {
      const [hackathon] = await db.select()
        .from(hackathons)
        .where(eq(hackathons.id, postId))
        .limit(1);

      if (!hackathon) {
        return res.status(404).json({ error: 'Hackathon not found' });
      }

      // Check if user is not the creator
      if (hackathon.creatorId === req.user!.id) {
        return res.status(400).json({ error: 'You cannot apply to your own hackathon' });
      }
    }

    // Check if user has already applied
    const [existingApplication] = await db.select()
      .from(applications)
      .where(
        and(
          eq(applications.applicantId, req.user!.id),
          eq(applications.postId, postId),
          eq(applications.postType, postType)
        )
      )
      .limit(1);

    if (existingApplication) {
      return res.status(400).json({ error: 'You have already applied to this post' });
    }

    // Create application
    const [newApplication] = await db.insert(applications).values({
      applicantId: req.user!.id,
      postType: postType as 'startup' | 'hackathon',
      postId: postId,
      startupId: postType === 'startup' ? postId : null,
      hackathonId: postType === 'hackathon' ? postId : null,
      message: message,
      status: 'pending',
    } as any).returning();

    // Broadcast stats update
    broadcastStatsUpdate();

    res.status(201).json({
      message: 'Application submitted successfully',
      application: newApplication,
    });
  } catch (error: any) {
    console.error('Create application error:', error?.message || error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get user's applications
router.get('/my', authenticateToken, async (req: AuthRequest, res) => {
  try {
    const userApplications = await db.select({
      id: applications.id,
      postType: applications.postType,
      postId: applications.postId,
      startupId: applications.startupId,
      hackathonId: applications.hackathonId,
      message: applications.message,
      status: applications.status,
      createdAt: applications.createdAt,
    })
    .from(applications)
    .where(eq(applications.applicantId, req.user!.id))
    .orderBy(desc(applications.createdAt));

    // Get post details for each application
    const applicationsWithDetails = await Promise.all(
      userApplications.map(async (app) => {
        if (app.postType === 'startup' && app.startupId) {
          const [startup] = await db.select({
            id: startups.id,
            name: startups.name,
            stage: startups.stage,
            founderId: startups.founderId,
          })
          .from(startups)
          .where(eq(startups.id, app.startupId))
          .limit(1);

          let founder = null;
          if (startup) {
            const [founderData] = await db.select({
              name: users.name,
              avatar: users.avatar,
            })
            .from(users)
            .where(eq(users.id, startup.founderId))
            .limit(1);
            founder = founderData;
          }

          return {
            ...app,
            post: startup ? {
              id: startup.id,
              name: startup.name,
              stage: startup.stage,
              founder,
            } : null,
          };
        } else if (app.postType === 'hackathon' && app.hackathonId) {
          const [hackathon] = await db.select({
            id: hackathons.id,
            name: hackathons.name,
            teamSize: hackathons.teamSize,
            deadline: hackathons.deadline,
            creatorId: hackathons.creatorId,
          })
          .from(hackathons)
          .where(eq(hackathons.id, app.hackathonId))
          .limit(1);

          let creator = null;
          if (hackathon) {
            const [creatorData] = await db.select({
              name: users.name,
              avatar: users.avatar,
            })
            .from(users)
            .where(eq(users.id, hackathon.creatorId))
            .limit(1);
            creator = creatorData;
          }

          return {
            ...app,
            post: hackathon ? {
              id: hackathon.id,
              name: hackathon.name,
              teamSize: hackathon.teamSize,
              deadline: hackathon.deadline,
              creator,
            } : null,
          };
        }

        return { ...app, post: null };
      })
    );

    res.json({ applications: applicationsWithDetails });
  } catch (error: any) {
    console.error('Get user applications error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get applications received for user's posts (for founders/creators)
router.get('/received', authenticateToken, async (req: AuthRequest, res) => {
  try {
    const userId = req.user!.id;

    // Get all applications for user's startups and hackathons
    const receivedApplications = await db.select({
      id: applications.id,
      applicantId: applications.applicantId,
      postType: applications.postType,
      postId: applications.postId,
      startupId: applications.startupId,
      hackathonId: applications.hackathonId,
      message: applications.message,
      status: applications.status,
      createdAt: applications.createdAt,
    })
    .from(applications)
    .leftJoin(startups, eq(applications.startupId, startups.id))
    .leftJoin(hackathons, eq(applications.hackathonId, hackathons.id))
    .where(
      or(
        eq(startups.founderId, userId),
        eq(hackathons.creatorId, userId)
      )
    )
    .orderBy(desc(applications.createdAt));

    // Get applicant and post details for each application
    const applicationsWithDetails = await Promise.all(
      receivedApplications.map(async (app) => {
        // Get applicant details
        const [applicant] = await db.select({
          id: users.id,
          name: users.name,
          email: users.email,
          avatar: users.avatar,
          college: users.college,
          city: users.city,
          skills: users.skills,
        })
        .from(users)
        .where(eq(users.id, app.applicantId))
        .limit(1);

        // Get post details
        let post = null;
        if (app.postType === 'startup' && app.startupId) {
          const [startup] = await db.select({
            id: startups.id,
            name: startups.name,
            stage: startups.stage,
          })
          .from(startups)
          .where(eq(startups.id, app.startupId))
          .limit(1);
          post = startup;
        } else if (app.postType === 'hackathon' && app.hackathonId) {
          const [hackathon] = await db.select({
            id: hackathons.id,
            name: hackathons.name,
            teamSize: hackathons.teamSize,
            deadline: hackathons.deadline,
          })
          .from(hackathons)
          .where(eq(hackathons.id, app.hackathonId))
          .limit(1);
          post = hackathon;
        }

        return {
          ...app,
          applicant,
          post,
        };
      })
    );

    res.json({ applications: applicationsWithDetails });
  } catch (error: any) {
    console.error('Get received applications error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Update application status (for founders/creators)
router.put('/:id/status', authenticateToken, async (req: AuthRequest, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    if (!['accepted', 'rejected'].includes(status)) {
      return res.status(400).json({ error: 'Invalid status. Must be "accepted" or "rejected"' });
    }

    // Get application details
    const [application] = await db.select()
      .from(applications)
      .where(eq(applications.id, id))
      .limit(1);

    if (!application) {
      return res.status(404).json({ error: 'Application not found' });
    }

    // Verify user is the founder/creator
    let isAuthorized = false;
    if (application.postType === 'startup' && application.startupId) {
      const [startup] = await db.select()
        .from(startups)
        .where(eq(startups.id, application.startupId))
        .limit(1);
      
      isAuthorized = startup?.founderId === req.user!.id;
    } else if (application.postType === 'hackathon' && application.hackathonId) {
      const [hackathon] = await db.select()
        .from(hackathons)
        .where(eq(hackathons.id, application.hackathonId))
        .limit(1);
      
      isAuthorized = hackathon?.creatorId === req.user!.id;
    }

    if (!isAuthorized) {
      return res.status(403).json({ error: 'You can only update applications for your own posts' });
    }

    // Update application status
    const [updatedApplication] = await db.update(applications)
      .set({ 
        status: status as 'accepted' | 'rejected',
        updatedAt: new Date()
      } as any)
      .where(eq(applications.id, id))
      .returning();

    res.json({
      message: 'Application status updated successfully',
      application: updatedApplication,
    });
  } catch (error: any) {
    console.error('Update application status error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;