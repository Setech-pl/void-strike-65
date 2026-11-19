#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

typedef uint8_t UBYTE;
typedef uint16_t UWORD;
static UBYTE MEMORY_mem[65536];
static unsigned Atari800_nframes, dftrace_pc_boss_enter, dftrace_count, dftrace_limit;
static uint64_t ANTIC_CPU_CLOCK;
#define MEMORY_dGetByte(a) (MEMORY_mem[(a)])
#define MEMORY_GetByte(a) MEMORY_dGetByte(a)
#define MEMORY_dGetWord(a) (MEMORY_mem[(a)] | (MEMORY_mem[((a) + 1u) & 65535u] << 8))
#define MEMORY_dGetWordAligned(a) MEMORY_dGetWord(a)

#include "../../scripts/atari800-l2-lifetime.h"

/* Replay instruction boundaries captured by the linked 6502 fixture. */
int main(int argc, char **argv)
{
    FILE *frames;
    UBYTE registers[4];
    size_t size;

    if (argc != 2 || (frames = fopen(argv[1], "rb")) == NULL)
        return 1;
    while ((size = fread(registers, 1, sizeof(registers), frames)) == sizeof(registers)) {
        unsigned pc = registers[0] | ((unsigned)registers[1] << 8);
        if (fread(MEMORY_mem, 1, sizeof(MEMORY_mem), frames) != sizeof(MEMORY_mem))
            return 1;
        dftrace_l2_lifetime(pc, registers[2], registers[3]);
    }
    if (size != 0 || ferror(frames))
        return 1;
    fclose(frames);
    return 0;
}
