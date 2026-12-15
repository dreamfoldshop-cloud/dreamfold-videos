# Dreamfold daily videos

This repo makes short vertical videos (TikTok / YouTube Shorts) for **Dreamfold One** and schedules them in Metricool.
The owner does not review videos before they go out, so every rule below is binding.

## Daily job (run by the scheduled task)

1. `./setup.sh` (installs Piper TTS + downloads voices; Playwright/Chromium and ffmpeg are preinstalled).
2. Read `log.json` (what was already published) and `THEMES.md`. Pick **2 themes** not used in the last 14 days.
3. For each theme write `scripts/<YYYY-MM-DD>_<slug>.json` (format: see existing files and the header of `pipeline/render.js`).
   - Language: Spanish (Spain), `"lang": "es"`. 6–9 segments, 20–35 s total. Structure: hook/problem → product → one concrete benefit → end card.
   - The last segment is always `{"scene": "end", "say": "Dreamfold. Link en la bio."}`.
   - Vary the hook, scene order and headlines so videos don't look identical. Don't reuse a hook sentence from `log.json`.
4. `pipeline/make.sh scripts/<file>.json` for each. Open `work/<name>/sheet.png` and check: no overlapping text, no empty frames, captions readable. Fix and re-render if needed.
5. `git add scripts out log.json && git commit && git push` (videos must be pushed before scheduling: Metricool downloads them from the public raw URL
   `https://raw.githubusercontent.com/dreamfoldshop-cloud/dreamfold-videos/main/out/<name>.mp4`). Check the URL returns 200 before scheduling.
6. Schedule each video in Metricool (`createScheduledPost`, blogId `8101410`, timezone `Europe/Lisbon`), providers `tiktok` and `youtube`:
   - Slots are 13:00 and 20:00 Lisbon (= 14:00 / 21:00 Madrid). Check `getScheduledPosts` and use the first day after today whose two slots are free.
   - `tiktokData`: `{"title": <short title, required>, "isAigc": true, "privacyOption": "PUBLIC_TO_EVERYONE"}` (AI voice + generated visuals). `youtubeData`: `{"title": <youtube_title>, "type": "short", "madeForKids": false, "isAiGeneratedContent": true}`.
   - text = the script's `caption`; media = the raw URL. `autoPublish: true`.
7. Append both entries to `log.json` (date, name, theme, hook, url, metricool planner URL) and push.
8. Delete `out/*.mp4` older than 10 days (already published) and push, to keep the repo small.
9. Finish with a 3-line summary: what was scheduled, when, and any problem. If something failed, say exactly what and do not pretend it worked.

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
