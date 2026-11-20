; Checked fighter extension at disk sectors 224–226. The roles share ends
; before the bonus entry at $5B50. Keep the dispatch entries pinned.
WEAPON_ROLES_FIRE      = $5A78
WEAPON_ROLES_HEAVY_HIT = $5A80
WEAPON_ROLES_LIGHT_HIT = $5AA0
WEAPON_ROLES_HUD_HIGH  = $5AC0
WEAPON_ROLES_SHIELD_HUD = $5AD6
; Light smoothing R1: the quad shifter light_update calls once a frame, and
; the quad state the Light kernel reads (src/hybrid/weapon-roles.s).
WEAPON_ROLES_LIGHT_QUAD = $5ADF
LIGHT_QUAD             = $5B3A
LIGHT_STRADDLE_LEFT    = LIGHT_QUAD+1
LIGHT_QUAD_IDLE        = LIGHT_QUAD+3
LIGHT_QUAD_PAIRS       = 3
; The pairs' quads (owner D3: codes no screen showed): pair 0 (120/121) the
; most used, at 96-99, clear of the boss's first-line guard over codes 0-63.
LIGHT_QUAD_CODE_PAIR0  = 96
LIGHT_QUAD_CODE_PAIR1  = 104
LIGHT_QUAD_CODE_PAIR2  = 52
LIGHT_QUAD_CODE_LOWEST = LIGHT_QUAD_CODE_PAIR2
LIGHT_GLYPH_FIRST      = 120
LIGHT_QUAD_PAIR_EMPTY  = $FF            ; LIGHT_APPEARANCE_NONE, src/c/lifecycle.c
WEAPON_ROLES_CAPACITY  = 216
WEAPON_ROLES_SECTOR    = 224
WEAPON_ROLES_SECTORS   = 3
WEAPON_ROLES_RAPID_TAG = $80
