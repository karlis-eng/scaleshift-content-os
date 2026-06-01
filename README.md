# ScaleShift — Content OS

Claude Code skills for planning and posting a week of content across TikTok, Instagram, LinkedIn, and YouTube Shorts. One command plans 21 posts, writes all scripts, and queues them in Zernio.

## What's included

| Skill | What it does |
|-------|-------------|
| `/content-week` | Scrapes trending content, analyzes hooks + durations, generates 21 scripts, creates ClickUp task |
| `/video-script` | Generates a single ready-to-record script with hook, talking points, B-roll notes, CTA |
| `/analyze-creator` | Deep scrapes any Instagram/TikTok creator via Apify and outputs a hook + theme analysis |

## How it works
1. Runs Apify scrapers on a reference creator (last 30 days)
2. Analyzes top hook patterns and video duration sweet spots
3. Generates scripts for all 21 posts using current trending patterns
4. Pushes carousels to Zernio (social media scheduler) on a schedule

## Setup
```
APIFY_API_TOKEN=
ZERNIO_API_KEY=
ZERNIO_PROFILE_ID=
ZERNIO_INSTAGRAM_ACCOUNT_ID=
ZERNIO_LINKEDIN_ACCOUNT_ID=
ZERNIO_TIKTOK_ACCOUNT_ID=
ZERNIO_YOUTUBE_ACCOUNT_ID=
CLICKUP_API_KEY=
CLICKUP_CONTENT_LIST_ID=
```

Full guide → [scaleshift.io/resources](https://scaleshift.io/resources)
