-- ===========================================================================
-- BRIDGE-LYN ECOSYSTEM DATABASE SCHEMA FOR 10 LAKH+ (1M+) USER SCALE
-- TARGET PLATFORM: Google Cloud SQL PostgreSQL / SQL Connect
-- ===========================================================================

-- 1. Users Table
-- Scaled with proper indexing on search fields
CREATE TABLE IF NOT EXISTS users (
    uid VARCHAR(128) PRIMARY KEY,
    email VARCHAR(255) UNIQUE NOT NULL,
    first_name VARCHAR(100),
    last_name VARCHAR(100),
    role VARCHAR(50) DEFAULT 'student',
    xp_points INTEGER DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Index user queries by role
CREATE INDEX IF NOT EXISTS idx_users_role ON users (role);

-- 2. User Profiles Table
CREATE TABLE IF NOT EXISTS profiles (
    uid VARCHAR(128) PRIMARY KEY REFERENCES users(uid) ON DELETE CASCADE,
    name VARCHAR(200) NOT NULL,
    designation VARCHAR(200),
    role VARCHAR(50) NOT NULL,
    college_name VARCHAR(255),
    personal_email VARCHAR(255),
    college_email VARCHAR(255),
    phone_number VARCHAR(50),
    stream VARCHAR(100),
    tenth_marks VARCHAR(50),
    twelfth_marks VARCHAR(50),
    current_sem VARCHAR(50),
    cgpa VARCHAR(50),
    photo_url TEXT,
    interests TEXT[], -- Array of interests
    expertise TEXT[], -- Array of expertise
    communication_style TEXT[], -- Array of communication styles
    availability VARCHAR(50),
    project_domains TEXT[], -- Array of project domains
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Index for searching profiles by college or stream
CREATE INDEX IF NOT EXISTS idx_profiles_college ON profiles(college_name);
CREATE INDEX IF NOT EXISTS idx_profiles_role ON profiles(role);

-- 3. Recruiter Applications Table
CREATE TABLE IF NOT EXISTS recruiter_applications (
    uid VARCHAR(128) PRIMARY KEY REFERENCES users(uid) ON DELETE CASCADE,
    full_name VARCHAR(200) NOT NULL,
    official_email VARCHAR(255) NOT NULL,
    phone VARCHAR(50),
    company_name VARCHAR(255),
    designation VARCHAR(200),
    linkedin_profile TEXT,
    experience VARCHAR(100),
    location VARCHAR(200),
    website TEXT,
    industry VARCHAR(100),
    recruitment_goals TEXT,
    hiring_domains TEXT[],
    referral_source VARCHAR(100),
    status VARCHAR(50) DEFAULT 'pending', -- 'pending', 'approved', 'rejected'
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 4. Professional Stream Posts Table
CREATE TABLE IF NOT EXISTS posts (
    id SERIAL PRIMARY KEY,
    author_id VARCHAR(128) REFERENCES users(uid) ON DELETE CASCADE,
    author_name VARCHAR(200) NOT NULL,
    author_role VARCHAR(50) NOT NULL,
    author_email VARCHAR(255) NOT NULL,
    content TEXT NOT NULL,
    category VARCHAR(100) NOT NULL, -- 'Achievement', 'Global Impact', etc.
    views INTEGER DEFAULT 0,
    likes_count INTEGER DEFAULT 0,
    shares_count INTEGER DEFAULT 0,
    reposts_count INTEGER DEFAULT 0,
    is_repost BOOLEAN DEFAULT FALSE,
    repost_comment TEXT,
    parent_post_id INTEGER REFERENCES posts(id) ON DELETE SET NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- CRITICAL Indexes for high-performance Feed Fetch with Cursor Pagination
-- 10 Lakh users will fetch the social stream. We order by created_at DESC with limit.
CREATE INDEX IF NOT EXISTS idx_posts_created_at_desc ON posts (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_posts_category_created_at ON posts (category, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_posts_author_id ON posts (author_id);

-- 3. Post Likes Relationship (Join Table)
-- Eliminates double-liking and counts active unique likes
CREATE TABLE IF NOT EXISTS post_likes (
    post_id INTEGER REFERENCES posts(id) ON DELETE CASCADE,
    user_id VARCHAR(128) REFERENCES users(uid) ON DELETE CASCADE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (post_id, user_id)
);

-- Index on user_id to query all posts liked by a specific user efficiently
CREATE INDEX IF NOT EXISTS idx_post_likes_user_id ON post_likes (user_id);

-- 4. Profile Views Analytics (Auditing / Impressional Telemetry)
CREATE TABLE IF NOT EXISTS profile_views (
    id BIGSERIAL PRIMARY KEY,
    viewed_uid VARCHAR(128) REFERENCES users(uid) ON DELETE CASCADE,
    viewer_uid VARCHAR(128) REFERENCES users(uid) ON DELETE CASCADE,
    viewer_name VARCHAR(200) NOT NULL,
    viewer_role VARCHAR(50) NOT NULL,
    viewer_email VARCHAR(255) NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Main search path index: who viewed a specific user ordered by latest view
CREATE INDEX IF NOT EXISTS idx_profile_views_viewed_latest ON profile_views (viewed_uid, created_at DESC);


-- ===========================================================================
-- SCALABILITY & OPTIMIZATION TIPS FOR CLOUD SQL (10 LAKH+ STUDENTS):
-- ===========================================================================
-- 1. USE CURSOR-BASED PAGINATION: 
--    Avoid using `OFFSET 10000` because PostgreSQL has to scan the first 10,000 records.
--    Instead, query: `WHERE created_at < $1 ORDER BY created_at DESC LIMIT 20`. This uses index scan!
-- 
-- 2. PARTITIONING:
--    As the posts table grows beyond 20 Million rows, consider partitioning it by RANGE (created_at) by month. So old posts map to separate partitions.
--
-- 3. FOR LIKE COUNTER SYNCHRONIZATION:
--    Increment / Decrement posts.likes_count inside a database transaction alongside insert/delete into post_likes.
-- ===========================================================================
