/* Diagnostic wrapper around the standard PAL observer. Guest writes are
 * restricted to the named Spread, occupancy, exit, colour and F1 fixtures. */
static unsigned vs78_byte(unsigned address) { return MEMORY_mem[address]; }

static unsigned vs78_cell(unsigned row)
{
    return vs78_byte(dftrace_env_u("VS78_ROW_LO") + row)
        + 256u * vs78_byte(dftrace_env_u("VS78_ROW_HI") + row) + 19u;
}

static void vs78_picture(FILE *out, const char *name)
{
    char file[1024];
    unsigned row;
    snprintf(file, sizeof(file), "%s/%s.png", getenv("VS78_OUTPUT"), name);
    if (!dftrace_save_screenshot(file, 0)) exit(2);
    fprintf(out, "{\"event\":\"%s\",\"host\":%u,\"prior\":%u,\"dma\":%u,"
        "\"gractl\":%u,\"nmien\":%u,\"colpm0\":%u,\"colpf0\":%u,\"colpf3\":%u,\"colbk\":%u,\"glyph\":[",
        name, (unsigned)Atari800_nframes, GTIA_PRIOR, ANTIC_DMACTL,
        GTIA_GRACTL, ANTIC_NMIEN, GTIA_COLPM0, GTIA_COLPF0, GTIA_COLPF3, GTIA_COLBK);
    for (row = 0; row < 8; ++row) fprintf(out, "%s%u", row ? "," : "", vs78_byte(0x4448u + row));
    fprintf(out, "]}\n");
}

static void vs78_ring(FILE *out, const char *event)
{
    unsigned row;
    fprintf(out, "{\"event\":\"%s\",\"host\":%u,\"frame\":%u,\"glyph\":%u,\"column\":[",
        event, (unsigned)Atari800_nframes, dftrace_count, vs78_byte(0x4448u));
    for (row = 5; row < 27; ++row)
        fprintf(out, "%s%u", row == 5 ? "" : ",", vs78_byte(vs78_cell(row)));
    fprintf(out, "]}\n");
}

#undef DFTrace_Observe
static void DFTrace_Observe(unsigned pc, unsigned a, unsigned x, unsigned y, unsigned s)
{
    static int initialized, mode, installed, first_tick, first_lit, stage, snap;
    static unsigned prep, compose, compose_end, backup, fail, wait, operand, arm, reason;
    static unsigned read_run, runs, wrong, death_timer, pause_loop, hit, hit_module, option_poll, blank_done;
    static unsigned fail_host, failure_status, failures, source_pc, previous_pc, install_host, last_raster = ~0u;
    static unsigned colour_stage, fixture_host, colour_mark, blink;
    static uint64_t compose_clock;
    static FILE *out;
    unsigned host = (unsigned)Atari800_nframes;
    if (!initialized) {
        const char *name = getenv("VS78_MODE");
        char file[1024];
        initialized = 1;
        if (name == NULL) { mode = -1; }
        else {
            const char *cases[] = {"natural","seeded","spread","pause","over","start-no-device",
                "frontend-no-device","boss-wrong-image","boss-no-device","colours","banner-wrong-image","banner-no-device"};
            for (mode = 0; mode < 12 && strcmp(name, cases[mode]); ++mode) {}
            if (mode == 12) exit(2);
            snprintf(file, sizeof(file), "%s/observer.jsonl", getenv("VS78_OUTPUT"));
            out = fopen(file, "w");
            if (!out) exit(2);
            setvbuf(out, NULL, _IOLBF, 0);
            prep = dftrace_env_u("VS78_PREP"); compose = dftrace_env_u("VS78_COMPOSE");
            compose_end = dftrace_env_u("VS78_COMPOSE_END"); backup = dftrace_env_u("VS78_BACKUP");
            fail = dftrace_env_u("VS78_FAIL");
            wait = dftrace_env_u("VS78_WAIT"); operand = dftrace_env_u("VS78_OPERAND");
            arm = dftrace_env_u("VS78_ARM"); reason = dftrace_env_u("VS78_REASON"); read_run = dftrace_env_u("VS78_READ_RUN");
            runs = dftrace_env_u("VS78_RUNS"); wrong = dftrace_env_u("VS78_WRONG");
            death_timer = dftrace_env_u("VS78_DEATH_TIMER"); pause_loop = dftrace_env_u("VS78_PAUSE");
            hit = dftrace_env_u("VS78_HIT"); hit_module = dftrace_env_u("VS78_HIT_MODULE");
            option_poll = dftrace_env_u("VS78_OPTION"); blink = dftrace_env_u("VS78_BLINK");
            blank_done = dftrace_env_u("VS78_BLANK_DONE");
        }
    }
    if (mode < 0) { VS78_NormalObserve(pc, a, x, y, s); return; }

    if ((mode >= 5 && mode <= 8) || mode >= 10) {
        if (!stage && host > 400u &&
            ((mode <= 6 && pc == arm && (mode != 6 || x == 10u)) ||
             (mode >= 7 && pc == read_run && dftrace_boss_active() &&
              vs78_byte(pc) == (mode < 10 ? 0xb9u : 0x8du)))) {
            int wrong_image = mode == 7 || mode == 10;
            unsigned address = mode == 7 ? runs + y + 2u : mode == 10 ? a + 256u * x + 2u : operand;
            unsigned old = vs78_byte(address);
            if ((!wrong_image && old != 0x31u) || (wrong_image && old == 0u)) exit(2);
            MEMORY_mem[address] = wrong_image ? 0u : 0x32u;
            fprintf(out, "{\"event\":\"arm\",\"host\":%u,\"pc\":%u,\"old\":%u,"
                "\"address\":%u,\"prior\":%u,\"dma\":%u,\"gractl\":%u,\"nmien\":%u}\n",
                host, pc, old, address, GTIA_PRIOR, ANTIC_DMACTL, GTIA_GRACTL, ANTIC_NMIEN);
            stage = 1;
        }
        if (stage == 1 && pc == wrong) fprintf(out, "{\"event\":\"wrong-disk-branch\",\"host\":%u}\n", host);
        if ((stage == 1 || stage == 4) && pc == fail) {
            failure_status = a; fail_host = host; source_pc = previous_pc;
            failures++;
            stage = 2;
            fprintf(out, "{\"event\":\"failure\",\"host\":%u,\"status\":%u,\"callerPc\":%u,\"sp\":%u}\n",
                host, failure_status, source_pc, s);
        }
        if (stage == 2 && pc == blank_done)
            fprintf(out, "{\"event\":\"blank-complete\",\"dma\":%u,\"gractl\":%u,\"nmien\":%u,\"grafp0\":%u}\n",
                ANTIC_DMACTL, GTIA_GRACTL, ANTIC_NMIEN, GTIA_GRAFP0);
        if (stage == 2 && pc == wait) stage = 3;
        if (stage == 3 && host == fail_host + 50u && ANTIC_ypos >= 250) {
            vs78_picture(out, failures == 1u ? "failure-screen" : "retry-screen");
            fprintf(out, "{\"event\":\"failure-reason\",\"text\":\"%.*s\"}\n", 10,
                (const char *)&MEMORY_mem[reason]);
            if (mode != 6 || failures == 2u) exit(0);
            stage = 4;
        }
        if (stage >= 2) GTIA_TRIG[0] = (UBYTE)(stage != 4 || host < fail_host + 53u);
        previous_pc = pc;
        if (stage >= 2) return; /* keep the ordinary bot out of the FIRE retry */
    }

    if (pc == prep && !installed && host > 400u
        && vs78_byte(prep) == 0x4cu) {
        installed = 1; install_host = host;
        vs78_ring(out, "before-install");
        if (mode == 1) {
            MEMORY_mem[vs78_cell(14)] = dftrace_env_u("VS78_STAR");
            MEMORY_mem[vs78_cell(18)] = dftrace_env_u("VS78_DEBRIS");
            vs78_ring(out, "seeded-before-install");
        }
    }

    VS78_NormalObserve(pc, a, x, y, s);
    if (!installed) return;
    if (pc == dftrace_pc_main_loop && !first_tick) {
        first_tick = 1;
        vs78_ring(out, "entry-complete");
    }
    if (first_tick && host > install_host + 2u && pc == dftrace_pc_main_loop && mode <= 2) {
        vs78_ring(out, "tick");
        if (mode == 2 && GTIA_PRIOR == 1u) {
            unsigned slot, count = 0;
            for (slot = 0; slot < 5; ++slot)
                if (vs78_byte(backup + slot) == 0x89u) ++count;
            fprintf(out, "{\"event\":\"spread-frame\",\"frame\":%u,\"host\":%u,\"count\":%u,\"x\":%u}\n",
                dftrace_count, host, count, vs78_byte(dftrace_player_x));
        }
    }
    if (mode == 2 && dftrace_active) {
        if (pc == compose && a == 0x89u && vs78_byte(0x4448u) == 0xd7u)
            compose_clock = dftrace_clock();
        if (pc == compose_end && compose_clock != 0) {
            fprintf(out, "{\"event\":\"compose\",\"frame\":%u,\"host\":%u,\"slot\":%u,\"cycles\":%llu}\n",
                dftrace_count, host, x, (unsigned long long)(dftrace_clock() + 6u - compose_clock));
            compose_clock = 0;
        }
        if (pc == dftrace_pc_active && vs78_byte(dftrace_game_state) == 6u) {
            unsigned pos = vs78_byte(dftrace_player_x);
            unsigned target = 154u - vs78_byte(dftrace_boss_shown_pos);
            unsigned stick = pos + 1u < target ? 7u : pos > target + 1u ? 11u : 15u;
            MEMORY_mem[dftrace_entity_state + 2u] = 4u;
            MEMORY_mem[dftrace_entity_timer + 2u] = 255u;
            MEMORY_mem[dftrace_entity_move_accumulator + 2u] = 255u;
            dftrace_set_input(stick, vs78_byte(dftrace_fire_gate) == 0u);
        }
    }
    if (host != last_raster && ANTIC_ypos >= 250) {
        last_raster = host;
        if (!snap && mode <= 2 && first_tick) { vs78_picture(out, "entry"); snap = 1; }
        if (!first_lit && GTIA_PRIOR == 1u && vs78_byte(0x4448u) == 0xd7u) {
            first_lit = 1;
            vs78_ring(out, "first-lit");
            vs78_picture(out, "lit");
        }
        if (mode == 9 && first_lit) {
            unsigned state = vs78_byte(dftrace_player_lifecycle);
            if (colour_stage == 0 && GTIA_COLPM0 == 0xcau && GTIA_PRIOR == 1u) {
                vs78_picture(out, "lance-ready"); colour_stage++; fixture_host = host;
            } else if (colour_stage == 1 && GTIA_COLBK == 0x42u && GTIA_PRIOR == 1u) {
                vs78_picture(out, "damage-flash"); colour_stage++; fixture_host = host;
            } else if (colour_stage == 2 && GTIA_COLPM0 == 0x84u && GTIA_COLBK == 0u && GTIA_PRIOR == 1u) {
                vs78_picture(out, "shield"); colour_stage++; fixture_host = host;
            } else if (colour_stage == 3 && state == 2u && (vs78_byte(blink) & 8u) != 0u && GTIA_PRIOR == 0u) {
                vs78_picture(out, "respawn-blink"); colour_stage++; fixture_host = host;
            } else if (colour_stage == 4 && vs78_byte(hit) != 0u && vs78_byte(hit_module) == 5u && GTIA_PRIOR == 1u) {
                vs78_picture(out, "boss-hit-flash"); colour_stage++; fixture_host = host;
            } else if (colour_stage == 5 && vs78_byte(dftrace_boss_phase) == 2u && GTIA_PRIOR == 0u) {
                vs78_picture(out, "win-break-up"); exit(0);
            }
        }
    }
    if ((mode == 3 || mode == 4) && first_lit) {
        unsigned state = vs78_byte(dftrace_game_state);
        if (stage == 0 && GTIA_PRIOR == 1u && pc == option_poll) {
            vs78_picture(out, "before-exit");
            if (mode == 4) {
                dftrace_hold_player_lives = 0;
                MEMORY_mem[dftrace_player_lifecycle] = 1;
                MEMORY_mem[dftrace_player_lifecycle + 1u] = 0;
                MEMORY_mem[death_timer] = 1;
            }
            stage = 1;
        }
        if (mode == 3 && stage == 1 && state == 6u && pc == option_poll) {
            INPUT_key_consol &= ~INPUT_CONSOL_OPTION;
            GTIA_Frame();
        }
        if (mode == 3 && pc == pause_loop && (state == 8u || state == 9u)) {
            unsigned selection = vs78_byte(dftrace_frontend_selection);
            unsigned selected = state == 8u ? 2u : 1u;
            unsigned armed = vs78_byte(dftrace_frontend_input_armed);
            INPUT_key_consol = INPUT_CONSOL_NONE;
            GTIA_Frame();
            dfmenu_set_input(armed && selection < selected ? 13u : 15u,
                !armed || selection != selected);
        }
        if (stage == 1 && pc == dftrace_pc_frontend_poll &&
            ((mode == 3 && state == 1u) || (mode == 4 && state == 7u))) {
            fixture_host = host; stage = 2;
        }
        if (stage == 2) {
            dfmenu_set_input(15u, 1u);
            if (host >= fixture_host + 2u && ANTIC_ypos >= 250) {
                vs78_picture(out, mode == 3 ? "menu" : "game-over");
                if (mode == 3) exit(0);
                stage = 3;
            }
        }
        if (mode == 4 && stage == 3 && pc == dftrace_pc_frontend_poll) {
            if (state == 7u) dfmenu_set_input(15u, !vs78_byte(dftrace_frontend_input_armed));
            if (state == 1u) { stage = 4; fixture_host = host; }
        }
        if (stage == 4) {
            dfmenu_set_input(15u, 1u);
            if (host >= fixture_host + 2u && ANTIC_ypos >= 250) {
                vs78_picture(out, "menu"); exit(0);
            }
        }
    }
    if (mode == 9 && first_lit && pc == dftrace_pc_main_loop && host > fixture_host && colour_mark <= (unsigned)colour_stage) {
        unsigned timer = dftrace_env_u("VS78_DAMAGE");
        unsigned respawn = dftrace_env_u("VS78_RESPAWN");
        unsigned request = dftrace_env_u("VS78_FLASH_REQUEST");
        colour_mark = colour_stage + 1u;
        if (colour_stage == 0) {
            MEMORY_mem[dftrace_env_u("VS78_METER_LO")] = 1250u & 255u;
            MEMORY_mem[dftrace_env_u("VS78_METER_HI")] = 1250u >> 8;
        } else if (colour_stage == 1) MEMORY_mem[timer] = 8u;
        else if (colour_stage == 2) {
            MEMORY_mem[dftrace_env_u("VS78_METER_LO")] = 0;
            MEMORY_mem[dftrace_env_u("VS78_METER_HI")] = 0;
            MEMORY_mem[dftrace_entity_state + 2u] = 5u;
            MEMORY_mem[dftrace_entity_timer + 2u] = 100u;
            MEMORY_mem[dftrace_entity_move_accumulator + 2u] = 0;
        } else if (colour_stage == 3) {
            MEMORY_mem[dftrace_player_lifecycle] = 2u;
            MEMORY_mem[respawn] = 24u;
        } else if (colour_stage == 4 && vs78_byte(dftrace_player_lifecycle) == 0u) {
            MEMORY_mem[request] = 5u;
        } else if (colour_stage == 4) colour_mark--;

    }
    if (mode <= 2 && first_tick && host >= install_host + (mode == 2 ? 420u : 300u) &&
        pc == dftrace_pc_main_loop) { dftrace_write(); exit(0); }
    if (host > 14500u) exit(3);
}
