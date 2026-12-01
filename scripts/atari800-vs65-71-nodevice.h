/* VS65-71 diagnosis only (scripts/vs65-71-nodevice-native.mjs). Wraps the
 * focused boss-death observer: at DFNODEV_ARM_PC it rewrites the reader's
 * command-frame device byte (lda #$31 at DFNODEV_OPERAND) to $32, so every
 * later command goes to an absent D2: and the real reader meets silence -
 * its status 1, NO_DEVICE. At the failure screen it records the GTIA/ANTIC
 * state the screen inherits and takes pictures, then exits. */
#undef DFTrace_Observe
static void DFTrace_Observe(unsigned pc, unsigned a, unsigned x, unsigned y, unsigned s)
{
    static int init, armed, failed, done;
    static unsigned arm_pc, operand, fail_pc, wait_pc, fail_host, status, waits;
    static FILE *log;
    if (!init) {
        arm_pc = dftrace_env_u("DFNODEV_ARM_PC");
        operand = dftrace_env_u("DFNODEV_OPERAND");
        fail_pc = dftrace_env_u("DFNODEV_FAILURE_PC");
        wait_pc = dftrace_env_u("DFNODEV_WAIT_PC");
        log = fopen(getenv("DFNODEV_OUTPUT"), "w");
        init = 1;
    }
    if (done) return;
    if (arm_pc && !armed && pc == arm_pc) {
        fprintf(log, "{\"armed\":%u,\"host\":%u,\"operandBefore\":%u,\"nmien\":%u,\"dmactl\":%u,\"gractl\":%u,\"vcount\":%u}\n",
            pc, (unsigned)Atari800_nframes, MEMORY_mem[operand], ANTIC_NMIEN, ANTIC_DMACTL, GTIA_GRACTL, ANTIC_ypos >> 1);
        MEMORY_mem[operand] = 0x32;
        armed = 1;
    }
    if (armed && !failed && pc == fail_pc) {
        failed = 1; status = a; fail_host = (unsigned)Atari800_nframes;
        MEMORY_mem[operand] = 0x31;     /* the failure screen itself reads nothing */
    }
    if (failed && pc == wait_pc) waits++;
    if (failed && (unsigned)Atari800_nframes >= fail_host + 50u && waits) {
        fprintf(log, "{\"failure\":true,\"status\":%u,\"failHost\":%u,\"host\":%u,"
            "\"DMACTL\":%u,\"NMIEN\":%u,\"GRACTL\":%u,\"PRIOR\":%u,\"SIZEM\":%u,\"GRAFM\":%u,"
            "\"GRAFP\":[%u,%u,%u,%u],\"HPOSP\":[%u,%u,%u,%u],\"HPOSM\":[%u,%u,%u,%u],\"SIZEP\":[%u,%u,%u,%u],"
            "\"COLPM\":[%u,%u,%u,%u],\"COLPF\":[%u,%u,%u,%u],\"COLBK\":%u,\"PMBASE\":%u,\"CHBASE\":%u}\n",
            status, fail_host, (unsigned)Atari800_nframes,
            ANTIC_DMACTL, ANTIC_NMIEN, GTIA_GRACTL, GTIA_PRIOR, GTIA_SIZEM, GTIA_GRAFM,
            GTIA_GRAFP0, GTIA_GRAFP1, GTIA_GRAFP2, GTIA_GRAFP3,
            GTIA_HPOSP0, GTIA_HPOSP1, GTIA_HPOSP2, GTIA_HPOSP3,
            GTIA_HPOSM0, GTIA_HPOSM1, GTIA_HPOSM2, GTIA_HPOSM3,
            GTIA_SIZEP0, GTIA_SIZEP1, GTIA_SIZEP2, GTIA_SIZEP3,
            GTIA_COLPM0, GTIA_COLPM1, GTIA_COLPM2, GTIA_COLPM3,
            GTIA_COLPF0, GTIA_COLPF1, GTIA_COLPF2, GTIA_COLPF3, GTIA_COLBK,
            ANTIC_PMBASE, ANTIC_CHBASE);
        fclose(log);
        db_picture(9000u + (unsigned)Atari800_nframes - fail_host);
        done = 1;
        exit(0);
    }
    if (!failed) DFDB_ObserveInner(pc, a, x, y, s);
}
