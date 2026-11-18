/* Matchup policy for the checked fighter extension. ASM indexes these
 * tables after admission or a confirmed hit and owns HP and credit writes. */
#pragma rodata-name ("WEAPON_ROLES_DATA")
const unsigned char weapon_roles_shot_by_booster[] = {
    1, 1, 1, 0x81, 1, 1
};

/* Shape IDs: Raider, Talon, Bomber. Armoured Raider uses the armour entry
 * shared with Bomber, including when only one HP remains. */
const unsigned char weapon_roles_rapid_damage[] = {1, 1, 2};
const unsigned char weapon_roles_spread_light_bonus = 1;
