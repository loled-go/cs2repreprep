# STRIKE

Original desktop WebGL 2 deathmatch. Use a mouse and keyboard. Play Now starts a bot match. For multiplayer, choose a map, host a room, send the code to friends and start once connected. Friends select Join Room and enter the code. Keep the host tab active. If mouse capture is blocked, try opening the game directly instead of in an embedded preview, or hold right mouse and drag to look.

## GitHub Pages
Commit the generated `docs` directory. In GitHub Settings → Pages choose Deploy from a branch, main, `/docs`, then Save. After changes run `npm ci` and `node pages.mjs` to regenerate docs, then commit it again. No Next.js runtime or database needed on Pages. Names, inventory, credits and recent records are saved only in this browser on this origin. Skins cost virtual credits only. Completed games pay 25 per kill.

WebRTC uses PeerJS public cloud signaling and direct peer connections. No dedicated game server. Restrictive NAT, firewalls or a signaling outage may prevent joining. Use with trusted friends: peers may see network addresses, results are client-reported and there's no anti-cheat, host migration or account security. Not designed for paid transactions or competitive rankings.

## Next.js
Set DATABASE_URL to a PostgreSQL database. Run `npm ci`, `npx drizzle-kit push` and `npm run dev`. This version also posts names and completed scores to `/api/records` for a shared top ten.

## Controls
WASD move, mouse aim, left click fire, R reload, 1/2/3 rifle/pistol/knife, F inspect, Tab scores, Esc menu. All guns are hip-fire. Repeat Space presses within 115ms of landing to stack up to six speed boosts. Holding jump does not repeat.
