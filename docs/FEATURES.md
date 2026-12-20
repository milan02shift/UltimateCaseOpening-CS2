# Features

Numbers are the defaults, most of them can be changed: [CONFIGURATION.md](CONFIGURATION.md). "Player" = somebody who signed in
with Steam. To change anything on the website he has to be **on the game server**.

## Money

- A new player starts with **$500,000**. Nobody can have more than **$16,000,000**, money over that is lost.
- The money exists only here. It can not be bought, paid out or moved to Steam.
- **Kill**: $1 while fewer than 10 players are on the server, else the victim's kills / deaths. Bonuses are added together:

| Bonus | Default |
|---|---|
| Rank on the server (flag letters) | x1.3 - x2, Admin panel -> Rank bonuses |
| Night, 00:00 - 07:59 | x2 |
| 6 hours played today | x1.5 until midnight |
| Discord linked and still a member | +0.5 |
| Promo bonus: the server's text in the Steam name, or the group's clan tag | x1.2, both x1.7 |

- **Daily activity**, time on T or CT, not AFK:

| Hours | 1 | 2.5 | 3 | 5 | 6 | 8 | 10 |
|---|---|---|---|---|---|---|---|
| Gets | $50 | $250 | 1 case | 1 agent case | $500 and x1.5 | 5 cases | $1000 |

- **Invite codes**: a new player types the code of a friend within 24 hours. He gets $250, the friend $25 once and $3 for every
  match they play together. Discord invites work the same way ($100 / $3 / $3 per match).
- **Coupons** (made in the Admin panel): a fixed amount, a random amount, or an amount that grows every minute, hour or day.
  With a start, an end and a number of uses.

## Cases

- All containers of CS2: weapon cases and terminals, map collections, souvenir packages, sticker, patch, graffiti, charm and
  music kit boxes. What is inside comes from the game's own files.
- Our own cases: one per gun type (AK-47, M4A4, M4A1-S, AWP, pistols, SMGs, heavy ...), one per knife, gloves, agents.
- Open one or up to five at once. 10 % of the guns that can have StatTrak get it. The chances are the same for everybody.
- Prices are market prices. What no market sells costs $0.03 until one does.
- Items that are in no container are **Unique map drops**.

## Inventory and loadout

- Equip for T and CT like in CS2: guns, Zeus, knife, gloves, agent, music kit, pin or medal, graffiti.
- 3D inspect of guns, knives, gloves, agents, charms.
- Stickers, patches and charms: placed, turned and scraped freely on the 3D model.
- Made-up skins: any finish on any gun or knife that never had it.
- Tools like in the CS2 store: Name Tag, StatTrak Swap Tool, Charm Detachment Pack, Sticker Slab, Storage Unit.
- Trade Up: 10 items of one rarity for one of the next.
- The lamp of the inventory: green = everybody can send trade offers, red = nobody, yellow = locked by an admin.

## Between players

- **Market**: list an item for $0.03 - $1,000,000, the fee is 15 %.
- **Trade offers** like on Steam, up to 10 items per side, items only. The other player gets a question in the game and answers
  `!yes` or `!no` within 15 seconds. After `!yes` he has 2 minutes on the website and must open every item of the offer
  before *Accept* works.
- **Gifts**, from 10 players on the server: a random gun skin for one random player ($100), for half of them ($500) or for
  everybody ($1000). No knives or gloves, rarer skins come less often.

## End of the match

Only players on T or CT get something. Bots do not count.

| Who | Gets |
|---|---|
| Fewer than 10 players | Everybody 1 random weapon case |
| 10 or more, a rank up | **Care Package**: 4 items (case, gun skin, 2 stickers or graffiti), takes 2 |
| 10 or more, no rank up | 1 case or 1 gun skin |
| Night | 1 more case |
| 10 / 20 / 30 players | 1 / 2 / 3 random players get a box of this map |
| 10 / 20 / 30 players, not on the maps of the Premier pool | 2 / 3 / 5 random players get a **Unique** item |

- The player takes his drop on the website, the window opens by itself.
- Everybody sees the drops in chat with the sound of the game.
- **Rank**: a won match = a rank up, three lost = a rank up, after changing the team himself two wins.
- **Rank 40** = the newest Service Medal. Reaching 40 again makes the medal he owns the next colour.

## In the game

- What is changed on the website is on the player in about 2 seconds.
- StatTrak counts kills of players, not of bots.
- Graffiti on the wall: press F twice or `!spray`.
- `!ucochat` and `!ucosound`: every player switches the item lines and sounds off for himself.
- Several game servers can use one database. Money, items and rank go with the player.

## Admin panel

Who sees what is set by flag letters, per part:

- **Players**: every inventory, add / change / delete items, money, trade lock
- **Add item** to one player, all, some random ones, the best or the worst, at once or with the next drop
- **Logs**: money, market, trades, gifts, drops, coupons, admins
- **Catalog updates**: what the last CS2 update brought and where it went
- Only for the Steam IDs in `admin_owners`: **Discord**, **Steam group**, **Rank bonuses**, **Coupons**

## Discord and Steam group

- The bot links the game account with Discord: `/verify` there or `!dcverify` in the game. Linked players get a role, +0.5 for
  kills and one more case with every drop. It counts invites.
- Cards in your channels for openings, drops and market sales.
- Members of your Steam group get money ($10, set in the Admin panel) and one more case at the end of a match.

## Languages

English, German, French, Spanish, Portuguese, Italian, Hungarian, Polish, Norwegian, Swedish, Finnish, Danish, Russian, Ukrainian,
Romanian, Greek, Turkish, Czech, Slovak and Balkan. Item names stay English. The translations were made by AI too.
