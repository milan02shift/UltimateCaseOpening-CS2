// The gun's own charm spot.
// CS2's "keychain slot 0 offset x / y / z" = WHERE on the model the charm hangs (model space, inches; the game snaps it
// to the model's nearest keychain point). No offsets = 0,0,0 = the model's origin at the grip: the charm hangs at the
// hand (USP-S) or inside the gun (M4A4). So a charm that was never moved gets the model's DEFAULT keychain point: the
// centre of the keychain anchor marked default in the model's markup, for the old (legacy) and the new (hd) body - the
// same point the website's 3D viewer uses. Data for the 36 guns that take a charm: the ChainSkins cs2-3d-viewer item
// files (extracted/viewer/items/<class>.json, keychainAnchors default, MIT, extracted from the game's models).
using System.Collections.Generic;
using System.Numerics;

namespace UCOLoader;

internal static class CharmHome
{
    /// <summary>def -> (old body, new body) default charm point; Zeus and C4 have one body (both the same)</summary>
    private static readonly Dictionary<int, (Vector3 Legacy, Vector3 Hd)> Points = new()
    {
        [1] = (new(5.2729f, 0.5365f, 3.0017f), new(5.482f, 0.5882f, 3.1367f)),   // weapon_deagle
        [2] = (new(5.863f, 0.5338f, 3.6296f), new(5.799f, 0.6118f, 3.6016f)),   // weapon_elite
        [3] = (new(3.5637f, 0.5482f, 6.6061f), new(3.6668f, 0.5289f, 6.5851f)),   // weapon_fiveseven
        [4] = (new(2.998f, 0.4667f, 2.3389f), new(3.7089f, 0.4921f, 2.4352f)),   // weapon_glock
        [7] = (new(6.5991f, 0.7658f, 2.5449f), new(6.6343f, 0.7049f, 2.475f)),   // weapon_ak47
        [8] = (new(-0.0868f, 0.8253f, 6.3491f), new(0.4263f, 0.9224f, 6.3581f)),   // weapon_aug
        [9] = (new(3.3771f, 0.7584f, 11.329f), new(2.7104f, 0.8003f, 11.6167f)),   // weapon_awp
        [10] = (new(5.4229f, 0.5844f, 6.4468f), new(5.1878f, 0.6577f, 6.8169f)),   // weapon_famas
        [11] = (new(18.0165f, 0.9763f, 6.3312f), new(17.6159f, 0.9262f, 6.5731f)),   // weapon_g3sg1
        [13] = (new(2.7981f, 0.7344f, 3.4297f), new(2.8235f, 0.6931f, 3.3294f)),   // weapon_galilar
        [14] = (new(0.3495f, 0.6248f, 5.3191f), new(0.2866f, 0.8454f, 5.0505f)),   // weapon_m249
        [16] = (new(20.6167f, 0.6351f, 13.0674f), new(20.7006f, 0.6901f, 12.8775f)),   // weapon_m4a1
        [17] = (new(3.9647f, 0.7639f, 4.1575f), new(4.4076f, 0.975f, 4.0927f)),   // weapon_mac10
        [19] = (new(8.4419f, 1.0075f, 5.9142f), new(8.6571f, 1.0482f, 6.2327f)),   // weapon_p90
        [23] = (new(5.6837f, 0.6166f, 1.8859f), new(5.8103f, 0.6069f, 1.9595f)),   // weapon_mp5sd
        [24] = (new(8.9223f, 0.7614f, 4.9059f), new(12.0441f, 0.8159f, 4.2088f)),   // weapon_ump45
        [25] = (new(0.0399f, 0.4619f, 4.8174f), new(0.0671f, 0.41f, 4.5775f)),   // weapon_xm1014
        [26] = (new(8.2239f, 1.1723f, 2.7874f), new(8.305f, 1.3947f, 2.8899f)),   // weapon_bizon
        [27] = (new(-4.4856f, 0.9935f, 9.0876f), new(-4.6245f, 0.9687f, 9.1639f)),   // weapon_mag7
        [28] = (new(-0.0666f, 1.0462f, 4.5419f), new(0.235f, 1.3125f, 4.6454f)),   // weapon_negev
        [29] = (new(1.0296f, 0.5414f, 1.0263f), new(1.4481f, 0.631f, 1.435f)),   // weapon_sawedoff
        [30] = (new(12.816f, 0.8035f, 5.7183f), new(12.7286f, 0.7728f, 5.6905f)),   // weapon_tec9
        [31] = (new(3.3792f, 0.6392f, 6.0156f), new(3.3792f, 0.6392f, 6.0156f)),   // weapon_taser (one body only)
        [32] = (new(6.7533f, 0.5369f, 3.63f), new(6.9833f, 0.4828f, 3.6713f)),   // weapon_hkp2000
        [33] = (new(2.6364f, 0.3768f, 2.2374f), new(3.1524f, 0.3713f, 2.2358f)),   // weapon_mp7
        [34] = (new(7.1295f, 0.7038f, 5.504f), new(7.2566f, 0.8128f, 5.3527f)),   // weapon_mp9
        [35] = (new(2.9216f, 0.5918f, 4.2418f), new(3.6194f, 0.7241f, 4.3637f)),   // weapon_nova
        [36] = (new(5.5737f, 0.4229f, 5.2971f), new(5.7344f, 0.4554f, 5.3051f)),   // weapon_p250
        [38] = (new(19.882f, 1.3275f, 15.6389f), new(19.9308f, 1.4301f, 15.3698f)),   // weapon_scar20
        [39] = (new(6.1618f, 0.7126f, 6.0865f), new(6.8615f, 0.8734f, 6.0693f)),   // weapon_sg556
        [40] = (new(6.2396f, 1.4786f, 7.0418f), new(6.0065f, 1.714f, 6.9919f)),   // weapon_ssg08
        [49] = (new(2.8116f, -1.8292f, 1.0877f), new(2.8116f, -1.8292f, 1.0877f)),   // weapon_c4 (one body only)
        [60] = (new(2.4256f, 0.392f, 7.4894f), new(2.4403f, 0.3318f, 7.6382f)),   // weapon_m4a1_silencer
        [61] = (new(7.4149f, 0.4843f, 3.9897f), new(7.2972f, 0.55f, 4.0426f)),   // weapon_usp_silencer
        [63] = (new(7.7059f, 0.403f, 5.2412f), new(7.5795f, 0.3702f, 5.1261f)),   // weapon_cz75a
        [64] = (new(8.1049f, 0.4503f, 4.1304f), new(7.9499f, 0.4783f, 4.2389f)),   // weapon_revolver
    };

    /// <summary>the default charm point of this gun on the body its finish uses (false = gun not known)</summary>
    public static bool TryGet(int def, bool legacy, out Vector3 at)
    {
        if (!Points.TryGetValue(def, out var p))
        {
            at = default;
            return false;
        }
        at = legacy ? p.Legacy : p.Hd;
        return true;
    }
}
