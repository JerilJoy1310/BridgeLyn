import { Request, Response } from "express";
import { dbQuery, getDbPool } from "./db.js";

/**
 * HIGH-PERFORMANCE POSTGRESQL POSTS API CONTROLLER
 * Optimized to handle millions of records (10 Lakh+ students)
 */

// 1. Get Feed (Cursor-based Pagination to support efficient scrolling at scale)
export async function getPostgresFeed(req: Request, res: Response) {
  try {
    const { lastTimestamp, limit = 20, category } = req.query;
    
    // Parse pagination limit
    const parsedLimit = Math.min(100, parseInt(limit as string) || 20);
    
    let queryText = "";
    let params: any[] = [];

    // Cursor Pagination (Optimal for 10 Lakh users):
    // Standard OFFSET scans all skipped rows; CURSOR jumps directly using indexing (created_at DESC index)
    if (category) {
      if (lastTimestamp) {
        queryText = `
          SELECT p.*, 
            coalesce((SELECT json_object_agg(user_id, true) FROM post_likes WHERE post_id = p.id), '{}'::json) as likes,
            coalesce(json_build_object(
              'id', parent.id,
              'authorName', parent.author_name,
              'authorRole', parent.author_role,
              'content', parent.content,
              'category', parent.category
            ), null) as parentPost
          FROM posts p
          LEFT JOIN posts parent ON p.parent_post_id = parent.id
          WHERE p.category = $1 AND p.created_at < $2
          ORDER BY p.created_at DESC
          LIMIT $3
        `;
        params = [category, lastTimestamp, parsedLimit];
      } else {
        queryText = `
          SELECT p.*, 
            coalesce((SELECT json_object_agg(user_id, true) FROM post_likes WHERE post_id = p.id), '{}'::json) as likes,
            coalesce(json_build_object(
              'id', parent.id,
              'authorName', parent.author_name,
              'authorRole', parent.author_role,
              'content', parent.content,
              'category', parent.category
            ), null) as parentPost
          FROM posts p
          LEFT JOIN posts parent ON p.parent_post_id = parent.id
          WHERE p.category = $1
          ORDER BY p.created_at DESC
          LIMIT $2
        `;
        params = [category, parsedLimit];
      }
    } else {
      if (lastTimestamp) {
        queryText = `
          SELECT p.*, 
            coalesce((SELECT json_object_agg(user_id, true) FROM post_likes WHERE post_id = p.id), '{}'::json) as likes,
            coalesce(json_build_object(
              'id', parent.id,
              'authorName', parent.author_name,
              'authorRole', parent.author_role,
              'content', parent.content,
              'category', parent.category
            ), null) as parentPost
          FROM posts p
          LEFT JOIN posts parent ON p.parent_post_id = parent.id
          WHERE p.created_at < $1
          ORDER BY p.created_at DESC
          LIMIT $2
        `;
        params = [lastTimestamp, parsedLimit];
      } else {
        queryText = `
          SELECT p.*, 
            coalesce((SELECT json_object_agg(user_id, true) FROM post_likes WHERE post_id = p.id), '{}'::json) as likes,
            coalesce(json_build_object(
              'id', parent.id,
              'authorName', parent.author_name,
              'authorRole', parent.author_role,
              'content', parent.content,
              'category', parent.category
            ), null) as parentPost
          FROM posts p
          LEFT JOIN posts parent ON p.parent_post_id = parent.id
          ORDER BY p.created_at DESC
          LIMIT $1
        `;
        params = [parsedLimit];
      }
    }

    const { rows } = await dbQuery(queryText, params);
    
    // Map database snake_case keys to match your frontend's camelCase variables
    const formattedRows = rows.map(post => ({
      id: String(post.id),
      authorId: post.author_id,
      authorName: post.author_name,
      authorRole: post.author_role,
      authorEmail: post.author_email,
      content: post.content,
      category: post.category,
      views: post.views,
      likesCount: post.likes_count,
      sharesCount: post.shares_count,
      repostsCount: post.reposts_count,
      isRepost: post.is_repost,
      repostComment: post.repost_comment,
      parentPost: post.parentpost,
      likes: post.likes || {},
      timestamp: { seconds: Math.floor(new Date(post.created_at).getTime() / 1000) }
    }));

    return res.status(200).json({ 
      posts: formattedRows,
      nextCursor: formattedRows.length > 0 ? formattedRows[formattedRows.length - 1].timestamp.seconds : null
    });
  } catch (error: any) {
    console.error("[Postgres API] Error retrieving feed:", error);
    return res.status(500).json({ error: error.message });
  }
}

// 2. Create Post
export async function createPostgresPost(req: Request, res: Response) {
  try {
    const { authorId, authorName, authorRole, authorEmail, content, category } = req.body;

    if (!authorId || !content || !category) {
      return res.status(400).json({ error: "Missing required fields." });
    }

    const queryText = `
      INSERT INTO posts (author_id, author_name, author_role, author_email, content, category)
      VALUES ($1, $2, $3, $4, $5, $6)
      RETURNING *
    `;
    const params = [authorId, authorName || "Anonymous", authorRole || "student", authorEmail || "", content.trim(), category];

    const { rows } = await dbQuery(queryText, params);
    const newPost = rows[0];

    return res.status(201).json({
      status: "success",
      post: {
        id: String(newPost.id),
        authorId: newPost.author_id,
        authorName: newPost.author_name,
        authorRole: newPost.author_role,
        content: newPost.content,
        category: newPost.category,
        timestamp: { seconds: Math.floor(new Date(newPost.created_at).getTime() / 1000) }
      }
    });
  } catch (error: any) {
    console.error("[Postgres API] Error creating post:", error);
    return res.status(500).json({ error: error.message });
  }
}

// 3. Concurrency-Safe Like Post (Handles atomic updates via Transactions)
export async function togglePostgresLike(req: Request, res: Response) {
  const pool = getDbPool();
  const client = await pool.connect();

  try {
    const { postId, userId } = req.body;

    if (!postId || !userId) {
      return res.status(400).json({ error: "Missing postId or userId." });
    }

    // Start database transaction
    await client.query('BEGIN');

    // Check if like exists
    const checkQuery = `SELECT 1 FROM post_likes WHERE post_id = $1 AND user_id = $2`;
    const checkRes = await client.query(checkQuery, [postId, userId]);
    const hasLiked = checkRes.rows.length > 0;

    if (hasLiked) {
      // 1. Remove like record
      await client.query(`DELETE FROM post_likes WHERE post_id = $1 AND user_id = $2`, [postId, userId]);
      
      // 2. Atomically decrement likes count
      await client.query(`UPDATE posts SET likes_count = GREATEST(0, likes_count - 1) WHERE id = $1`, [postId]);
      
      await client.query('COMMIT');
      return res.status(200).json({ liked: false, likesCount: -1 });
    } else {
      // 1. Add unique like record
      await client.query(`INSERT INTO post_likes (post_id, user_id) VALUES ($1, $2)`, [postId, userId]);
      
      // 2. Atomically increment likes count
      await client.query(`UPDATE posts SET likes_count = likes_count + 1 WHERE id = $1`, [postId]);
      
      await client.query('COMMIT');
      return res.status(200).json({ liked: true, likesCount: 1 });
    }

  } catch (error: any) {
    await client.query('ROLLBACK');
    console.error("[Postgres API] Transaction failed during toggle-like:", error);
    return res.status(500).json({ error: error.message });
  } finally {
    // Release connection back to pool
    client.release();
  }
}
