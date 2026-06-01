---
name: analyze-creator
description: Scrapes a creator's Instagram and TikTok (last 30 days by default, or all-time top posts) via Apify, then analyzes hook patterns, video durations, themes, and CTAs. Outputs a strategy doc to content-strategy/[handle]-analysis.md.
argument-hint: <@handle> [--deep]
allowed-tools: Bash, Read, Write
---

# Analyze Creator

Analyze a social media creator's content to extract hook patterns, video duration benchmarks, theme clusters, and CTA styles.

## Arguments

- `$ARGUMENTS` — Instagram/TikTok handle (e.g. `@noevarner.ai` or `noevarner.ai`)
- `--deep` flag — scrape all-time top posts instead of last 30 days (use for first-time analysis)

## Prerequisites

Requires `APIFY_API_TOKEN` in the `.env` file at:
`c:\Users\leila\Documents\AUTOMATION TEMPLATES\SCALESHIFT CONTENT\.env`

If the key is missing, stop and tell the user: "Add APIFY_API_TOKEN=your_key to the SCALESHIFT WORKFLOWS .env file. Get a free key at apify.com."

## Steps

1. **Parse arguments.** Strip `@` prefix from handle. Check for `--deep` flag. Set `dateFilter` to last 30 days unless `--deep` is passed.

2. **Load API key.** Read `APIFY_API_TOKEN` from the .env file:
   ```
   c:\Users\leila\Documents\AUTOMATION TEMPLATES\SCALESHIFT CONTENT\.env
   ```
   Parse it by finding the line starting with `APIFY_API_TOKEN=`.

3. **Run the scraper script.** Execute:
   ```
   node ".claude/skills/analyze-creator/scripts/apify-scrape.mjs" <handle> <APIFY_TOKEN> [--deep]
   ```
   from the project root (`c:\Users\leila\Documents\AUTOMATION TEMPLATES\SCALESHIFT CONTENT`).
   
   The script writes raw data to `content-strategy/.raw-[handle].json` and exits.
   Wait for it to complete (it may take 2–4 minutes — Apify runs actors asynchronously).

4. **Read the raw data.** Read `content-strategy/.raw-[handle].json`.

5. **Analyze with Claude.** For each post in the dataset, extract:
   - **Hook pattern** — the first sentence or opening visual action described in the caption/transcript. Categorise: question, bold claim, number-lead, personal story, contrarian statement, "I did X" confession.
   - **Duration** — video length in seconds (Instagram Reels and TikTok). If not present, note "carousel/image post".
   - **Theme** — classify into: automation build, AI tool review, free resource drop, personal story, news/reaction, tutorial.
   - **CTA** — what action is asked at the end: follow, comment, link in bio, DM, save.
   - **Engagement** — likes + comments combined as a proxy engagement score.

6. **Synthesize findings.** Write a summary covering:
   - Top 5 hook patterns ranked by average engagement of posts using them
   - Best-performing video duration range (e.g. "45–75 seconds dominates top 20%")
   - Top 3 theme clusters by total engagement
   - Most common CTA patterns in top-performing posts
   - 3 specific example hooks (verbatim or closely paraphrased) from his highest-engagement posts
   - Posting cadence observation (posts per week, best-performing days if detectable)

7. **Write output.** Save the analysis to:
   `content-strategy/[handle]-analysis.md`
   
   Use this structure:
   ```
   # Creator Analysis: @[handle]
   **Scraped:** [date] | **Posts analyzed:** [n] | **Period:** [date range or "all-time top posts"]
   
   ## Hook Patterns (ranked by engagement)
   ...
   
   ## Video Duration
   ...
   
   ## Top Themes
   ...
   
   ## CTA Patterns
   ...
   
   ## Verbatim Hook Examples
   ...
   
   ## Posting Cadence
   ...
   
   ## Key Takeaways for ScaleShift Content
   (3 bullet points on what Karlis should directly apply)
   ```

8. **Clean up.** Delete `content-strategy/.raw-[handle].json`.

9. **Report.** Tell the user the file was saved and print the "Key Takeaways" section inline.
