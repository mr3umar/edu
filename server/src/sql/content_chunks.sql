CREATE TABLE IF NOT EXISTS app_edu_ai.content_chunks (
    id TEXT NOT NULL,
    user_id TEXT NOT NULL,
    
    resource_id TEXT NOT NULL,
    section_id TEXT NOT NULL,
    page_index INTEGER NOT NULL,
    chunk_index INTEGER NOT NULL,

    content TEXT NOT NULL,
    contextual_content TEXT NOT NULL,

    chunk_type TEXT,

    embedding VECTOR(1536) NOT NULL,
    embedding_model TEXT NOT NULL DEFAULT 'text-embedding-3-small',

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (user_id, id)
)
PARTITION BY HASH (user_id);

DO $$
DECLARE
    i INTEGER;
BEGIN
    FOR i IN 0..15 LOOP
        EXECUTE format(
            'CREATE TABLE IF NOT EXISTS app_edu_ai.content_chunks_p%s
             PARTITION OF app_edu_ai.content_chunks
             FOR VALUES WITH (MODULUS 16, REMAINDER %s)',
            i, i
        );
    END LOOP;
END $$;

CREATE INDEX IF NOT EXISTS content_chunks_resource_idx
    ON app_edu_ai.content_chunks (user_id, resource_id);

CREATE INDEX IF NOT EXISTS content_chunks_section_idx
    ON app_edu_ai.content_chunks (user_id, resource_id, section_id);

CREATE INDEX IF NOT EXISTS content_chunks_type_idx
    ON app_edu_ai.content_chunks (user_id, chunk_type);


-- OpenAI text-embedding-3-small: 1536 dimensions
CREATE INDEX IF NOT EXISTS content_chunks_openai_embedding_idx
ON app_edu_ai.content_chunks
USING hnsw (
    (embedding::VECTOR(1536)) vector_cosine_ops
)
WHERE embedding_model = 'text-embedding-3-small';


-- Qwen3-Embedding-0.6B: 1024 dimensions
-- CREATE INDEX content_chunks_qwen_embedding_idx
-- ON app_edu_ai.content_chunks
-- USING hnsw (
--     (embedding::VECTOR(1024)) vector_cosine_ops
-- )
-- WHERE embedding_model = 'Qwen3-Embedding-0.6B';