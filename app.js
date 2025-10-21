import express from "express";
import crypto from "crypto";

const app = express();
app.use(express.json());

let store = []; // in-memory

// Helper
function sha256(str) {
  return crypto.createHash("sha256").update(str).digest("hex");
}

function analyzeString(value) {
  const hash = sha256(value);
  const lower = value.toLowerCase();
  const is_palindrome = lower === [...lower].reverse().join("");
  const charFreq = {};
  for (const c of value) charFreq[c] = (charFreq[c] || 0) + 1;
  const words = value.trim().split(/\s+/).filter(Boolean);
  return {
    length: value.length,
    is_palindrome,
    unique_characters: new Set(value).size,
    word_count: words.length,
    sha256_hash: hash,
    character_frequency_map: charFreq,
  };
}

// 1. Create/Analyze
app.post("/strings", (req, res) => {
  const { value } = req.body;
  if (typeof value !== "string")
    return res.status(400).json({ error: "value must be string" });

  const hash = sha256(value);
  if (store.find((s) => s.id === hash))
    return res.status(409).json({ error: "String already exists" });

  const props = analyzeString(value);
  const record = {
    id: hash,
    value,
    properties: props,
    created_at: new Date().toISOString(),
  };
  store.push(record);
  res.status(201).json(record);
});

// 2. Get one
app.get("/strings/:value", (req, res) => {
  const val = decodeURIComponent(req.params.value);
  const found = store.find((s) => s.value === val);
  if (!found) return res.status(404).json({ error: "Not found" });
  res.json(found);
});

// 3. Get all (optional filters)
app.get("/strings", (req, res) => {
  let results = [...store];
  const q = req.query;

  if (q.is_palindrome)
    results = results.filter(
      (r) => r.properties.is_palindrome === (q.is_palindrome === "true")
    );
  if (q.min_length)
    results = results.filter(
      (r) => r.properties.length >= parseInt(q.min_length)
    );
  if (q.max_length)
    results = results.filter(
      (r) => r.properties.length <= parseInt(q.max_length)
    );
  if (q.word_count)
    results = results.filter(
      (r) => r.properties.word_count === parseInt(q.word_count)
    );
  if (q.contains_character)
    results = results.filter((r) => r.value.includes(q.contains_character));

  res.json({ data: results, count: results.length });
});

// 4. Delete
app.delete("/strings/:value", (req, res) => {
  const val = decodeURIComponent(req.params.value);
  const before = store.length;
  store = store.filter((s) => s.value !== val);
  if (store.length === before)
    return res.status(404).json({ error: "Not found" });
  res.status(204).send();
});

app.listen(3000, () =>
  console.log("Simple AF String API running on port 3000")
);
