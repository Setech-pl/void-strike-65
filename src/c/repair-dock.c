/* Decisions over the ASM hull sample. No hardware or backing writes here. */
#include "repair-dock.h"

#define BYTE(address) (*(volatile unsigned char *)(address))
#define FLAGS BYTE(DOCK_DATA)
#define HEALTH BYTE(BROAD_PLAYER_HEALTH)
#define EXIT_X BYTE(DOCK_DATA + 4u)
#define ENTRY_X BYTE(DOCK_DATA + 5u)
#define READY 0u
#define INSIDE 1u
#define SPENT 2u

#pragma bss-name ("REPAIR_DOCK")
unsigned char dock_state;
unsigned char dock_aligned;
static unsigned char dock_sector;

#pragma code-name ("REPAIR_DOCK")
unsigned char dock_recipe(void)
{
    return FLAGS >> 4;
}

unsigned char dock_matches_sector(void)
{
    dock_sector = FLAGS & 15u;
    --dock_sector;
    if (dock_sector == BYTE(DIRECTOR_SECTOR)) return 1;
    return 0;
}

unsigned char dock_repair(void)
{
    if (dock_state == SPENT) return 0;
    if (BYTE(PLAYER_LIFECYCLE) != 0u || !dock_aligned) {
        dock_state = READY;
        return 0;
    }
    if (BYTE(player_x) <= ENTRY_X) {
        dock_state = INSIDE;
        return 0;
    }
    if (dock_state != INSIDE || BYTE(player_x) < EXIT_X) return 0;

    dock_state = SPENT;
    if (HEALTH >= PLAYER_HEALTH_UNITS) return 0;
    if (HEALTH >= PLAYER_HEALTH_UNITS - 2u) HEALTH = PLAYER_HEALTH_UNITS;
    else HEALTH += 2u;
    return 1;
}
