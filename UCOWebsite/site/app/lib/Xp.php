<?php
declare(strict_types=1);

/**
 * Server rank of a player, the same math as the game loader: uc_xp = points of THIS year, ranks 1-40 (rank 40 -> this
 * year's Service Medal, then rank 1 again). Shown like CS2's own player card: emblem icons/xp/level<N>, "<name> Rank
 * <N>", the bar.
 * rank_by_wins: a won match = rank up, 3 lost = rank up, a win after the player's own team change = half a rank. Points
 * per rank = a number both counts divide (3 and 2 -> 6) - must be the loader's LossesPerRank /
 * WinsPerRankAfterTeamChange. rank_by_wins false = XP points (xp_per_rank = the loader's XpPerRank).
 */
final class Xp
{
    public const RANKS = 40;

    /** CS2's own rank names (resource/csgo_english.txt, SFUI_XP_RankName_1..40) */
    private const NAMES = [
        // i18n-keys-begin (shown translated, the website language)
        1 => 'Recruit', 2 => 'Private', 3 => 'Private', 4 => 'Private',
        5 => 'Corporal', 6 => 'Corporal', 7 => 'Corporal', 8 => 'Corporal',
        9 => 'Sergeant', 10 => 'Sergeant', 11 => 'Sergeant', 12 => 'Sergeant',
        13 => 'Master Sergeant', 14 => 'Master Sergeant', 15 => 'Master Sergeant', 16 => 'Master Sergeant',
        17 => 'Sergeant Major', 18 => 'Sergeant Major', 19 => 'Sergeant Major', 20 => 'Sergeant Major',
        21 => 'Lieutenant', 22 => 'Lieutenant', 23 => 'Lieutenant', 24 => 'Lieutenant',
        25 => 'Captain', 26 => 'Captain', 27 => 'Captain', 28 => 'Captain',
        29 => 'Major', 30 => 'Major', 31 => 'Major', 32 => 'Major',
        33 => 'Colonel', 34 => 'Colonel', 35 => 'Colonel',
        36 => 'Brigadier General', 37 => 'Major General', 38 => 'Lieutenant General', 39 => 'General', 40 => 'Global General',
        // i18n-keys-end
    ];

    /** "Lieutenant" (CS2 rank name of 1-40, in the website language) */
    public static function name(int $rank): string
    {
        return t(self::NAMES[max(1, min(self::RANKS, $rank))]);   // i18n-var
    }

    /** "Lieutenant Rank 21" in the website language */
    public static function title(int $rank): string
    {
        return t('{name} Rank {n}', ['name' => self::name($rank), 'n' => $rank]);
    }

    public static function byWins(): bool
    {
        return (bool)Cfg::get('rank_by_wins', true);
    }

    public static function losses(): int
    {
        return max(1, min(12, (int)Cfg::get('rank_losses', 3)));
    }

    /** points of one rank (loader: by wins = lcm(LossesPerRank, WinsPerRankAfterTeamChange), else XpPerRank) */
    public static function perRank(): int
    {
        if (!self::byWins()) {
            return max(100, (int)Cfg::get('xp_per_rank', 5000));
        }
        $a = self::losses();
        $b = max(1, min(12, (int)Cfg::get('rank_switch_wins', 2)));
        for ($x = $a, $y = $b; $y !== 0;) {
            [$x, $y] = [$y, $x % $y];
        }
        return intdiv($a, $x) * $b;
    }

    /** names of ranks 1-40 in order (site.js Xpb draws a rank it plays through) */
    public static function names(): array
    {
        return array_map('t', array_values(self::NAMES));
    }

    /** the year of the medal rank 40 gives = the newest Service Medal CS2 has (loader Pools.RankMedal), 0 = none */
    private static function medalYear(): int
    {
        $year = 0;
        foreach (Items::data('items') as $it) {
            $year = max($year, (int)($it['medal_year'] ?? 0));
        }
        return $year;
    }

    /** the bar's tooltip (profile menu; also sent with the live update, site.js Xpb) */
    public static function tip(array $x): string
    {
        $next = t('Rank {n}', ['n' => $x['rank'] >= self::RANKS ? 1 : $x['rank'] + 1]);
        if ($x['rank'] === self::RANKS - 1 && ($year = self::medalYear()) > 0) {
            $next .= ' + ' . t('Service Medal {year}', ['year' => $year]);   // given when rank 40 is REACHED
        }
        return self::byWins()
            ? t('Win a match = {next} - {n} lost in a row = {next} ({pct}%)', ['next' => $next, 'n' => self::losses(), 'pct' => round($x['pct'])])
            : t('{xp} / {per} XP - {need} XP needed for {next}', ['xp' => number_format($x['xp']), 'per' => number_format($x['per']),
                'need' => number_format($x['next']), 'next' => $next]);
    }

    /**
     * Rank of one player, null when there is no XP table (game loader not installed yet).
     * @return array{rank:int, name:string, xp:int, per:int, next:int, pct:float, total:int}|null
     */
    public static function of(int $acc): ?array
    {
        try {
            $r = Db::one('SELECT xp, year FROM uc_xp WHERE account_id = ?', [$acc]);
        } catch (Throwable) {
            return null;
        }
        $total = ($r !== null && (int)$r['year'] === (int)date('Y')) ? max(0, (int)$r['xp']) : 0;
        $per = self::perRank();
        $rank = intdiv($total, $per) % self::RANKS + 1;
        $in = $total % $per;
        return [
            'rank' => $rank,
            'name' => self::name($rank),
            'xp' => $in,
            'per' => $per,
            'next' => $per - $in,
            'pct' => round($in * 100 / $per, 2),
            'total' => $total,
        ];
    }
}
