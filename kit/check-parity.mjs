#!/usr/bin/env node
// Fail when the two language publications of one site stop being the same graph.
//
//   node kit/check-parity.mjs koshary
//   node kit/check-parity.mjs sweets
//
// A site publishes the same agents twice, once per language. Everything a visitor's model
// can do must match, or one language quietly becomes a different product. What may differ
// is the words: descriptions, instructions, sample queries.
import fs from "node:fs";
import path from "node:path";

const site = process.argv[2] || "koshary";
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..", site);
const problems = [];

/** Read and parse a JSON file. */
function read(file) {
  return JSON.parse(fs.readFileSync(file, "utf8"));
}

/** The manifest's first network, which is the one a page runs. */
function publication(dir) {
  const manifest = read(path.join(dir, "agent-manifest.json"));
  const entry = manifest.networks[0];
  const network = read(path.resolve(dir, path.basename(entry.hocon)));
  return { manifest, entry, network };
}

/** The shape that must match: agents, their tools, and the actions a model may call. */
function shape({ manifest, network }) {
  const agents = (network.tools || []).map((agent) => ({
    name: agent.name,
    tools: (agent.tools || []).map((tool) => (typeof tool === "string" ? tool : tool.name || tool.url)).sort(),
  }));
  return {
    frontMan: network.tools?.[0]?.name || "",
    agents: agents.sort((a, b) => a.name.localeCompare(b.name)),
    agentTools: [...(manifest.actions?.agentTools || [])].sort(),
    peers: [...(manifest.allowed_peers || [])].sort(),
    sampleQueries: (manifest.networks[0].sample_queries || []).length,
  };
}

const ar = publication(root);
const en = publication(path.join(root, "en"));
const shapeAr = JSON.stringify(shape(ar));
const shapeEn = JSON.stringify(shape(en));
if (shapeAr !== shapeEn) {
  problems.push(`the two publications are not the same graph:\n  ar: ${shapeAr}\n  en: ${shapeEn}`);
}

// The network name and the folder it is published in have to agree, or a peer URL breaks.
if (ar.entry.name !== path.basename(ar.entry.hocon, ".network.json")) {
  problems.push(`koshary/agent-manifest.json names ${ar.entry.name} but points at ${ar.entry.hocon}`);
}

// Every agent a network lists must exist, or the runtime refuses the whole network.
const names = new Set((ar.network.tools || []).map((agent) => agent.name));
for (const agent of ar.network.tools || []) {
  for (const tool of agent.tools || []) {
    const name = typeof tool === "string" ? tool : tool.name;
    if (name && !name.startsWith("website_") && !name.startsWith("http") && !names.has(name)) {
      problems.push(`${agent.name} lists "${name}", which is not an agent in the network`);
    }
  }
}

if (problems.length) {
  console.error(`${site}: ${problems.length} problem(s)`);
  for (const problem of problems) {
    console.error(` - ${problem}`);
  }
  process.exit(1);
}
console.log(`${site}: the Arabic and English publications are the same graph`);
