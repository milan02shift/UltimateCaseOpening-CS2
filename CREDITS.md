# Other people's work

Our own code is under [GPL-3.0](LICENSE). These parts keep their own licences:

| What | Where | Licence |
|---|---|---|
| [CounterStrikeSharp](https://github.com/roflmuffin/CounterStrikeSharp) | API of the plugin (not included) | GPL-3.0; plugins may also be MIT |
| [MySqlConnector](https://github.com/mysql-net/MySqlConnector) | Database library of the plugin (in the release) | MIT |
| [ChainSkins cs2-3d-viewer](https://github.com/ChainSkins/cs2-3d-viewer) | Our changed build in `UCOWebsite/site/public/assets/3d`, how: `UCOWebsite/tools/viewer/BUILD.md`. Models and textures are loaded from their server | MIT, (c) 2026 ChainSkins, `assets/3d/LICENSE.txt` |
| [CSGO-API by ByMykel](https://github.com/ByMykel/CSGO-API) | Picture links for Discord cards (`app/data/netpics.php`), knife and glove lists of new cases | MIT |
| [CSGO Trader price lists](https://prices.csgotrader.app) | Market prices, downloaded at install | their own |
| [Rajdhani](https://github.com/itfoundry/rajdhani) | Font of the website | SIL OFL 1.1, `assets/fonts/OFL.txt` |
| [Inter](https://github.com/rsms/inter) | Font of the 3D viewer | SIL OFL 1.1 |
| three.js, React and the other libraries inside the 3D viewer build | `assets/3d/assets` | MIT |
| [WeaponPaints](https://github.com/Nereziel/cs2-WeaponPaints), [InventorySimulator](https://github.com/ianlucas/cs2-css-inventory-simulator) | Read as a reference for how CS2 handles gloves and items | |

Counter-Strike 2, its item names, pictures, sounds and statistics belong to Valve Corporation. The item tables in
`UCOWebsite/site/app/data` and `UCOLoader/src/catalog` are made from the game's own files. The seven gun silhouettes in
`img/econ/case_pics` are drawn from the game's weapon icons. The sounds of the website are our own (`tools/make_sounds.py`).
