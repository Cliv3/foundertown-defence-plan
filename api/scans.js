// Vercel serverless function — shared scoreboard backend.
// GET  /api/scans        → recent scans (newest first)
// POST /api/scans        → add a scan { name, isTraitor, confidence, evidence }
// The Neon connection string lives in the DATABASE_URL env var (server-side only).

import { neon } from "@neondatabase/serverless";

const sql = neon(process.env.DATABASE_URL);

function cors(res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, DELETE, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
}

export default async function handler(req, res) {
  cors(res);

  if (req.method === "OPTIONS") {
    return res.status(204).end();
  }

  try {
    if (req.method === "GET") {
      const rows = await sql`
        SELECT id, name, is_traitor, confidence, evidence, created_at
        FROM scans
        ORDER BY created_at DESC
        LIMIT 200
      `;
      return res.status(200).json({ scans: rows.map(serialize) });
    }

    if (req.method === "POST") {
      const body = typeof req.body === "string" ? JSON.parse(req.body || "{}") : req.body || {};
      const name = String(body.name ?? "").trim();
      const isTraitor = Boolean(body.isTraitor);
      const confidence = Math.max(0, Math.min(100, Math.round(Number(body.confidence) || 0)));
      const evidence = String(body.evidence ?? "").slice(0, 200);

      if (!name) return res.status(400).json({ error: "name is required" });
      if (name.length > 40) return res.status(400).json({ error: "name too long" });

      const [row] = await sql`
        INSERT INTO scans (name, is_traitor, confidence, evidence)
        VALUES (${name}, ${isTraitor}, ${confidence}, ${evidence})
        RETURNING id, name, is_traitor, confidence, evidence, created_at
      `;
      return res.status(201).json({ scan: serialize(row) });
    }

    if (req.method === "DELETE") {
      await sql`TRUNCATE scans RESTART IDENTITY`;
      return res.status(200).json({ ok: true });
    }

    res.setHeader("Allow", "GET, POST, DELETE, OPTIONS");
    return res.status(405).json({ error: "method not allowed" });
  } catch (err) {
    console.error("scans api error:", err);
    return res.status(500).json({ error: "server error" });
  }
}

function serialize(row) {
  return {
    id: String(row.id),
    name: row.name,
    isTraitor: row.is_traitor,
    confidence: row.confidence,
    evidence: row.evidence,
    ts: new Date(row.created_at).getTime(),
  };
}
