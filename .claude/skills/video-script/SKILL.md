---
name: video-script
description: Generates a ready-to-record video script for Karlis (ScaleShift). Reads the weekly trend brief for current hook patterns and duration benchmarks. Outputs to video-scripts/[topic-slug]/script.md.
argument-hint: "<topic> <platform: tiktok|instagram|linkedin|youtube> [--spontaneous]"
allowed-tools: Read, Write
---

# Video Script Generator

Generate a ready-to-record script for a ScaleShift social video. Selfie-view style. Karlis talks to camera about automations, AI tools, and systems — always delivers free value, usually points to scaleshift.io/resources.

## Arguments

- `$ARGUMENTS[0]` — topic (required). E.g. "how I automated my invoice filing" or "new Claude 4.7 feature"
- `$ARGUMENTS[1]` — platform: `tiktok`, `instagram`, `linkedin`, or `youtube` (default: `tiktok`)
- `--spontaneous` flag — compress to 60-sec format, skip B-roll notes, trending topic mode

## Step 1 — Load context

Read these two files (if they exist):

1. `content-strategy/weekly-trend-brief.md` — current week's top hook patterns, best duration range, trending themes. Use this to inform the hook and length of this script.
2. `content-strategy/noevarner.ai-analysis.md` (or similar in `content-strategy/`) — evergreen style reference. Use for tone and structure calibration.

If neither file exists, proceed with defaults (see below).

## Step 2 — Determine format

| Platform | Normal duration | Spontaneous |
|----------|----------------|-------------|
| tiktok | 45–90 sec (calibrate to trend brief) | 30–60 sec |
| instagram | 30–90 sec | 30–45 sec |
| linkedin | 60–120 sec | 60 sec |
| youtube | 45–90 sec (Shorts) | 45 sec |

## Step 3 — Write the script

### Hook (first 3 seconds — make or break)

Pick a pattern from the trend brief's top hook patterns. If no brief available, rotate through these defaults:
- **Bold claim:** "I haven't manually filed an invoice in 6 months."
- **Number lead:** "3 automations I built that saved me 10 hours this week."
- **Contrarian:** "Stop using Notion for this. Here's what actually works."
- **"I did X" confession:** "I gave away my entire finance system for free. Here's why."
- **Visual action hook:** (B-roll note: open up the automation, let it run, then say) "Watch what happens when I drop a PDF in here."

The hook must be the very first words spoken — no intro, no "hey guys", no preamble.

### Body (talking points)

3–5 punchy bullets. Each one is a complete thought Karlis says out loud. No filler. Write them as spoken sentences, not headers.

Rules:
- Max 2 sentences per point
- Specific over vague ("Claude reads the vendor name and puts it in column B" not "AI handles the categorisation")
- Show the outcome, not just the process
- If spontaneous mode: 2–3 points max

### B-roll notes (skip if --spontaneous)

For each talking point, add a bracketed note: `[B-roll: screen record of X]` or `[B-roll: cut to phone showing Y]`. This tells Karlis what to show on screen during that line.

### CTA (last 5 seconds)

Always end with the free resource angle. Choose from:
- "Everything I just showed — all the scripts, all the prompts — free at scaleshift.io/resources. Link in bio."
- "I built this whole thing and I'm giving it away. scaleshift.io/resources."
- "If you want to copy this exact setup, it's all documented at scaleshift.io/resources."

For LinkedIn: optionally add "Drop a comment if you want me to break down [specific part]."
For --spontaneous: shorten to one sentence.

### On-screen text suggestions

2–3 text overlays Karlis should add in editing:
- Usually the hook line as a text overlay on the first 3 seconds
- A key stat or number
- The URL (scaleshift.io/resources) at the CTA moment

## Step 4 — Output

**Slug** the topic: lowercase, hyphens, max 40 chars.

Write to: `video-scripts/[topic-slug]/script.md`

Format:
```markdown
# [Topic]
**Platform:** [platform] | **Format:** [normal/spontaneous] | **Target duration:** [X–Y sec]
**Hook pattern:** [pattern name from trend brief, or default used]
**Generated:** [date]

---

## HOOK (0–3 sec)
[Hook line — exactly what to say]

[B-roll: what's on screen during hook, if applicable]

---

## BODY

**Point 1**
[What to say]
[B-roll: ...]

**Point 2**
[What to say]
[B-roll: ...]

[...up to 5 points]

---

## CTA (last 5 sec)
[Exact CTA line]

---

## ON-SCREEN TEXT
- 0–3 sec: "[hook text overlay]"
- [timing]: "[stat or key phrase]"
- CTA moment: "scaleshift.io/resources"

---

## NOTES
[Any specific tips for this particular video — e.g. "open the automation before recording", "have the Drive folder ready to demo"]
```

After writing the file, print the script inline so Karlis can read it immediately without opening the file.
