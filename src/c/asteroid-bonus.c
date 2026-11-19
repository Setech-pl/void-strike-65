/* Checked asteroid data. A byte cursor is the offset of the next record.
 * Zero thresholds are padding, reached only after a positive threshold. */
#pragma code-name ("ASTEROID_BONUS")

extern unsigned char bonus_cursor;
extern unsigned char bonus_world_module;
extern const unsigned char bonus_records[];

unsigned char bonus_c_due(void)
{
    if (bonus_cursor >= 12u || bonus_records[bonus_cursor] != bonus_world_module) {
        return 0;
    }
    bonus_cursor += 3u;
    return 1;
}
