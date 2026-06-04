import { query } from './pool.js';

export async function initDb() {
  console.log("Initializing PostgreSQL database schema...");
  try {
    // 1. Install extension pgvector if available, but wrap in try-catch in case of lack of user permission
    try {
      await query(`CREATE EXTENSION IF NOT EXISTS vector;`);
      console.log("Successfully confirmed/created 'vector' extension.");
    } catch (e) {
      console.warn("Could not create 'vector' extension. pgvector features might be constrained.", e);
    }

    // 2. Create users table
    await query(`
      CREATE TABLE IF NOT EXISTS users (
        id SERIAL PRIMARY KEY,
        firebase_uid VARCHAR(128) UNIQUE NOT NULL,
        email VARCHAR(255) UNIQUE NOT NULL,
        display_name VARCHAR(255),
        avatar_url TEXT,
        role VARCHAR(50) DEFAULT 'reader',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);
    console.log("Users table verified.");

    // 3. Create magazines table
    await query(`
      CREATE TABLE IF NOT EXISTS magazines (
        id SERIAL PRIMARY KEY,
        title VARCHAR(255) NOT NULL,
        description TEXT,
        cover_url TEXT,
        author_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
        file_path TEXT,
        status VARCHAR(50) DEFAULT 'draft',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);
    console.log("Magazines table verified.");

    // 4. Create posts or articles table
    await query(`
      CREATE TABLE IF NOT EXISTS posts (
        id SERIAL PRIMARY KEY,
        magazine_id INTEGER REFERENCES magazines(id) ON DELETE CASCADE,
        title VARCHAR(255) NOT NULL,
        content TEXT NOT NULL,
        summary TEXT,
        author_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
        status VARCHAR(50) DEFAULT 'published',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);
    console.log("Posts / Articles table verified.");

    // 5. Create comments table
    await query(`
      CREATE TABLE IF NOT EXISTS comments (
        id SERIAL PRIMARY KEY,
        post_id INTEGER REFERENCES posts(id) ON DELETE CASCADE,
        user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
        content TEXT NOT NULL,
        parent_id INTEGER REFERENCES comments(id) ON DELETE CASCADE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);
    console.log("Comments table verified.");

    // 6. Create bookmarks / saved items table
    await query(`
      CREATE TABLE IF NOT EXISTS bookmarks (
        id SERIAL PRIMARY KEY,
        user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
        post_id INTEGER REFERENCES posts(id) ON DELETE CASCADE,
        magazine_id INTEGER REFERENCES magazines(id) ON DELETE CASCADE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        CONSTRAINT unique_user_post_bookmark UNIQUE (user_id, post_id),
        CONSTRAINT unique_user_magazine_bookmark UNIQUE (user_id, magazine_id)
      );
    `);
    console.log("Bookmarks table verified.");

    // 7. Create knowledge_chunks table (referenced for Conversational AI overlays)
    await query(`
      CREATE TABLE IF NOT EXISTS knowledge_chunks (
        id SERIAL PRIMARY KEY,
        tenant_id VARCHAR(100),
        document_id VARCHAR(255),
        chunk_index INTEGER,
        content TEXT NOT NULL,
        embedding vector(1536)
      );
    `);
    console.log("Knowledge chunks vector table verified.");

    // 8. Create chat_sessions table for active overlays
    await query(`
      CREATE TABLE IF NOT EXISTS chat_sessions (
        id SERIAL PRIMARY KEY,
        user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
        magazine_id INTEGER REFERENCES magazines(id) ON DELETE CASCADE,
        title VARCHAR(255) DEFAULT 'New AI Session',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);
    console.log("Chat sessions table verified.");

    // 9. Create chat_messages table
    await query(`
      CREATE TABLE IF NOT EXISTS chat_messages (
        id SERIAL PRIMARY KEY,
        session_id INTEGER REFERENCES chat_sessions(id) ON DELETE CASCADE,
        sender VARCHAR(50) NOT NULL,
        text TEXT NOT NULL,
        thought TEXT,
        citations INTEGER[],
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);
    console.log("Chat messages table verified.");

    // 10. Index optimization for Relationships and Foreign Keys
    await query(`CREATE INDEX IF NOT EXISTS idx_users_firebase_uid ON users(firebase_uid);`);
    await query(`CREATE INDEX IF NOT EXISTS idx_magazines_author_id ON magazines(author_id);`);
    await query(`CREATE INDEX IF NOT EXISTS idx_posts_magazine_id ON posts(magazine_id);`);
    await query(`CREATE INDEX IF NOT EXISTS idx_posts_author_id ON posts(author_id);`);
    await query(`CREATE INDEX IF NOT EXISTS idx_comments_post_id ON comments(post_id);`);
    await query(`CREATE INDEX IF NOT EXISTS idx_comments_user_id ON comments(user_id);`);
    await query(`CREATE INDEX IF NOT EXISTS idx_comments_parent_id ON comments(parent_id);`);
    await query(`CREATE INDEX IF NOT EXISTS idx_bookmarks_user_id ON bookmarks(user_id);`);
    await query(`CREATE INDEX IF NOT EXISTS idx_chat_sessions_user_id ON chat_sessions(user_id);`);
    await query(`CREATE INDEX IF NOT EXISTS idx_chat_sessions_magazine_id ON chat_sessions(magazine_id);`);
    await query(`CREATE INDEX IF NOT EXISTS idx_chat_messages_session_id ON chat_messages(session_id);`);
    console.log("Indexes successfully created / verified.");

    console.log("PostgreSQL database schema initialization completed successfully!");
  } catch (error) {
    console.error("Database schema initialization failed. Is DATABASE_URL correct?", error);
  }
}
