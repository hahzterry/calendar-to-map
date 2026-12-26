# Lumee Maps: Atlanta Social Missions
Proposed social feature name: Lumee Link. Proposed public domain: map.lumeebooth.com (not configured).

## Run and deploy
Use Node 22. Run `npm install`, `npm test`, `npm run dev` and visit http://127.0.0.1:4173.
For Vercel, choose Other, repository root, install command `npm install`, build command `npm run build`, output directory `dist`. No API keys are required for the prototype. Add the custom domain in Vercel once deployed and configure DNS as instructed there.

The original MIT-licensed calendar app remains available locally. Do not expose its Python server or its arbitrary calendar URL proxy to the internet. The static build excludes that private workflow. Upstream fork source commit: 1a5d72f. Map data is licensed ODbL; preserve the attribution and distributed database.

## What is working
- Atlanta road, park, water and other geographic layers with map controls and mission markers.
- Seven demo missions at actual Atlanta places; not real scheduled events, verified venues or sponsor partnerships.
- Search, social intent (friends/network/date ideas), date range, categories, local bookmarks.
- An 18+ self-acknowledgment for viewing date ideas; not age verification.
- Invite links with mission ID, not an individual profile, private calendar or precise device location.
- Three-question pass-and-play games for different intents, voluntary skipping, and a private on-device XP passport (25 XP per mission, not verified attendance).
- Optional links to Lumee Booth events, Chat and SHOT; these are link handoffs, not API integrations. Verify target deployment before launch.
- A list fallback if WebGL is unavailable. No profiles, matches, direct messaging, RSVP, payments, attendance verification, or shared leaderboard.

## Feed and map maintenance
Edit web/discover/events.json to add public event objects or set PUBLIC_FEED in web/discover/config.mjs to a public CORS-enabled HTTPS JSON feed. Use the demo entries as a schema template. Live entries require unique id, title, lat, lon and ISO-8601 start with timezone; use demo:false. Optional end, venue, area, category, social (friends, network, date), description, priceUSD (number), ticketUrl, videoUrl, gameUrl. Links must be HTTPS. Set the event date/time accurately. Do not put API secrets in the feed, JS or Vercel public environment. Use manually curated real events before automating a WordPress/Eventonomy feed.

Atlanta map extraction includes the requested road, green, beaches, coastline and water query layers; named places are partial (2 of 4 query tiles); labels and address search aren't included. Full rebuild when map services are available:
```bash
python3 builder/build_city.py --relation 119557 --slug atlanta --display-name "Atlanta, Georgia"
```
See web/cities/atlanta/coverage.json. The public map's pitch control tilts the map, not 3D buildings. Coverage should not be interpreted as authoritative navigation.

## Production matchmaking roadmap (not part of this build)
1. Pilot organizer-curated public events with a real ticket link from Lumee Booth's Eventonomy setup. Start with one neighborhood/event cohort, not an empty citywide member map.
2. Add Supabase Auth and protected profiles, event-scoped intents, adult eligibility/age checks for dating, opt-in visibility, and preferences. Keep user-specific data private by default. Do not collect live GPS or publish home/work coordinates or calendars.
3. Event-scoped discovery: show only attendees who have explicitly opted in to that mode. Reveal chat only after separate mutual consent; permit withdrawal and blocks any time. Give hosts report tools, moderation and a safe meetup guide.
4. Event-scoped organizer check-in QR with short expiration and single-use tokens, verified server-side. XP rewards voluntary participation; never rank attractiveness, make dating a competition, or reward messages to unwilling people.
5. Connect verified Eventonomy ticket/order data through a server-side supported integration and signed events/webhooks where available. Keep Eventonomy as ticket source of truth. Confirm plugin capabilities before designing the adapter.
6. Add private messaging with access checks, limits, reporting, deletion and moderation. Never assume a public Chat link provides private matchmaking or account identity.
7. Use Supabase row-level security and server authorization for profiles, intent, RSVP, matches, chats, reports and check-ins; test denied access, token replay, account abuse, blocks and deletion. Store analytics as aggregated event totals, not sensitive dating preferences.
8. Offer sponsor quests, organizer promotion, group challenge tournaments and optional Lumee Booth media/physical keepsakes. Sponsorships do not buy access to member data or guaranteed connections.

Proposed UX: discover a public experience, choose a social intent, opt in to attendee discovery, mutual connect, meet at the public event, play a voluntary quest, share a personal keepsake. Measure consenting participants, repeat visits, opt-in matches and attributable ticket conversions. Keep friendship/networking useful independently of dating.
