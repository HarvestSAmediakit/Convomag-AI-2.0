import { query } from './pool.js';

// --- TypeScript Interfaces for Core Entities ---

export interface DbUser {
  id: number;
  firebase_uid: string;
  email: string;
  display_name: string | null;
  avatar_url: string | null;
  role: 'reader' | 'author' | 'publisher' | 'admin';
  created_at: Date;
  updated_at: Date;
}

export interface DbMagazine {
  id: number;
  title: string;
  description: string | null;
  cover_url: string | null;
  author_id: number | null;
  file_path: string | null;
  status: 'draft' | 'processing' | 'active' | 'archived';
  created_at: Date;
  updated_at: Date;
}

export interface DbPost {
  id: number;
  magazine_id: number | null;
  title: string;
  content: string;
  summary: string | null;
  author_id: number | null;
  status: 'draft' | 'published' | 'archived';
  created_at: Date;
  updated_at: Date;
}

export interface DbComment {
  id: number;
  post_id: number;
  user_id: number;
  content: string;
  parent_id: number | null;
  created_at: Date;
  updated_at: Date;
}

export interface DbBookmark {
  id: number;
  user_id: number;
  post_id: number | null;
  magazine_id: number | null;
  created_at: Date;
}

// --- Query & Data Layer Helpers (with Two-Layer Exception Safety) ---

/**
 * Sync user from authentication provider (Firebase Auth) into PostgreSQL
 */
export async function syncUser(firebaseUid: string, email: string, displayName?: string, avatarUrl?: string): Promise<DbUser> {
  try {
    const checkRes = await query(`SELECT * FROM users WHERE firebase_uid = $1`, [firebaseUid]);
    if (checkRes.rows.length > 0) {
      // User exists, optionally update email or display name
      const updateRes = await query(
        `UPDATE users 
         SET email = $1, display_name = COALESCE($2, display_name), avatar_url = COALESCE($3, avatar_url), updated_at = CURRENT_TIMESTAMP
         WHERE firebase_uid = $4
         RETURNING *`,
        [email, displayName || null, avatarUrl || null, firebaseUid]
      );
      return updateRes.rows[0];
    } else {
      // First sign in, create user
      const insertRes = await query(
        `INSERT INTO users (firebase_uid, email, display_name, avatar_url, role)
         VALUES ($1, $2, $3, $4, 'reader')
         RETURNING *`,
        [firebaseUid, email, displayName || null, avatarUrl || null]
      );
      return insertRes.rows[0];
    }
  } catch (error) {
    console.error("Database user sync failure:", error);
    throw new Error("Could not register or sync user profile in PostgreSQL database.", { cause: error });
  }
}

/**
 * Create a new Post / Article
 */
export async function createPost(title: string, content: string, summary: string | null, authorId: number, magazineId?: number): Promise<DbPost> {
  try {
    const res = await query(
      `INSERT INTO posts (title, content, summary, author_id, magazine_id, status)
       VALUES ($1, $2, $3, $4, $5, 'published')
       RETURNING *`,
      [title, content, summary, authorId, magazineId || null]
    );
    return res.rows[0];
  } catch (error) {
    console.error("Database post creation failure:", error);
    throw new Error("Could not persist post in PostgreSQL database.", { cause: error });
  }
}

/**
 * Fetch posts with author info (Inner Join relationship example query)
 */
export async function getPosts(magazineId?: number): Promise<any[]> {
  try {
    let sql = `
      SELECT p.*, u.display_name as author_name, u.avatar_url as author_avatar
      FROM posts p
      LEFT JOIN users u ON p.author_id = u.id
    `;
    const params: any[] = [];
    if (magazineId) {
      sql += ` WHERE p.magazine_id = $1`;
      params.push(magazineId);
    }
    sql += ` ORDER BY p.created_at DESC`;
    const res = await query(sql, params);
    return res.rows;
  } catch (error) {
    console.error("Database posts fetch failure:", error);
    throw new Error("Could not retrieve editorial posts from PostgreSQL.", { cause: error });
  }
}

/**
 * Create a Comment with hierarchical threading constraints
 */
export async function createComment(postId: number, userId: number, content: string, parentId?: number): Promise<DbComment> {
  try {
    // If double nested or verifying parent existence:
    if (parentId) {
      const parentCheck = await query(`SELECT id FROM comments WHERE id = $1 AND post_id = $2`, [parentId, postId]);
      if (parentCheck.rows.length === 0) {
        throw new Error("Referenced parent comment does not exist or isn't on this post.");
      }
    }

    const res = await query(
      `INSERT INTO comments (post_id, user_id, content, parent_id)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [postId, userId, content, parentId || null]
    );
    return res.rows[0];
  } catch (error) {
    console.error("Database comment creation failure:", error);
    throw new Error("Could not persist comment in PostgreSQL database.", { cause: error });
  }
}

/**
 * Get Comment Thread with nested hierarchies
 */
export async function getCommentsForPost(postId: number): Promise<any[]> {
  try {
    const res = await query(
      `SELECT c.*, u.display_name, u.avatar_url
       FROM comments c
       JOIN users u ON c.user_id = u.id
       WHERE c.post_id = $1
       ORDER BY c.created_at ASC`,
      [postId]
    );
    return res.rows;
  } catch (error) {
    console.error("Database comments fetch failure:", error);
    throw new Error("Could not retrieve discussion comments from PostgreSQL.", { cause: error });
  }
}

/**
 * Save/Bookmark a post or magazine
 */
export async function addBookmark(userId: number, postId: number | null, magazineId: number | null): Promise<DbBookmark> {
  try {
    if (!postId && !magazineId) {
      throw new Error("Must specify either post_id or magazine_id to bookmark.");
    }
    const res = await query(
      `INSERT INTO bookmarks (user_id, post_id, magazine_id)
       VALUES ($1, $2, $3)
       ON CONFLICT DO NOTHING
       RETURNING *`,
      [userId, postId, magazineId]
    );
    return res.rows[0];
  } catch (error) {
    console.error("Database bookmark addition failure:", error);
    throw new Error("Could not add bookmark to PostgreSQL database.", { cause: error });
  }
}
