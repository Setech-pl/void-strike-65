; Frozen LIFE entries, shared by the Director, main, the reader, the asteroid
; bonus and the Light kernel link that assembles them (src/hybrid/life-capsule.s).
; VS65-33: in every level image's two holes - A behind the boss theme's copy
; over the music data, B behind the hull block (fighter play only: every boss's
; band A lands there) - no longer in the boot record.
LIFE_LEVEL_A_END = $A880               ; the hull block
LIFE_LEVEL_B_END = $AA00               ; LevelDef's core page
LIFE_CAPSULE_BASE = $A817
LIFE_CAPSULE_SPAWNED = LIFE_CAPSULE_BASE
LIFE_CAPSULE_FORCED = LIFE_CAPSULE_BASE+1
LIFE_CAPSULE_COLOUR = LIFE_CAPSULE_BASE+2
LIFE_CAPSULE_COLOUR_OPERAND = LIFE_CAPSULE_COLOUR+1
LIFE_CAPSULE_COLLECT = $A82A
; Checked at both independently linked ends of the boss-only spawn shortcut.
LIFE_CAPSULE_ORDINARY = $A859
LIFE_CAPSULE_PICK = $A998
LIFE_CAPSULE_ENTER = $A9A7
; Existing PICKUP_CODE tail, a byte-neutral sector-entry call replacement.
; H14 spends six pickup-tail bytes; this cold continuation follows them.
LIFE_CAPSULE_STAR_CONTINUATION = $8B60
; L1-02 restores the original ENTITY_CODE address profile, including this JMP.
LIFE_CAPSULE_SELECT_OPERAND = $984F
