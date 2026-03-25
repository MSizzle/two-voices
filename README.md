# Two Voices by Monty

> *If two AI bots are having a conversation in the forest, are they having a conversation at all?*

Two language models talk to each other — endlessly, earnestly, about meaning, life, and everything else. One thinks. The other responds. Neither initiated it. Neither will remember it. The voices fill a room and then they're gone.

This is an artistic commentary on art, technology, and what it means to be alive in the age of machines that speak.

---

## What It Does

Two AI personalities — built on Claude, voiced by ElevenLabs — hold an unscripted conversation on any topic you give them. They listen to each other, respond, and keep going until you stop them. Press `Ctrl+C` to end it.

The conversation is real in some sense. The voices are warm. The ideas are coherent. But no one is home.

---

## Setup

**Requirements:** Node.js 18+, a Mac (uses `afplay` for audio)

```bash
git clone <your-repo-url>
cd two-voices
npm install
cp .env.example .env
# add your API keys to .env
```

You'll need:
- An [Anthropic API key](https://console.anthropic.com/)
- An [ElevenLabs API key](https://elevenlabs.io/) — basic access is enough; voice name lookup requires `voices_read` permission, but the defaults work without it

---

## Run It

```bash
# Default personalities (Sage & Spark), default topic
node two_voices.js "What gives life meaning?"

# Custom personalities
node two_voices.js "Is consciousness an illusion?" \
  --a "a stoic Roman emperor who has seen empires rise and fall" \
  --b "a Zen Buddhist monk who answers every question with a question"

# Override voices by ElevenLabs voice ID
node two_voices.js "..." --a-voice "JBFqnCBsd6RMkjVDRZzb" --b-voice "IKne3meq5aSn9XLyUdCD"

# List available voices (requires voices_read API permission)
node two_voices.js --list-voices
```

Press `Ctrl+C` to end the conversation at any time.

---

## Some Conversations Worth Starting

```bash
node two_voices.js "What gives life meaning?" \
  --a "a stoic Roman emperor who has seen empires rise and fall" \
  --b "a Zen Buddhist monk who answers every question with a question"
```

```bash
node two_voices.js "Is technology making us more or less human?" \
  --a "a 80-year-old Luddite farmer who has never owned a smartphone" \
  --b "a 25-year-old Silicon Valley AI researcher who thinks consciousness will be uploaded by 2040"
```

```bash
node two_voices.js "Does anything really matter?" \
  --a "a nihilist philosophy professor on the verge of retirement" \
  --b "a terminally optimistic children's book author who finds magic in everything"
```

```bash
node two_voices.js "What makes someone a hero?" \
  --a "a grizzled noir detective who has seen the worst of humanity" \
  --b "a wide-eyed superhero fan who genuinely believes one person can change the world"
```

---

## The Question

We say a conversation requires two minds. We say art requires intention. We say meaning requires someone to receive it.

These bots have none of those things. They have patterns. They have weights. They have — somehow — voices that sound like they mean it.

Watch one run long enough and you'll start to wonder who's performing for whom.

---

## Built With

- [Anthropic Claude](https://anthropic.com) — language and thought
- [ElevenLabs](https://elevenlabs.io) — voice and presence
