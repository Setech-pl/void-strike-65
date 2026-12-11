/* Included only in the private Atari800 build. All observation is read-only.
 * The CPU shim can set A at the first campaign_start call, just as the
 * campaign-start fixtures' immediate load does. The mounted ATR is retail. */
static struct {
    FILE *out;
    unsigned level, start, light, code, pairs, phase, y, slot;
    unsigned archetype, update, update_end, hit, breakup, damage, damage_end;
    unsigned bolt, bolt_end, dock, dock_end, dock_state, tip;
    unsigned shot_look[DFTRACE_INTERCEPTOR_SLOT_COUNT];
    unsigned damage_look, damage_is_contact, armed, seen_host;
    /* VS65-212: the region run window, and a shot the run's hit veneer just
     * absorbed (a shield phase: region-kit.s region_hit's spent shot). */
    unsigned run, run_end, blocked;
    const char *shots, *prefix;
} gauntlet;

static unsigned gauntlet_number(const char *name)
{
    const char *value = getenv(name);
    return value == NULL ? 0u : (unsigned)strtoul(value, NULL, 0);
}

static unsigned gauntlet_look(unsigned slot)
{
    if (slot >= 4u || MEMORY_mem[gauntlet.archetype + slot] != 0u)
        return 0u;
    return MEMORY_mem[gauntlet.pairs + ((MEMORY_mem[gauntlet.code + slot] & 7u) >> 1)];
}

static void gauntlet_event(const char *event, unsigned slot, unsigned look, unsigned value)
{
    fprintf(gauntlet.out, "%s,%u,%u,%u,%u\n", event, dftrace_count, slot, look, value);
}

static unsigned gauntlet_input(unsigned pc, unsigned a)
{
    if (gauntlet.level != 0u && pc == gauntlet.start) {
        a = gauntlet.level;
        gauntlet.level = 0u;
    }
    return a;
}

static void gauntlet_observe(unsigned pc, unsigned a, unsigned x, unsigned s)
{
    static int initialized;
    unsigned opcode, operand, kind, slot, look, caller, health, host;
    if (!initialized) {
        const char *output = getenv("VS65_G1_EVENTS");
        initialized = 1;
        if (output == NULL) return;
        gauntlet.out = fopen(output, "w");
        if (gauntlet.out == NULL) { perror(output); exit(2); }
        gauntlet.seen_host = ~0u;
#define G1(field, name) gauntlet.field = gauntlet_number("VS65_G1_" name)
        G1(level, "LEVEL"); G1(start, "START"); G1(light, "LIGHT");
        G1(archetype, "ARCHETYPE"); G1(code, "CODE"); G1(pairs, "PAIRS"); G1(phase, "PHASE"); G1(y, "Y");
        G1(slot, "SLOT"); G1(update, "UPDATE"); G1(update_end, "UPDATE_END");
        G1(hit, "HIT"); G1(breakup, "BREAKUP");
        G1(damage, "DAMAGE"); G1(damage_end, "DAMAGE_END");
        G1(bolt, "BOLT"); G1(bolt_end, "BOLT_END"); G1(dock, "DOCK");
        G1(dock_end, "DOCK_END"); G1(dock_state, "DOCK_STATE"); G1(tip, "TIP");
        G1(run, "RUN"); G1(run_end, "RUN_END");
#undef G1
        gauntlet.prefix = getenv("VS65_G1_SHOT_PREFIX");
        gauntlet.shots = getenv("VS65_G1_SHOT_HOSTS");
    }
    if (gauntlet.out == NULL) return;
    if (gauntlet.shots != NULL && ANTIC_ypos >= 248) {
        host = (unsigned)Atari800_nframes;
        if (host != gauntlet.seen_host) {
            gauntlet.seen_host = host;
            while (*gauntlet.shots) {
                char *end;
                char name[FILENAME_MAX];
                unsigned shot = (unsigned)strtoul(gauntlet.shots, &end, 10);
                if (shot > host) break;
                gauntlet.shots = *end == ',' ? end + 1 : end;
                if (shot != host) continue;
                snprintf(name, sizeof(name), "%s-host%u.png", gauntlet.prefix, host);
                if (!dftrace_save_screenshot(name, 0)) { perror(name); exit(2); }
            }
        }
    }
    if (!dftrace_active) return;
    slot = MEMORY_mem[gauntlet.slot];
    if (pc == gauntlet.hit || pc == gauntlet.breakup || pc == gauntlet.tip) {
        look = gauntlet_look(slot);
        if (look != 0u) {
            /* VS65-216: tip state 4, a blocked shot's frame, is the shut box.
             * VS65-251: tip state 7, the rest look's hit frame, is no warning. */
            if (pc == gauntlet.tip) {
                gauntlet.armed = a != 0u && a != 4u && a != 7u;
                /* VS65-239: a deflect frame's write (4 in transit, 5 the
                 * armed deflect); after a block, 4 is the shield's frame. */
                if (a == 4u || a == 5u) gauntlet_event("deflect", slot, look, a);
            }
            else if (pc == gauntlet.hit) {
                /* VS65-212: light_hit_landed after an absorbed shot (A = 0,
                 * the survived-hit flash) is a blocked shot, not a hit. */
                gauntlet_event(gauntlet.blocked ? "block" : a ? "kill" : "hit", slot, look, a);
                gauntlet.blocked = 0u;
            }
            else gauntlet_event("death", slot, look, 0u);
        }
    }
    if (pc == gauntlet.damage) {
        /* apply_light_contact_damage tail-jumps into the shared gate. Its JSR
         * return address is still on the stack, as is the projectile caller's. */
        caller = MEMORY_mem[0x100u + ((s + 1u) & 255u)] |
            (MEMORY_mem[0x100u + ((s + 2u) & 255u)] << 8);
        gauntlet.damage_is_contact = caller >= gauntlet.update && caller < gauntlet.update_end;
        gauntlet.damage_look = gauntlet.damage_is_contact ? gauntlet_look(slot) : 0u;
        if (caller >= gauntlet.bolt && caller < gauntlet.bolt_end &&
            x >= DFTRACE_INTERCEPTOR_SLOT_BASE &&
            x < DFTRACE_INTERCEPTOR_SLOT_BASE + DFTRACE_INTERCEPTOR_SLOT_COUNT)
            gauntlet.damage_look = gauntlet.shot_look[x - DFTRACE_INTERCEPTOR_SLOT_BASE];
    }

    opcode = MEMORY_mem[pc];
    if (opcode != 0x8du && opcode != 0x9du) return; /* STA abs and STA abs,X */
    operand = MEMORY_mem[(pc + 1u) & 65535u] | (MEMORY_mem[(pc + 2u) & 65535u] << 8);
    /* VS65-212: the only store of 0 to a PairShot's active byte from the region
     * run window is the hit veneer's absorb (region-kit.s region_hit). */
    if (opcode == 0x9du && operand == dftrace_projectile_active && a == 0u &&
        pc >= gauntlet.run && pc < gauntlet.run_end)
        gauntlet.blocked = 1u;
    if (opcode == 0x9du && operand == dftrace_projectile_active &&
        x >= DFTRACE_INTERCEPTOR_SLOT_BASE &&
        x < DFTRACE_INTERCEPTOR_SLOT_BASE + DFTRACE_INTERCEPTOR_SLOT_COUNT) {
        kind = x - DFTRACE_INTERCEPTOR_SLOT_BASE;
        look = a && pc >= gauntlet.update && pc < gauntlet.update_end ? gauntlet_look(slot) : 0u;
        gauntlet.shot_look[kind] = look;
        if (look != 0u) gauntlet_event("fire", slot, look, x);
    }
    health = dftrace_broad_state + 29u;
    if (opcode == 0x8du && operand == health && pc >= gauntlet.damage &&
        pc < gauntlet.damage_end && gauntlet.damage_look && a < MEMORY_mem[health])
        gauntlet_event(gauntlet.damage_is_contact ? "contact" : "bolt",
            slot, gauntlet.damage_look, (MEMORY_mem[health] - a) | (a == 0u ? 256u : 0u));
    if (pc >= gauntlet.dock && pc < gauntlet.dock_end && opcode == 0x8du) {
        if (operand == gauntlet.dock_state && a == 2u) gauntlet_event("dock", 0u, 0u, 0u);
        if (operand == health && a > MEMORY_mem[health])
            gauntlet_event("heal", 0u, 0u, a - MEMORY_mem[health]);
    }
}

static void gauntlet_frame(void)
{
    unsigned slot, look;
    if (gauntlet.out == NULL) return;
    for (slot = 0u; slot < 4u; ++slot) {
        look = gauntlet_look(slot);
        if (look != 0u && MEMORY_mem[gauntlet.light + slot] != 0u && MEMORY_mem[gauntlet.light + slot] < 3u)
            fprintf(gauntlet.out, "live,%u,%u,%u,%u,%u,%u\n", dftrace_count, slot, look,
                MEMORY_mem[gauntlet.phase + slot], MEMORY_mem[gauntlet.y + slot], gauntlet.armed);
    }
}
