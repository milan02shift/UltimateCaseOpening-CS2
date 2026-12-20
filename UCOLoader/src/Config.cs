// Plugin config: addons/counterstrikesharp/configs/plugins/UCOLoader/UCOLoader.json (CounterStrikeSharp writes it with
// these defaults on the first start; an existing file is never overwritten, missing keys take the defaults).
// Nothing is set in the game: this file is for the server owner only.
using System.Text.Json.Serialization;
using CounterStrikeSharp.API.Core;

namespace UCOLoader;

public sealed class UcoConfig : BasePluginConfig
{
    [JsonPropertyName("ConfigVersion")]
    public override int Version { get; set; } = 1;

    /// <summary>this game server's name in the website tables (ucw_online.server, ucw_server.server; max 32)</summary>
    [JsonPropertyName("ServerId")]
    public string ServerId { get; set; } = "cs2-1";

    /// <summary>the website address players are sent to (shown in the centre picture and in chat)</summary>
    [JsonPropertyName("WebsiteUrl")]
    public string WebsiteUrl { get; set; } = "https://uco.example.com";

    /// <summary>picture of the "open the website" box, a file of the website</summary>
    [JsonPropertyName("WebsitePicture")]
    public string WebsitePicture { get; set; } = "/img/game/overlay_browser.png";

    /// <summary>how long the website picture stays in the centre of the screen (s)</summary>
    [JsonPropertyName("WebsitePictureSeconds")]
    public int WebsitePictureSeconds { get; set; } = 5;

    [JsonPropertyName("ChatPrefix")]
    public string ChatPrefix { get; set; } = " {green}[UCO]{default}";

    /// <summary>how often (s) the loader asks the database whether the website changed somebody's items</summary>
    [JsonPropertyName("SyncSeconds")]
    public float SyncSeconds { get; set; } = 2f;

    /// <summary>"on the server" heartbeat (s); the website counts a player as online for 45 s after the last
    /// one</summary>
    [JsonPropertyName("HeartbeatSeconds")]
    public float HeartbeatSeconds { get; set; } = 15f;

    /// <summary>role letters the website knows -> CounterStrikeSharp permission that gives it. Entries r / s are ignored:
    /// those two letters come only from the player's name / clan tag (Name tag VIP)</summary>
    [JsonPropertyName("Flags")]
    public Dictionary<string, string> Flags { get; set; } = new()
    {
        ["z"] = "@css/root",
        ["h"] = "@uco/h",
        ["b"] = "@css/generic",
        ["o"] = "@uco/mod",
        ["a"] = "@css/reservation",
        ["t"] = "@uco/vip_t",
    };

    // ---------------- money

    /// <summary>money of a new player (the website's start_balance is the same)</summary>
    [JsonPropertyName("StartBalance")]
    public double StartBalance { get; set; } = 500000;

    /// <summary>the most money a player can have, the rest is gone (the website's balance_max is the same)</summary>
    [JsonPropertyName("MaxBalance")]
    public double MaxBalance { get; set; } = 16000000;

    /// <summary>money per kill while fewer than KillRewardThreshold players play (uc_cases_kill_reward)</summary>
    [JsonPropertyName("KillReward")]
    public double KillReward { get; set; } = 1.0;

    /// <summary>from this many players (T + CT, no bots) a kill pays the victim's kills / deaths
    /// (uc_cases_kill_reward_threshold)</summary>
    [JsonPropertyName("KillRewardThreshold")]
    public int KillRewardThreshold { get; set; } = 10;

    /// <summary>most money one kill pays before the bonuses (0 = no limit) (uc_cases_kill_reward_max)</summary>
    [JsonPropertyName("KillRewardMax")]
    public double KillRewardMax { get; set; }

    /// <summary>night hours, server clock: from NightStart to NightEnd (uc_cases_night_start / _end)</summary>
    [JsonPropertyName("NightStart")]
    public int NightStart { get; set; }

    [JsonPropertyName("NightEnd")]
    public int NightEnd { get; set; } = 8;

    /// <summary>kill money x this at night, one of the bonuses BonusStack adds up (role x2 + night x2 = x4)
    /// (uc_cases_night_multiplier)</summary>
    [JsonPropertyName("NightMultiplier")]
    public double NightMultiplier { get; set; } = 2.0;

    /// <summary>at night everybody on T / CT gets one free random weapon case at the match end
    /// (uc_cases_night_case)</summary>
    [JsonPropertyName("NightCase")]
    public bool NightCase { get; set; } = true;

    /// <summary>daily activity: time on T / CT today + the goals of the website's Activity page, paid the moment he
    /// reaches one (uc_activity_enable)</summary>
    [JsonPropertyName("ActivityEnabled")]
    public bool ActivityEnabled { get; set; } = true;

    /// <summary>activity time stops after this many seconds without a key or mouse input; 0 = AFK time counts too
    /// (uc_activity_afk)</summary>
    [JsonPropertyName("ActivityAfkSeconds")]
    public int ActivityAfkSeconds { get; set; } = 180;

    /// <summary>kill money bonus by rank, first match wins (uc_activity_flag_bonus): letters, or an admin #group /
    /// @permission without spaces. Used ONLY until the website's Admin panel tab "Rank bonuses" is saved once.
    /// s / r / sr = promo bonus by the name / the clan tag / both (Name tag VIP): keys inside the loader, NOT admin
    /// flags, never shown as letters</summary>
    [JsonPropertyName("FlagBonus")]
    public string FlagBonus { get; set; } = "z:2.0 h:1.8 b:1.6 o:1.4 t:1.7 sr:1.7 s:1.2 r:1.2 a:1.3";

    /// <summary>how the bonuses add up: 2 = sum of the bonuses, 1 = 1 + their extras, 0 = multiplied
    /// (uc_activity_stack)</summary>
    [JsonPropertyName("BonusStack")]
    public int BonusStack { get; set; } = 2;

    /// <summary>every money change into uc_log (uc_log_transactions)</summary>
    [JsonPropertyName("LogTransactions")]
    public bool LogTransactions { get; set; } = true;

    // ---------------- end-of-match drops

    [JsonPropertyName("DropsEnabled")]
    public bool DropsEnabled { get; set; } = true;

    /// <summary>players on T / CT (no bots) at the match end for the full drops (rank up Care Package, Match Drop case or
    /// skin, map souvenir). Fewer = every player only 1 random weapon case in his drop window; the rank still counts
    /// as always. 0 = full drops always (uc_cases_drops_min_players)</summary>
    [JsonPropertyName("FullDropsMinPlayers")]
    public int FullDropsMinPlayers { get; set; } = 10;

    /// <summary>invite codes: the player who invited somebody gets this every match they both play here (on T / CT at the
    /// same time), once per match (re-joining pays nothing more). 0 = off. The code itself and the first bonuses are made
    /// by the website.</summary>
    [JsonPropertyName("ReferralMatchBonus")]
    public double ReferralMatchBonus { get; set; } = 3.0;

    /// <summary>Discord link: + this on top of the kill money multiplier while the player's Discord is linked AND he is
    /// on the server's Discord: x2 of a rank + 0.5 = x2.5, no other bonus = x1.5. 0 = off. The website shows the same
    /// number.</summary>
    [JsonPropertyName("DiscordKillBonus")]
    public double DiscordKillBonus { get; set; } = 0.5;

    /// <summary>the Discord invite link, shown in chat with !dcverify ("" = not shown)</summary>
    [JsonPropertyName("DiscordUrl")]
    public string DiscordUrl { get; set; } = "";

    /// <summary>"players:how many" - with that many players on T / CT (no bots) that many RANDOM players get this map's
    /// souvenir package or collection box instead of their case (Care Package) / their Match Drop item. Both kinds =
    /// 50/50, one kind = that one; a map with neither = nobody, drops as always.</summary>
    [JsonPropertyName("MapBoxSteps")]
    public string MapBoxSteps { get; set; } = "10:1 20:2 30:3";

    /// <summary>unique map drops at a match end, "players:how many": with that many players on T / CT (no bots) that many
    /// RANDOM players get a unique map drop; the highest step reached counts (never on the premier maps).
    /// Empty = the website's list (catalog/uco_rules.tsv unique_drops).</summary>
    [JsonPropertyName("UniqueDropSteps")]
    public string UniqueDropSteps { get; set; } = "10:2 20:3 30:5";

    /// <summary>% chance that a player without a rank up gets his 1-item drop (uc_cases_drops_chance)</summary>
    [JsonPropertyName("DropChance")]
    public int DropChance { get; set; } = 100;

    /// <summary>% that the 1-item drop (no rank up: lost, draw ...) is a weapon case, else a gun skin below Covert
    /// (uc_cases_drops_case_chance)</summary>
    [JsonPropertyName("DropCaseChance")]
    public int DropCaseChance { get; set; } = 25;

    /// <summary>seconds after the match end when the drop lines start (chat + sound, after CS2's own win panel)</summary>
    [JsonPropertyName("ShowStartSeconds")]
    public float ShowStartSeconds { get; set; } = 8;

    /// <summary>seconds between two drop lines, chat + sound</summary>
    [JsonPropertyName("ShowSeconds")]
    public float ShowSeconds { get; set; } = 2;

    /// <summary>end-of-match time (mp_match_restart_delay, whole seconds; 0 = the server's own value); it grows with the
    /// drops so every drop gets shown</summary>
    [JsonPropertyName("EndMatchSeconds")]
    public int EndMatchSeconds { get; set; }

    /// <summary>grade from which a website case opening is shown to everybody (0 = all)
    /// (uc_cases_announce_rarity)</summary>
    [JsonPropertyName("AnnounceRarity")]
    public int AnnounceRarity { get; set; }

    // ---------------- server XP

    [JsonPropertyName("XpEnabled")]
    public bool XpEnabled { get; set; } = true;

    /// <summary>true = a won match (any mode) = 1 rank up, LossesPerRank lost matches in a row = 1 rank up, a draw
    /// changes nothing. false = the XP points below (kill, assist, MVP, round, match; XpPerRank per rank).</summary>
    [JsonPropertyName("RankByWins")]
    public bool RankByWins { get; set; } = true;

    [JsonPropertyName("LossesPerRank")]
    public int LossesPerRank { get; set; } = 3;

    /// <summary>a player who changed T <-> CT himself during the match needs this many such wins for one rank up (losses
    /// stay LossesPerRank)</summary>
    [JsonPropertyName("WinsPerRankAfterTeamChange")]
    public int WinsPerRankAfterTeamChange { get; set; } = 2;

    [JsonPropertyName("XpPerRank")]
    public int XpPerRank { get; set; } = 5000;

    [JsonPropertyName("XpKill")]
    public int XpKill { get; set; } = 10;

    [JsonPropertyName("XpAssist")]
    public int XpAssist { get; set; } = 5;

    [JsonPropertyName("XpMvp")]
    public int XpMvp { get; set; } = 25;

    [JsonPropertyName("XpRoundWin")]
    public int XpRoundWin { get; set; } = 15;

    [JsonPropertyName("XpMatchWin")]
    public int XpMatchWin { get; set; } = 100;

    /// <summary>every rank up = a Care Package; the player picks CarePackagePicks of the 4 on the website. Inside: 1
    /// random weapon case (MapBoxSteps: for some players this map's collection / souvenir), 1 random gun skin (only
    /// Covert for the player with the most MVPs, never Covert for the others), 2 random stickers / graffiti. Without
    /// the website's uc_care table: all 4 at once.</summary>
    [JsonPropertyName("RankUpDrop")]
    public bool RankUpDrop { get; set; } = true;

    [JsonPropertyName("CarePackagePicks")]
    public int CarePackagePicks { get; set; } = 2;

    // ---------------- graffiti

    /// <summary>the graffiti equipped on the website is drawn on the wall: double tap F (inspect) or !spray</summary>
    [JsonPropertyName("SprayEnabled")]
    public bool SprayEnabled { get; set; } = true;

    /// <summary>seconds between two sprays of one player (this map); role z has no cooldown</summary>
    [JsonPropertyName("SprayCooldown")]
    public int SprayCooldown { get; set; } = 30;

    /// <summary>graffiti kept on the map; one more = the oldest is taken away</summary>
    [JsonPropertyName("SprayKeep")]
    public int SprayKeep { get; set; } = 128;

    /// <summary>Name tag VIP module (NameTagVip.cs): role letters r / s from the player's name and clan tag, never from
    /// admin flags; its texts and the Steam group are set in the website's Admin panel</summary>
    [JsonPropertyName("NameTagVip")]
    public NameTagVipConfig NameTagVip { get; set; } = new();

    [JsonPropertyName("Database")]
    public DbConfig Database { get; set; } = new();
}

/// <summary>promo bonus for players who carry the server's name tag / clan tag. Its kill money (r / s / sr) is in
/// FlagBonus.</summary>
public sealed class NameTagVipConfig
{
    // The name text (s) and the clan tag (r) are NOT here: the website's Admin panel sets them - ucw_meta 'ntv_name' /
    // 'ntv_tag', the group = the Admin panel's Steam group (its 32-bit id 'group_id32', its member list ucw_group).
    // No on / off switch: r / s never come from admin flags.

    /// <summary>the website's settings are read again every this many seconds</summary>
    [JsonPropertyName("SiteRecheckSeconds")]
    public int SiteRecheckSeconds { get; set; } = 30;

    /// <summary>letter r also needs him in the group: the website's member list (ucw_group, its group worker), asked
    /// again every GroupRecheckSeconds - a group leaver loses it</summary>
    [JsonPropertyName("ClanNeedsMember")]
    public bool ClanNeedsMember { get; set; } = true;

    [JsonPropertyName("GroupRecheckSeconds")]
    public int GroupRecheckSeconds { get; set; } = 60;

    /// <summary>chat line when he gets it / loses the last one</summary>
    [JsonPropertyName("Notify")]
    public bool Notify { get; set; } = true;

    /// <summary>promo chat line to players without it every this many seconds; 0 = off</summary>
    [JsonPropertyName("PromoSeconds")]
    public int PromoSeconds { get; set; } = 300;

    /// <summary>chat commands that show the two options and the player's status (chat lines)</summary>
    [JsonPropertyName("InfoCommands")]
    public string InfoCommands { get; set; } = "promo freevip tagvip freeviptag nametagvip";

    /// <summary>!ip - these lines in chat and in his console; empty = no !ip</summary>
    [JsonPropertyName("IpLines")]
    public List<string> IpLines { get; set; } = new();

    /// <summary>!steam - these lines in chat and in his console; empty = no !steam</summary>
    [JsonPropertyName("SteamLines")]
    public List<string> SteamLines { get; set; } = new();
}

/// <summary>the UCO database the website uses (MySQL / MariaDB). The server owner fills it in.</summary>
public sealed class DbConfig
{
    [JsonPropertyName("Host")]
    public string Host { get; set; } = "127.0.0.1";

    [JsonPropertyName("Port")]
    public int Port { get; set; } = 3306;

    [JsonPropertyName("Database")]
    public string Database { get; set; } = "uco";

    [JsonPropertyName("User")]
    public string User { get; set; } = "";

    [JsonPropertyName("Password")]
    public string Password { get; set; } = "";

    /// <summary>None / Preferred / Required / VerifyCA / VerifyFull. Only a database on ANOTHER machine needs more than
    /// Preferred: VerifyCA or VerifyFull + SslCa (or a VPN / tunnel)</summary>
    [JsonPropertyName("SslMode")]
    public string SslMode { get; set; } = "Preferred";

    /// <summary>full path of the CA certificate file for VerifyCA / VerifyFull ("" = the machine's own list)</summary>
    [JsonPropertyName("SslCa")]
    public string SslCa { get; set; } = "";
}
