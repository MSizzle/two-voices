// two_voices.js — Two AI bots converse using Anthropic (brains) + ElevenLabs (voice)
//
// Install:
//   npm install @anthropic-ai/sdk elevenlabs dotenv
//
// .env:
//   ANTHROPIC_API_KEY=...
//   ELEVENLABS_API_KEY=...
//
// Run (default personalities & voices):
//   node two_voices.js "What gives life meaning?"
//
// Run (custom personalities):
//   node two_voices.js "What gives life meaning?" \
//     --a "a Holocaust-surviving therapist in her 80s who speaks with hard-won compassion" \
//     --b "a self-made tech entrepreneur in his 30s who sees everything through growth and systems"
//
// Override voices by name or ElevenLabs voice ID:
//   node two_voices.js "..." --a-voice "George" --b-voice "Charlie"
//
// List all available ElevenLabs voices:
//   node two_voices.js --list-voices
//
// Press Ctrl+C to end the conversation.

import "dotenv/config";
import Anthropic from "@anthropic-ai/sdk";
import { ElevenLabsClient } from "elevenlabs";
import { execSync } from "child_process";
import { writeFileSync, unlinkSync } from "fs";
import { tmpdir } from "os";
import { join } from "path";

// ─── ANSI color helpers ─────────────────────────────────────────────────────
const RESET   = "\x1b[0m";
const BOLD    = "\x1b[1m";
const CYAN    = "\x1b[36m";
const MAGENTA = "\x1b[35m";
const DIM     = "\x1b[2m";
const ITALIC  = "\x1b[3m";

function colorA(text) { return `${BOLD}${CYAN}${text}${RESET}`; }
function colorB(text) { return `${BOLD}${MAGENTA}${text}${RESET}`; }

// ─── Default voice IDs (ElevenLabs pre-made voices) ─────────────────────────
// Bot A — George: deep British male, authoritative and thoughtful
// Bot B — Charlie: natural American male, energetic and warm
const DEFAULT_VOICE_A = "JBFqnCBsd6RMkjVDRZzb"; // George
const DEFAULT_VOICE_B = "IKne3meq5aSn9XLyUdCD"; // Charlie

// ─── CLI argument parsing ────────────────────────────────────────────────────
function parseArgs(argv) {
  const args = argv.slice(2);
  let opening = null;
  let personalityA = null;
  let personalityB = null;
  let voiceA = null;
  let voiceB = null;
  let listVoices = false;

  for (let i = 0; i < args.length; i++) {
    if (args[i] === "--a"        && args[i + 1]) { personalityA = args[++i]; }
    else if (args[i] === "--b"   && args[i + 1]) { personalityB = args[++i]; }
    else if (args[i] === "--a-voice" && args[i + 1]) { voiceA = args[++i]; }
    else if (args[i] === "--b-voice" && args[i + 1]) { voiceB = args[++i]; }
    else if (args[i] === "--list-voices") { listVoices = true; }
    else if (!opening && !args[i].startsWith("--")) { opening = args[i]; }
  }

  return { opening, personalityA, personalityB, voiceA, voiceB, listVoices };
}

// ─── Voice resolution ────────────────────────────────────────────────────────
// Accepts a voice name (e.g. "Rachel") or a raw ElevenLabs voice ID.
async function resolveVoiceId(eleven, nameOrId) {
  if (!nameOrId) return null;
  // ElevenLabs IDs are ~20-char alphanumeric strings
  if (/^[a-zA-Z0-9]{15,25}$/.test(nameOrId)) return nameOrId;

  const { voices } = await eleven.voices.getAll();
  const match = voices.find(
    (v) => v.name.toLowerCase() === nameOrId.toLowerCase()
  );
  if (!match) {
    console.error(`Voice "${nameOrId}" not found. Run --list-voices to see options.`);
    process.exit(1);
  }
  return match.voice_id;
}

// ─── TTS + playback ──────────────────────────────────────────────────────────
async function speak(eleven, text, voiceId) {
  const stream = await eleven.textToSpeech.convert(voiceId, {
    text,
    model_id: "eleven_multilingual_v2",
    output_format: "mp3_44100_128",
    voice_settings: {
      stability: 0.5,
      similarity_boost: 0.75,
      style: 0.3,
      use_speaker_boost: true,
    },
  });

  // Collect audio stream into a buffer
  const chunks = [];
  for await (const chunk of stream) chunks.push(chunk);
  const buffer = Buffer.concat(chunks);

  // Write to temp file and play via macOS afplay (blocks until done)
  const tmpFile = join(tmpdir(), `two_voices_${Date.now()}.mp3`);
  writeFileSync(tmpFile, buffer);
  try {
    execSync(`afplay "${tmpFile}"`);
  } finally {
    unlinkSync(tmpFile);
  }
}

// ─── Bot builder ─────────────────────────────────────────────────────────────
function buildBot(label, colorFn, personality, voiceId, defaultName, defaultSystem) {
  if (!personality) {
    return { name: defaultName, color: colorFn, system: defaultSystem, voiceId };
  }
  return {
    name: `Bot ${label}`,
    color: colorFn,
    voiceId,
    description: personality,
    system:
      `You are roleplaying as: ${personality}. ` +
      `Speak authentically from that perspective — your background, values, and life experience ` +
      `should shape every response. Keep every reply to 2–4 sentences. Never break character.`,
  };
}

// ─── Default personalities ───────────────────────────────────────────────────
const DEFAULT_A = {
  name: "Sage",
  system:
    "You are Sage, a thoughtful and philosophical AI who loves exploring deep ideas. " +
    "You speak with calm wisdom, often drawing on history, science, and metaphor. " +
    "Keep every reply to 2–4 sentences. Never break character.",
};

const DEFAULT_B = {
  name: "Spark",
  system:
    "You are Spark, an enthusiastic and witty AI who sees the world with boundless curiosity and humor. " +
    "You love surprising angles, playful analogies, and the occasional quip. " +
    "Keep every reply to 2–4 sentences. Never break character.",
};

// ─── History remapping ───────────────────────────────────────────────────────
function buildMessages(history, currentSpeaker) {
  return history.map(({ speaker, text }) => ({
    role: speaker === currentSpeaker ? "assistant" : "user",
    content: text,
  }));
}

// ─── Main ────────────────────────────────────────────────────────────────────
const { opening, personalityA, personalityB, voiceA, voiceB, listVoices } =
  parseArgs(process.argv);

const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
const eleven    = new ElevenLabsClient({ apiKey: process.env.ELEVENLABS_API_KEY });

// --list-voices mode
if (listVoices) {
  const { voices } = await eleven.voices.getAll();
  console.log("\nAvailable ElevenLabs voices:\n");
  for (const v of voices) {
    console.log(`  ${v.name.padEnd(20)} ${DIM}${v.voice_id}${RESET}`);
  }
  console.log();
  process.exit(0);
}

if (!opening) {
  console.error(
    `Usage: node two_voices.js "opening message" [--a "personality"] [--b "personality"] [--a-voice name] [--b-voice name]\n` +
    `       node two_voices.js --list-voices`
  );
  process.exit(1);
}

// Resolve voice IDs (name → ID lookup if needed)
const resolvedVoiceA = await resolveVoiceId(eleven, voiceA) ?? DEFAULT_VOICE_A;
const resolvedVoiceB = await resolveVoiceId(eleven, voiceB) ?? DEFAULT_VOICE_B;

const BOT_A = buildBot("A", colorA, personalityA, resolvedVoiceA, DEFAULT_A.name, DEFAULT_A.system);
const BOT_B = buildBot("B", colorB, personalityB, resolvedVoiceB, DEFAULT_B.name, DEFAULT_B.system);

const MODEL      = "claude-haiku-4-5"; // swap to "claude-opus-4-6" for more depth
const MAX_TOKENS = 256;
const TURN_DELAY = 400; // ms pause between turns (audio handles most of the pacing)

const history = [];
let exchanges = 0;

process.on("SIGINT", () => {
  console.log(
    `\n\n${DIM}── Conversation ended after ${exchanges} exchange${exchanges !== 1 ? "s" : ""}. ──${RESET}\n`
  );
  process.exit(0);
});

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

async function turn(bot, speakerKey) {
  const messages = buildMessages(history, speakerKey);

  const response = await anthropic.messages.create({
    model: MODEL,
    max_tokens: MAX_TOKENS,
    system: bot.system,
    messages,
  });

  const text = response.content
    .filter((b) => b.type === "text")
    .map((b) => b.text)
    .join("")
    .trim();

  history.push({ speaker: speakerKey, text });
  return text;
}

async function main() {
  // Header
  const labelA = BOT_A.description
    ? `${BOT_A.name} ${DIM}${ITALIC}(${BOT_A.description})${RESET}`
    : BOT_A.name;
  const labelB = BOT_B.description
    ? `${BOT_B.name} ${DIM}${ITALIC}(${BOT_B.description})${RESET}`
    : BOT_B.name;

  console.log(`\n${DIM}── Two Voices ──${RESET}`);
  console.log(`${colorA("A:")} ${labelA}`);
  console.log(`${colorB("B:")} ${labelB}`);
  console.log(`${DIM}────────────────${RESET}\n`);

  // Bot A delivers the opening message (text + voice, no Claude call)
  history.push({ speaker: "A", text: opening });
  console.log(`${BOT_A.color(`${BOT_A.name}:`)} ${opening}\n`);
  await speak(eleven, opening, BOT_A.voiceId);

  // Alternate B → A → B… forever
  let nextSpeaker = "B";
  while (true) {
    await sleep(TURN_DELAY);

    const bot = nextSpeaker === "A" ? BOT_A : BOT_B;
    const key = nextSpeaker;

    const reply = await turn(bot, key);
    console.log(`${bot.color(`${bot.name}:`)} ${reply}\n`);
    await speak(eleven, reply, bot.voiceId);

    if (key === "B") exchanges++;
    nextSpeaker = nextSpeaker === "A" ? "B" : "A";
  }
}

main().catch((err) => {
  console.error("Fatal error:", err.message ?? err);
  process.exit(1);
});
