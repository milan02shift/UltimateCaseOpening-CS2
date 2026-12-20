# UCOLoader

The CounterStrikeSharp plugin of Ultimate Case Opening for CS2. It puts the items from the website on the players, pays money for
kills, counts ranks and activity and makes the drops at the end of the match. It needs the [website](../UCOWebsite).

The ready plugin is on the Releases page. To build it yourself (.NET 10 SDK):

```bash
dotnet build UCOLoader/src -c Release     # result: UCOLoader/addons, copy it over game/csgo
```

`addons/counterstrikesharp/gamedata/ucoloader.json` has the signatures of the game functions, for Linux and Windows. A CS2 update can
break them. The Windows ones were tested less than the Linux ones.

Install: [docs/INSTALL.md](../docs/INSTALL.md). Settings: [docs/CONFIGURATION.md](../docs/CONFIGURATION.md). Commands:
[docs/COMMANDS.md](../docs/COMMANDS.md).
