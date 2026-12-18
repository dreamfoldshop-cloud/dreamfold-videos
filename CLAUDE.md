# Dreamfold daily videos

This repo makes short vertical videos (TikTok / YouTube Shorts) for **Dreamfold One** and schedules them in Metricool.
The owner does not review videos before they go out, so every rule below is binding.

## Daily job (run by the scheduled task)

1. Style: **"pro" ad style only** (owner's decision, 18 Dec 2026): no voice, problem → solution, bold word-by-word captions, music. Do NOT use the old voice pipeline (`make.sh`/`render.js`) any more.
2. Read `log.json` (what was already published) and `THEMES.md`. Pick **2 themes** not used in the last 14 days that can be told with the images below (skip themes that need images we don't have, e.g. washing, siesta on the sofa, day-time shifts).
3. For each theme write `scripts/<YYYY-MM-DD>_<slug>.json` in the `render_pro.js` format (see `scripts/DF_AD_NATAL_ES.json` and the header of `pipeline/render_pro.js`). Top-level fields: `name` (= file name without .json), `lang: "es"`, `theme`, `caption`, `youtube_title`, `tiktok_title`, `scenes`, plus the music fields (point 4).
   - 7–9 scenes, 15–20 s total, every `dur` a multiple of 0.5 (cuts land on the beat).
   - Structure: 1–2 **problem** scenes (`"tag": "PROBLEMA", "tagColor": "red", "mood": "problem"`, first one also `"hook": true`) → 1 **solution** scene (`"tag": "SOLUCIÓN", "tagColor": "green", "drop": true`) → 3–5 benefit scenes → last scene always `{"type": "end", "dur": 2.5, "cta": "Link en la bio", "sub": ""}`.
   - Captions: short (max ~7 words), Spanish, one emoji at most; wrap the key words in `*asterisks*` to highlight them. **No prices in the video** (the owner wants viewers to check the price in the shop).
   - Images (`"type": "photo", "img": …`) — use only these, with the given caption position `capY` (don't cover faces) and `zoom`/`focus`:
     - `ai_reader` — person reading in bed with the lamp on, NO mask (problem only). capY 1250, zoom [1.0,1.1], focus [0.4,0.4]
     - `ai_couple` — one sleeps with the mask while the partner reads with the lamp on (solution reveal). capY 300, zoom [1.15,1.0], focus [0.3,0.6]
     - `ai_pov` — hands holding the mask in a bedroom. capY 300, zoom [1.0,1.15], focus [0.5,0.55]
     - `ai_panel` — finger pressing the play/pause button on the mask. capY 280, zoom [1.05,1.25], focus [0.42,0.52]
     - `ai_side` — person asleep on their side wearing the mask. capY 1350, zoom [1.0,1.14], focus [0.55,0.45]
     - `ai_plane` — traveller asleep in a plane seat wearing the mask. capY 1350, zoom [1.0,1.12], focus [0.5,0.35]
     - `ai_gift` — mask next to a gift box (Christmas; **only in videos published up to 25 Dec 2026**). capY 230, zoom [1.0,1.14], focus [0.4,0.7]
     - `{"type": "lights"}` — dark room full of glowing lights (problem: light everywhere). capY 900
     Never use `cups_cut`, `main_cut` or the `*_full.jpg` supplier photos (owner: not professional). Vary order, zoom and hooks so the two daily videos don't look the same.
4. Music (never copyrighted songs — no "Last Christmas", no TikTok hits; they get muted/blocked on business accounts):
   - Use the licensed real tracks in `assets/music/LICENSES.md` (respect each track's "use until" date): `"track": "assets/music/<file>", "trackDrop": <drop from the table>` — the song's drop then lands on the SOLUCIÓN scene and the music is quieter during the problem part. Use a different track for each of the day's two videos and not the same as the previous day's (see log.json).
   - If no track is valid for the publication date (e.g. only Christmas tracks and it's after 25 Dec 2026): omit `track`/`music` and set `"seed"` 1–5 (original upbeat track), different from the previous video.
5. Render: `NODE_PATH="$(npm root -g)" node pipeline/render_pro.js scripts/<file>.json out/<name>.mp4`. Open `work/<name>/sheet.png` and also extract 3 full frames (ffmpeg -ss) to check: captions readable, not over faces, no overlap with the PROBLEMA/SOLUCIÓN tag, no empty frames. Fix and re-render if needed.
6. `git add scripts out log.json && git commit && git push` (videos must be pushed before scheduling: Metricool downloads them from the public raw URL
   `https://raw.githubusercontent.com/dreamfoldshop-cloud/dreamfold-videos/main/out/<name>.mp4`). Check the URL returns 200 before scheduling.
7. Schedule each video in Metricool (`createScheduledPost`, blogId `8101410`, timezone `Europe/Lisbon`), providers `tiktok` and `youtube`:
   - Slots are 13:00 and 20:00 Lisbon (= 14:00 / 21:00 Madrid). Check `getScheduledPosts` and use the first day after today whose two slots are free.
   - `tiktokData`: `{"title": <short title, required>, "isAigc": true, "privacyOption": "PUBLIC_TO_EVERYONE"}` (AI-generated images). `youtubeData`: `{"title": <youtube_title>, "type": "short", "madeForKids": false, "isAiGeneratedContent": true}`.
   - text = the script's `caption`; media = the raw URL. `autoPublish: true`.
8. Append both entries to `log.json` (date, name, theme, hook, url, metricool planner URL) and push.
9. Delete `out/*.mp4` older than 10 days (already published) and push, to keep the repo small.
10. Finish with a 3-line summary: what was scheduled, when, and any problem. If something failed, say exactly what and do not pretend it worked.

## Product facts — the ONLY claims allowed

- Dreamfold One: sleep mask with 3D contoured cups (space for the eyes, no pressure on eyelids), blocks light.
- Thin speakers inside the strap, audio via Bluetooth from the phone; buttons on the mask for volume/pause.
- Removable audio module; mask washable by hand.
- Price 49 €. Free tracked shipping. Packs: 2 for 80 €, 3 for 105 € (automatic discount at checkout).
- **Christmas promo (crossed-out 89 €) ends 25 Dec 2026 23:59 Lisbon.** Never mention "Navidad"/promo/89 € in videos published after 25 Dec 2026.
- Store: dreamfolds.myshopify.com/es-es — "Link en la bio".

## Never

- Invent numbers (sales, customers, ratings, % of people), testimonials, reviews, "best seller", awards, certifications or medical claims (no "cura el insomnio", no health promises).
- Invent specs not listed above (battery hours, Bluetooth version, materials, delivery times).
- Fake urgency (fake stock counts, fake deadlines). The only real deadline is the Christmas promo above.
- Show or name competitors' brands. Use other people's music or content.
- Launch paid ads or spend money.

If the owner updates facts or prices, they will change this file.
