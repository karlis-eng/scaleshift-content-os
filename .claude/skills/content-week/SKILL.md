---
name: content-week
description: Content Day power tool. Scrapes @noevarner.ai's last 30 days, analyzes what's working, then plans and writes all 21 posts for the coming week across TikTok/Instagram/LinkedIn. One command does everything.
argument-hint: "[YYYY-MM-DD week start date]"
allowed-tools: Read, Write, Bash
---

# Content Week Planner

Scrape trend data, analyze it, and generate a full week of ScaleShift content — 21 posts, all platforms, all scripts ready to record.

## Arguments

- `$ARGUMENTS[0]` — week start date in YYYY-MM-DD format (defaults to next Monday if omitted)

## Platform schedule (3 posts/day, 21/week)

| Slot | Platform | Format | Pillar rotation |
|------|----------|--------|-----------------|
| Morning | TikTok | Video (25–45s) | Automation build OR AI news |
| Afternoon | Instagram | Video (Reel) OR Carousel | Automation build OR Free resource drop |
| Evening | LinkedIn | Video OR Text post | Mix — at least 2 personal posts/week |

YouTube Shorts = reposts of TikTok videos. No separate YouTube scripts needed.

---

## Steps

### 1. Scrape @noevarner.ai (last 30 days)

Load `APIFY_API_TOKEN` from `.env` at the project root.

Run:
```
node ".claude/skills/analyze-creator/scripts/apify-scrape.mjs" noevarner.ai <TOKEN>
```
from the project root. This writes `content-strategy/.raw-noevarner.ai.json`. Wait for completion (2–4 min).

If the scrape fails or returns 0 posts, continue using `content-strategy/weekly-trend-brief.md` if it exists, or proceed with defaults and warn the user.

### 2. Analyze the data

Read `content-strategy/.raw-noevarner.ai.json`. Weight posts from the last 14 days more heavily than days 15–30.

For each post extract:
- Opening hook (first line of caption)
- Video duration in seconds (null = carousel/image)
- Engagement = likes + comments
- Platform (instagram / tiktok)

Synthesize:
- **Top 3 hook patterns** ranked by avg engagement (e.g. lead magnet CTA, provocative personal, declarative hot take)
- **Sweet spot duration** — range covering the top 20% of posts by engagement
- **Top 2 themes** with momentum this week

### 3. Write trend brief

Overwrite `content-strategy/weekly-trend-brief.md` with the findings. Use this structure:

```markdown
# Weekly Trend Brief
**Generated:** [date] | **Based on:** @noevarner.ai last 30 days | **Posts analyzed:** [n]

## Top Hook Patterns
1. **[Pattern]** — avg engagement: [n] | Example: "[verbatim hook]"
2. **[Pattern]** — avg engagement: [n] | Example: "[...]"
3. **[Pattern]** — avg engagement: [n] | Example: "[...]"

## Recommended Video Duration
**Sweet spot:** [X–Y seconds]

## Top Themes
1. [Theme] — [n] posts, avg engagement [n]
2. [Theme] — [n] posts, avg engagement [n]

## Recommended Focus
- Lead with: [hook pattern]
- Keep videos: [duration range]
- Topics: [1–2 themes with momentum]
```

Delete `content-strategy/.raw-noevarner.ai.json` after writing the brief.

### 4. Plan the week

Assign topics to all 21 slots using the fresh trend data. Rules:
- No two posts on the same topic on the same day
- At least 4 of the 21 posts end with `scaleshift.io/resources` CTA
- At least 2 LinkedIn posts are "personal/life" (desk, behind the scenes, quick thought)
- TikTok gets the most hook-optimised content (highest viral potential)
- Spread the 4 content pillars: Automation builds, AI news/tools, Free resource drops, Personal/life (LinkedIn only)
- Hook patterns drawn from step 2 — rotate through top 3, don't repeat the same pattern twice in a row on the same platform

Output the week plan as a table first, then generate scripts.

### 5. Generate all scripts

For each of the 21 posts:
- Hook drawn from current trend data (step 2)
- Duration calibrated to the sweet spot from step 2
- B-roll notes for all video posts
- Carousel posts: generate a brief (topic, 5–7 slide headlines, CTA) — render separately with `/carousel`

### 6. Write output

Create folder: `content-weeks/[week-start-date]/`

Write:
- `content-weeks/[date]/week-plan.md` — 21-post table
- `content-weeks/[date]/scripts/[nn]-[platform]-[slug].md` — one per video/text post
- `content-weeks/[date]/carousel-briefs/[slug]-brief.md` — one per carousel

### 7. Create ClickUp Content Day task

Read `CLICKUP_API_KEY` and `CLICKUP_CONTENT_LIST_ID` from `.env`.

If both are present:
1. Create a ClickUp Doc via `POST https://api.clickup.com/api/v3/workspaces/90121716424/docs` with the week plan as content
2. Create a single task "Content Day — Week of [date]" in the list, scheduled on the **Friday of that week**, 10:00–14:00 (Europe/Riga = UTC+3), with the doc URL in the description
3. Use `NODE_TLS_REJECT_UNAUTHORIZED=0` for all API calls

If keys are missing, print: "ClickUp not configured — add CLICKUP_API_KEY and CLICKUP_CONTENT_LIST_ID to .env."

### 8. Report

```
Week of [date] — 21 posts planned
Trend data: [n] posts scraped from @noevarner.ai
Top hook this week: [pattern + example]
Duration sweet spot: [range]
Scripts: [n] written | Carousels: [n] briefs
ClickUp: Content Day created for [Friday date]
Output: content-weeks/[date]/
```
