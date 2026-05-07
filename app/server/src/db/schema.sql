-- PostgreSQL Schema for CodeJam Platform
-- Migration from MongoDB to PostgreSQL

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Create ENUM types
CREATE TYPE user_stage AS ENUM ('Idea', 'Prototype', 'Launched');
CREATE TYPE post_type AS ENUM ('startup', 'hackathon');
CREATE TYPE member_role AS ENUM ('founder', 'member');
CREATE TYPE application_status AS ENUM ('pending', 'accepted', 'rejected');

-- Users table
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    email VARCHAR(255) UNIQUE NOT NULL,
    name VARCHAR(255) NOT NULL,
    password VARCHAR(255),
    avatar TEXT,
    college VARCHAR(255),
    city VARCHAR(255),
    bio TEXT,
    skills TEXT[] DEFAULT '{}',
    join_startup BOOLEAN DEFAULT FALSE,
    build_startup BOOLEAN DEFAULT FALSE,
    join_hackathons BOOLEAN DEFAULT FALSE,
    google_id VARCHAR(255) UNIQUE,
    email_verified BOOLEAN DEFAULT FALSE,
    onboarding_completed BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Startups table
CREATE TABLE startups (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    founder_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL,
    description TEXT NOT NULL,
    logo TEXT,
    stage user_stage NOT NULL,
    skills_needed TEXT[] DEFAULT '{}',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Hackathons table
CREATE TABLE hackathons (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    creator_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL,
    description TEXT NOT NULL,
    logo TEXT,
    team_size INTEGER NOT NULL CHECK (team_size >= 1 AND team_size <= 20),
    deadline TIMESTAMP WITH TIME ZONE NOT NULL,
    skills_needed TEXT[] DEFAULT '{}',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Applications table
CREATE TABLE applications (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    applicant_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    post_type post_type NOT NULL,
    startup_id UUID REFERENCES startups(id) ON DELETE CASCADE,
    hackathon_id UUID REFERENCES hackathons(id) ON DELETE CASCADE,
    message TEXT NOT NULL,
    status application_status DEFAULT 'pending',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    
    -- Ensure only one of startup_id or hackathon_id is set based on post_type
    CONSTRAINT check_post_reference CHECK (
        (post_type = 'startup' AND startup_id IS NOT NULL AND hackathon_id IS NULL) OR
        (post_type = 'hackathon' AND hackathon_id IS NOT NULL AND startup_id IS NULL)
    ),
    
    -- Prevent duplicate applications
    CONSTRAINT unique_application UNIQUE (applicant_id, post_type, startup_id, hackathon_id)
);

-- Screening messages table
CREATE TABLE screening_messages (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    application_id UUID NOT NULL REFERENCES applications(id) ON DELETE CASCADE,
    sender_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    content TEXT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Team members table
CREATE TABLE team_members (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    post_type post_type NOT NULL,
    startup_id UUID REFERENCES startups(id) ON DELETE CASCADE,
    hackathon_id UUID REFERENCES hackathons(id) ON DELETE CASCADE,
    role member_role DEFAULT 'member',
    joined_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    
    -- Ensure only one of startup_id or hackathon_id is set based on post_type
    CONSTRAINT check_team_post_reference CHECK (
        (post_type = 'startup' AND startup_id IS NOT NULL AND hackathon_id IS NULL) OR
        (post_type = 'hackathon' AND hackathon_id IS NOT NULL AND startup_id IS NULL)
    ),
    
    -- Prevent duplicate team memberships
    CONSTRAINT unique_team_membership UNIQUE (user_id, post_type, startup_id, hackathon_id)
);

-- Team spaces table
CREATE TABLE team_spaces (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    post_type post_type NOT NULL,
    startup_id UUID REFERENCES startups(id) ON DELETE CASCADE,
    hackathon_id UUID REFERENCES hackathons(id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    
    -- Ensure only one of startup_id or hackathon_id is set based on post_type
    CONSTRAINT check_space_post_reference CHECK (
        (post_type = 'startup' AND startup_id IS NOT NULL AND hackathon_id IS NULL) OR
        (post_type = 'hackathon' AND hackathon_id IS NOT NULL AND startup_id IS NULL)
    ),
    
    -- One space per post
    CONSTRAINT unique_team_space UNIQUE (post_type, startup_id, hackathon_id)
);

-- Space messages table
CREATE TABLE space_messages (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    space_id UUID NOT NULL REFERENCES team_spaces(id) ON DELETE CASCADE,
    sender_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    content TEXT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Space links table
CREATE TABLE space_links (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    space_id UUID NOT NULL REFERENCES team_spaces(id) ON DELETE CASCADE,
    creator_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    title VARCHAR(255) NOT NULL,
    url TEXT NOT NULL,
    description TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Space tasks table
CREATE TABLE space_tasks (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    space_id UUID NOT NULL REFERENCES team_spaces(id) ON DELETE CASCADE,
    creator_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    title VARCHAR(255) NOT NULL,
    description TEXT,
    completed BOOLEAN DEFAULT FALSE,
    completed_by UUID REFERENCES users(id),
    completed_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Create indexes for performance
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_google_id ON users(google_id);

CREATE INDEX idx_startups_founder_id ON startups(founder_id);
CREATE INDEX idx_startups_stage ON startups(stage);
CREATE INDEX idx_startups_created_at ON startups(created_at DESC);

CREATE INDEX idx_hackathons_creator_id ON hackathons(creator_id);
CREATE INDEX idx_hackathons_deadline ON hackathons(deadline);
CREATE INDEX idx_hackathons_created_at ON hackathons(created_at DESC);

CREATE INDEX idx_applications_applicant_id ON applications(applicant_id);
CREATE INDEX idx_applications_startup_id ON applications(startup_id);
CREATE INDEX idx_applications_hackathon_id ON applications(hackathon_id);
CREATE INDEX idx_applications_status ON applications(status);
CREATE INDEX idx_applications_created_at ON applications(created_at DESC);

CREATE INDEX idx_screening_messages_application_id ON screening_messages(application_id);
CREATE INDEX idx_screening_messages_created_at ON screening_messages(application_id, created_at);

CREATE INDEX idx_team_members_user_id ON team_members(user_id);
CREATE INDEX idx_team_members_startup_id ON team_members(startup_id);
CREATE INDEX idx_team_members_hackathon_id ON team_members(hackathon_id);

CREATE INDEX idx_team_spaces_startup_id ON team_spaces(startup_id);
CREATE INDEX idx_team_spaces_hackathon_id ON team_spaces(hackathon_id);

CREATE INDEX idx_space_messages_space_id ON space_messages(space_id);
CREATE INDEX idx_space_messages_created_at ON space_messages(space_id, created_at);

CREATE INDEX idx_space_links_space_id ON space_links(space_id);
CREATE INDEX idx_space_tasks_space_id ON space_tasks(space_id);
CREATE INDEX idx_space_tasks_completed ON space_tasks(space_id, completed);

-- Create function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Create triggers for updated_at
CREATE TRIGGER update_users_updated_at BEFORE UPDATE ON users FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_startups_updated_at BEFORE UPDATE ON startups FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_hackathons_updated_at BEFORE UPDATE ON hackathons FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_applications_updated_at BEFORE UPDATE ON applications FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_screening_messages_updated_at BEFORE UPDATE ON screening_messages FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_team_members_updated_at BEFORE UPDATE ON team_members FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_team_spaces_updated_at BEFORE UPDATE ON team_spaces FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_space_messages_updated_at BEFORE UPDATE ON space_messages FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_space_links_updated_at BEFORE UPDATE ON space_links FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_space_tasks_updated_at BEFORE UPDATE ON space_tasks FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();