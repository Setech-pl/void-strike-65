// M4 session B — three-letter initials and the RAM Top Scores ranking
// (docs/plans/m4-campaign.md §3 step 6 and §5 B), on the linked images.
//
// The checked campaign overlay places a final score once (scores and letters
// move together) and owns the letter editor; the name is typed in place on the
// real TOP SCORES screen, opened by FIRE on GAME OVER or straight from the
// victory results. Main keeps its entries: insert_top_score lands in the
// overlay, and the resident Top Scores renderer draws row cells 5-7.
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { installRuntimeSegments, publishEnemyProfileScore } from "../scripts/runtime-image.mjs";
import { Nmos6502 } from "../scripts/nmos6502.mjs";
import { Drive } from "./boss-harness.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const build = (name) => path.join(root, "build", name);
const readLabels = (file) => new Map(fs.readFileSync(build(file), "utf8").split(/\r?\n/)
  .map((line) => /^al\s+([0-9a-f]+)\s+\.?([^\s]+)$/i.exec(line.trim()))
  .filter(Boolean).map((match) => [match[2], Number.parseInt(match[1], 16)]));
const mainLabels = readLabels("void-strike-65.lbl");
const campaignLabels = readLabels("campaign.lbl");
const manifest = JSON.parse(fs.readFileSync(build("manifest.json"), "utf8"));
const mainSource = fs.readFileSync(path.join(root, "src", "main.s"), "utf8");
const campaignSource = fs.readFileSync(path.join(root, "src", "hybrid", "campaign.s"), "utf8");
const abiSource = fs.readFileSync(path.join(root, "src", "hybrid", "campaign-abi.inc"), "utf8");

const label = (map, name) => {
  const address = map.get(name);
  assert.ok(Number.isInteger(address), `missing label ${name}`);
  return address;
};
const main = (name) => label(mainLabels, name);
const campaign = (name) => label(campaignLabels, name);
const pin = (name) => Number.parseInt(new RegExp(`^${name}\\s*=\\s*\\$([0-9A-Fa-f]+)`, "m")
  .exec(abiSource)?.[1] ?? "x", 16);

const SCREEN = 0x4000;
const TOP_ROW = SCREEN + 80;
const FOOTER = SCREEN + 160;
const LETTER_A = 11;
const STATE_MAIN_MENU = 1;
const STATE_GAME_OVER = 7;
const REG = { STICK0: 0xd300, TRIG0: 0xd010, VCOUNT: 0xd40b, SEROUT: 0xd20d };
const NAMES = pin("CAMPAIGN_NAMES");
const nameAt = (memory, slot) => [0, 10, 20].map((offset) => memory[NAMES + offset + slot])
  .map((code) => code === 0 ? " " : String.fromCharCode(code - LETTER_A + 65)).join("");

function runtimeMemory() {
  const memory = new Uint8Array(0x10000);
  installRuntimeSegments(memory, root);
  publishEnemyProfileScore(memory, root);
  memory.set(fs.readFileSync(build("menu-overlay.bin")), 0x0c00);
  memory[REG.STICK0] = 0xff;                 // the neutral port reads $FF
  return memory;
}

const toBcd = (score) => ({
  top: Math.floor(score / 10000),
  hi: (Math.floor(score / 1000) % 10) << 4 | Math.floor(score / 100) % 10,
  lo: Math.floor(score / 10) % 10 << 4 | score % 10,
});
const fromBcd = (top, hi, lo) =>
  top * 10000 + (hi >> 4) * 1000 + (hi & 15) * 100 + (lo >> 4) * 10 + (lo & 15);

function writeTable(memory, rows) {
  for (let slot = 0; slot < 10; ++slot) {
    const [score = 0, name = "???"] = rows[slot] ?? [];
    const { top, hi, lo } = toBcd(score);
    memory[main("TOP_SCORE_TABLE_TOP") + slot] = top;
    memory[main("TOP_SCORE_TABLE_LO") + slot] = lo;
    memory[main("TOP_SCORE_TABLE_HI") + slot] = hi;
    [...name].forEach((letter, cell) => {
      memory[NAMES + cell * 10 + slot] = letter.charCodeAt(0) - 65 + LETTER_A;
    });
  }
}
const readTable = (memory) => Array.from({ length: 10 }, (_, slot) => {
  const score = fromBcd(memory[main("TOP_SCORE_TABLE_TOP") + slot],
    memory[main("TOP_SCORE_TABLE_HI") + slot], memory[main("TOP_SCORE_TABLE_LO") + slot]);
  return [score, score ? nameAt(memory, slot) : ""];
});
const setScore = (memory, score) => {
  const { top, hi, lo } = toBcd(score);
  memory[main("score_bcd_top")] = top;
  memory[main("score_bcd_hi")] = hi;
  memory[main("score_bcd_lo")] = lo;
};

// Port model: STICK0/TRIG0 come from `input(frame)`; VCOUNT wraps every 23
// reads like the summary drive, so wait_frame_start sees real frame edges.
const sioCommands = [];                     // every command frame any port model saw
function portHooks(input = () => ({ stick: 0x0f, fire: false })) {
  const drive = new Drive();
  const state = { frames: 0, reads: 0 };
  return {
    state,
    hooks: {
      read(address, cpu) {
        if (address === REG.VCOUNT) {
          const phase = state.reads++ % 23;
          if (phase === 0) state.frames += 1;
          return phase * 7;
        }
        if (address === REG.STICK0) return 0xf0 | input(state.frames).stick;
        if (address === REG.TRIG0) return input(state.frames).fire ? 0 : 1;
        drive.cpu = cpu;
        if (address === 0xd20d) { drive.advance(); return drive.serin; }
        return drive.read(address);
      },
      write(address, value, cpu) {
        drive.cpu = cpu;
        const result = drive.write(address, value);
        if (address === REG.SEROUT && drive.commandLine && drive.frameBytes.length === 5) {
          sioCommands.push(drive.frameBytes[1]);
        }
        return result;
      },
    },
  };
}

function call(memory, address, { hooks = {}, until = null, maxSteps = 5_000_000 } = {}) {
  const cpu = new Nmos6502(memory, hooks);
  const stop = 0x7fff;
  cpu.push((stop - 1) >> 8);
  cpu.push((stop - 1) & 0xff);
  cpu.pc = address;
  let steps = 0;
  while (cpu.pc !== stop && cpu.pc !== until && steps++ < maxSteps) cpu.step();
  assert.ok(cpu.pc === stop || cpu.pc === until, `routine $${address.toString(16)} did not finish`);
  return cpu;
}

// One frontend dispatch on the GAME OVER screen, as frontend_input_poll makes
// it after a full release: stick_value holds the port's low nibble.
function dispatch(memory, { stick = 0x0f, fire = false } = {}) {
  memory[main("stick_value")] = stick;
  const { hooks } = portHooks(() => ({ stick, fire }));
  call(memory, main("dispatch_frontend_input"), { hooks });
}
const UP = { stick: 0x0e };
const DOWN = { stick: 0x0d };
const FIRE = { fire: true };

const rankOf = (memory) => memory[campaign("_campaign_cursor")] === 4
  ? memory[campaign("_campaign_cell")] + 1 : 0;
function place(memory, score) {
  setScore(memory, score);
  call(memory, main("insert_top_score"));
  return rankOf(memory);
}

function enterName(memory, name) {
  dispatch(memory, FIRE);                     // GAME OVER: open the table
  for (const letter of name) {
    const steps = letter.charCodeAt(0) - 65;
    for (let step = 0; step < steps; ++step) dispatch(memory, UP);
    dispatch(memory, FIRE);
  }
}

function gameOver(memory, score) {
  setScore(memory, score);
  memory[main("PLAYER_LIFECYCLE")] = 1;
  memory[main("PLAYER_LIVES")] = 0;
  memory[main("BROAD_PLAYER_HEALTH") + 2] = 1;   // BROAD_DEATH_TIMER
  call(memory, main("update_player_death"));
  assert.equal(memory[main("PLAYER_LIFECYCLE")], 3, "the last death enters GAME OVER");
  call(memory, main("enter_game_over"), { hooks: portHooks().hooks });
  assert.equal(memory[main("game_state")], STATE_GAME_OVER);
}

const text = (memory, start, length) => [...memory.subarray(start, start + length)]
  .map((code) => code & 0x3f).map((code) => code === 0 ? " "
    : code <= 10 ? String(code - 1) : code <= 36 ? String.fromCharCode(code - LETTER_A + 65) : "?")
  .join("");

test("initials: a five-digit Game Over result outranks four digits and keeps its name", () => {
  const memory = runtimeMemory();
  writeTable(memory, [[9999, "MAX"], [500, "OLD"]]);
  gameOver(memory, 10000);
  assert.equal(rankOf(memory), 1);
  assert.match(text(memory, SCREEN + 80, 20), /10000/);
  enterName(memory, "NEW");
  assert.match(text(memory, TOP_ROW, 20), /NEW.*10000/);
  assert.deepEqual(readTable(memory).slice(0, 3), [[10000, "NEW"], [9999, "MAX"], [500, "OLD"]]);
  assert.equal(place(memory, 10000), 2, "ties stay in arrival order across five digits");
});

test("initials: the overlay pins its table and entries, and the module loads in four sectors", () => {
  assert.equal(NAMES, 0x5de2, "three parallel ten-byte letter columns end the 512-B home");
  assert.equal(campaign("campaign_rank_entry"), pin("CAMPAIGN_RANK_ENTRY"));
  assert.equal(campaign("campaign_game_over_input"), pin("CAMPAIGN_GAME_OVER_INPUT"));
  const module = manifest.campaign.module;
  assert.equal(module.address, 0x5c00);
  assert.equal(module.sectors, 4, "B grows the run to the full 628-631 reservation");
  assert.equal(module.namesAddress, NAMES);
  const image = fs.readFileSync(build(module.file));
  assert.equal(image.length, 512);
  assert.ok(module.bytes <= NAMES - 0x5c00, "code and state stay below the letter table");
  assert.deepEqual([...image.subarray(NAMES - 0x5c00)], Array(30).fill(0),
    "the session's one checked load clears every letter");
});

test("initials: a last death places first, middle and last with letters in lockstep", () => {
  const before = [[950, "ACE"], [700, "BOB"], [500, "CAT"]];
  const cases = [
    [990, 1, [[990, "ZZZ"], [950, "ACE"], [700, "BOB"], [500, "CAT"]]],
    [800, 2, [[950, "ACE"], [800, "ZZZ"], [700, "BOB"], [500, "CAT"]]],
    [100, 4, [[950, "ACE"], [700, "BOB"], [500, "CAT"], [100, "ZZZ"]]],
  ];
  for (const [score, rank, after] of cases) {
    const memory = runtimeMemory();
    writeTable(memory, before);
    gameOver(memory, score);
    assert.equal(rankOf(memory), rank, `${score} rank`);
    const placed = after.map(([value, name]) => [value, value === score ? "A  " : name]);
    assert.deepEqual(readTable(memory).slice(0, 4), placed, `${score} placed once, named later`);
    assert.equal(text(memory, FOOTER, 20), " FIRE TO CONTINUE   ", "GAME OVER is unchanged");
    dispatch(memory, FIRE);
    for (let step = 0; step < 3; ++step) {
      dispatch(memory, DOWN);                 // A wraps to Z
      dispatch(memory, FIRE);
    }
    const expected = [...after, ...Array(10 - after.length).fill([0, ""])];
    assert.deepEqual(readTable(memory), expected, `${score} named in place`);
  }
});

test("initials: ties stay stable, zero and too-low scores never open the editor", () => {
  const full = [[950, "AAA"], [900, "BBB"], [800, "CCC"], [800, "DDD"], [700, "EEE"],
    [600, "FFF"], [500, "GGG"], [400, "HHH"], [300, "III"], [200, "JJJ"]];
  let memory = runtimeMemory();
  writeTable(memory, full);
  assert.equal(place(memory, 800), 5, "an equal score ranks after both 800s");
  assert.deepEqual(readTable(memory).slice(2, 6),
    [[800, "CCC"], [800, "DDD"], [800, "A  "], [700, "EEE"]]);
  for (const score of [0, 200, 150]) {
    memory = runtimeMemory();
    writeTable(memory, full);
    assert.equal(place(memory, score), 0, `${score} is unranked`);
    gameOver(memory, score);
    assert.equal(text(memory, FOOTER, 20), " FIRE TO CONTINUE   ");
    dispatch(memory, UP);
    assert.equal(memory[main("game_state")], STATE_GAME_OVER, "a direction does nothing");
    dispatch(memory, FIRE);
    assert.equal(memory[main("game_state")], STATE_MAIN_MENU);
    assert.deepEqual(readTable(memory), full);
  }
  memory = runtimeMemory();
  writeTable(memory, full);
  gameOver(memory, 201);
  enterName(memory, "NEW");
  assert.deepEqual(readTable(memory).slice(8), [[300, "III"], [201, "NEW"]],
    "a full-table winner displaces the last record");
});

test("initials: FIRE on GAME OVER opens TOP SCORES, letters wrap, a fresh FIRE leaves once", () => {
  const memory = runtimeMemory();
  writeTable(memory, [[500, "OLD"]]);
  gameOver(memory, 1234);
  assert.match(text(memory, SCREEN + 100, 20), /1234/, "TOP SCORE already shows the record");
  dispatch(memory, UP);
  assert.equal(memory[main("game_state")], STATE_GAME_OVER);
  assert.equal(text(memory, FOOTER, 20), " FIRE TO CONTINUE   ", "directions wait for FIRE");
  dispatch(memory, FIRE);
  assert.equal(memory[main("game_state")], STATE_GAME_OVER, "input stays with the editor");
  const row = (index) => text(memory, TOP_ROW + index * 20, 20);
  assert.equal(row(0), "  01 A  ?   01234   ", "rank, score and the open letter");
  assert.equal(row(1), "  02 OLD?   00500   ");
  assert.equal(memory[TOP_ROW + 8] & 0x3f, 43, "the TOP SCORES divider is drawn");
  dispatch(memory, DOWN);
  assert.equal(row(0).slice(5, 8), "Z  ");
  dispatch(memory, UP);
  dispatch(memory, UP);
  assert.equal(row(0).slice(5, 8), "B  ");
  dispatch(memory, { stick: 0x0b });          // LEFT is not an edit
  dispatch(memory, FIRE);
  assert.equal(row(0).slice(5, 8), "BA ");
  dispatch(memory, FIRE);
  for (let step = 0; step < 25; ++step) dispatch(memory, UP);
  assert.equal(row(0).slice(5, 8), "BAZ");
  dispatch(memory, UP);
  assert.equal(row(0).slice(5, 8), "BAA", "Z wraps to A");
  dispatch(memory, DOWN);
  dispatch(memory, FIRE);
  assert.equal(memory[main("game_state")], STATE_GAME_OVER, "the last letter does not leave");
  assert.deepEqual(readTable(memory).slice(0, 3), [[1234, "BAZ"], [500, "OLD"], [0, ""]]);
  dispatch(memory, UP);
  assert.equal(row(0).slice(5, 8), "BAZ", "a named record is final");
  dispatch(memory, FIRE);
  assert.equal(memory[main("game_state")], STATE_MAIN_MENU);
  assert.deepEqual(readTable(memory).slice(0, 3), [[1234, "BAZ"], [500, "OLD"], [0, ""]],
    "one insert per run");
});

test("initials: TOP SCORES draws letters in row cells 5-7 and blanks empty rows", () => {
  const memory = runtimeMemory();
  writeTable(memory, [[950, "ACE"], [700, "BOB"], [500, "CAT"]]);
  memory.fill(0x2a, NAMES + 3, NAMES + 10);   // stale letters behind empty rows
  memory.fill(0x2a, NAMES + 13, NAMES + 20);
  memory.fill(0x2a, NAMES + 23, NAMES + 30);
  call(memory, main("enter_top_scores"), { hooks: portHooks().hooks });
  const rows = Array.from({ length: 10 }, (_, row) => text(memory, TOP_ROW + row * 20, 20));
  assert.equal(rows[0], "  01 ACE?   00950   "); // VS65-145: a blank cell after the rank
  assert.equal(rows[1].slice(5, 8), "BOB");
  assert.equal(rows[2].slice(5, 8), "CAT");
  for (const row of rows.slice(3)) assert.equal(row.slice(5, 8), "   ");
  const colour = (row) => memory[TOP_ROW + row * 20 + 5] & 0xc0;
  assert.deepEqual([colour(0), colour(1), colour(2)], [0x40, 0x00, 0x80],
    "letters share their row's rank colour");
  assert.equal(memory[TOP_ROW + 8] & 0x3f, 43, "the divider sits at cell 8 (VS65-145)");
  dispatch(memory, FIRE);                     // TOP SCORES keeps its resident input
  assert.equal(memory[main("game_state")], STATE_MAIN_MENU);
});

test("initials: names survive New Game and cold start clears the scores that show them", () => {
  const memory = runtimeMemory();
  gameOver(memory, 321);
  enterName(memory, "MKZ");
  const newGameCalls = new Set(["init_fighter_projectiles", "init_starfield_state",
    "reset_enemy_fire_cooldown"].map((name) => mainLabels.get(name)));
  const cpu = new Nmos6502(memory, {});
  cpu.push(0x7f); cpu.push(0xfe);
  cpu.pc = main("init_state");
  for (let steps = 0; cpu.pc !== 0x7fff && steps < 200_000; ++steps) {
    if (newGameCalls.has(cpu.pc)) { cpu.pc = ((cpu.pull() | (cpu.pull() << 8)) + 1) & 0xffff; continue; }
    cpu.step();
  }
  assert.deepEqual(readTable(memory)[0], [321, "MKZ"]);
  memory.fill(0, main("TOP_SCORE_TABLE"), main("TOP_SCORE_TABLE_END"));   // cold-start clear
  memory.fill(0, main("TOP_SCORE_TABLE_TOP"), main("TOP_SCORE_TABLE_TOP_END"));
  call(memory, main("enter_top_scores"), { hooks: portHooks().hooks });
  assert.equal(text(memory, TOP_ROW + 4, 3), "   ");
  assert.ok(/sta TOP_SCORE_TABLE_TOP,x[\s\S]{0,40}bpl @clear_top_scores/.test(mainSource),
    "cold start still clears the score table");
});

test("initials: a placed victory goes to GAME OVER, names on its FIRE and never PUTs", () => {
  const memory = runtimeMemory();
  writeTable(memory, [[4000, "TOP"]]);
  setScore(memory, 4321);
  memory.fill(0xff, 0x0c00, 0x1180);          // gameplay reused the menu-data home
  sioCommands.length = 0;
  const ports = portHooks(() => ({ stick: 0x0f, fire: true }));
  const cpu = call(memory, campaign("campaign_finale"), { hooks: ports.hooks,
    until: main("frontend_loop") });
  assert.equal(cpu.pc, main("frontend_loop"));
  assert.equal(memory[main("game_state")], STATE_GAME_OVER);
  assert.equal(memory[main("frontend_input_armed")], 0, "the results' FIRE must be released");
  assert.equal(text(memory, FOOTER, 20), " FIRE TO CONTINUE   ");
  assert.equal(memory[main("top_scores_display_list")], 0x70, "menu data was reloaded");
  for (const [stick, fire] of [[0x0f, true], [0x0d, false], [0x0f, true], [0x0f, true], [0x0f, true]]) {
    dispatch(memory, { stick, fire });
  }
  assert.equal(text(memory, TOP_ROW, 20), "  01 ZAA?   04321   ");
  assert.deepEqual(readTable(memory).slice(0, 2), [[4321, "ZAA"], [4000, "TOP"]]);
  dispatch(memory, FIRE);
  assert.equal(memory[main("game_state")], STATE_MAIN_MENU);
  assert.ok(sioCommands.includes(0x52), "GAME OVER and the menu reload their data");
  assert.deepEqual(sioCommands.filter((command) => command !== 0x52), [],
    "initials are RAM only: no PUT or WRITE command");
});

test("initials: an unranked victory leaves for the menu on the results' press", () => {
  const memory = runtimeMemory();
  writeTable(memory, Array.from({ length: 10 }, () => [9000, "MAX"]));
  setScore(memory, 1);
  const ports = portHooks(() => ({ stick: 0x0f, fire: true }));
  const cpu = call(memory, campaign("campaign_finale"), { hooks: ports.hooks,
    until: main("quit_gameplay_to_menu") });
  assert.equal(cpu.pc, main("quit_gameplay_to_menu"));
  assert.equal(ports.state.frames, 0, "no frame waits for an unranked score");
});

test("initials: hooks are same-width repoints and the overlay never writes disk", () => {
  for (const pattern of [
    /insert_top_score:\s+jmp CAMPAIGN_RANK_ENTRY/,
    /handle_game_over_input:\s+jmp CAMPAIGN_GAME_OVER_INPUT[\s\S]+handle_top_scores_input:\s+lda TRIG0/,
    /jsr draw_top_score_initials[^\n]*\n\s+ldy #12\s+jsr draw_ranked_score/,
    /cpy #\$07\s+bne @rank_color/,
    /INSERT_TOP_SCORE_BYTES = 48/,
  ]) assert.ok(pattern.test(mainSource), `main.s keeps ${pattern}`);
  assert.equal(main("update_score_display") - main("insert_top_score"), 48,
    "the two additional HUD bytes come from the rank veneer padding");
  assert.doesNotMatch(campaignSource, /SIOV|SECTOR_READER|\$A006|sector_reader_write/i);
  assert.doesNotMatch(mainSource.slice(mainSource.indexOf("quit_gameplay_to_menu:"),
    mainSource.indexOf("backup_gameplay_screen:")), /insert_top_score/, "quit earns no entry");
});

test("owner smoke GOD MODE is an off-by-default, same-width variant outside dist/", () => {
  const buildSource = fs.readFileSync(path.join(root, "scripts", "build.mjs"), "utf8");
  assert.ok(/\.ifdef VS65_GOD_MODE[\s\S]{0,400}?bne :\+[^\n]*\n:\n\.else\n\s+bne @ordinary_damage\n\.endif/
    .test(mainSource), "the hit takes the shield's no-damage path with the same two bytes");
  assert.equal((mainSource.match(/VS65_GOD_MODE/g) ?? []).length, 1, "one guarded site");
  assert.match(buildSource, /godMode \? \["-D", "VS65_GOD_MODE=1"\] : \[\]/);
  assert.match(buildSource, /const variantDirectoryName = godMode\s+\? \["god-mode", routeDirectoryName\]/,
    "a review variant: build/god-mode/");
  assert.match(buildSource, /if \(releaseBuild && godMode\) throw new Error/,
    "--release refuses it");
  assert.equal(manifest.buildVariant, "release", "the default build is not the variant");
});
