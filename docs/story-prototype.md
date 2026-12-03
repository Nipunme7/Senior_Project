# Story site prototype (`feature/story-prototype`)

Forced one-page scroll inspired by premium local brands (winery / product / restaurant).

## Owner flow

1. Business brief  
2. **Photos required** — pick a story beat, then upload **as many photos as you want** for it.
   Each beat needs at least **1** photo:
   - Front page / hero  
   - What you offer  
   - About / story  
   - Extra / visit  
   Descriptions are tagged `[story:front|offer|about|extra]`.  
   Optional **AI polish** per photo (`POST /v1/sites/enhance-image`) via `GEMINI_IMAGE_MODEL`  
3. Look (style, template, colors) — section picker is **locked** to the story arc  
4. Generate → edit → publish  

## Page shape (not multi-route)

MVP stays one application + one-page `WebsiteConfig`.  
Navbar links are **in-page anchors** (Offer / Story / Visit), not separate deployments or repos.

Locked sections:

`navbar → hero → services → about → contact → footer`

## Env

```bash
GEMINI_API_KEY=...
GEMINI_MODEL=gemini-3.8-flash
GEMINI_IMAGE_MODEL=gemini-2.5-flash-image
```

## Architecture note

AI still fills content + media placement inside catalog slots.  
Image enhance returns a new media file the owner uploads — React still renders catalog components only.
