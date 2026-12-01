// VS65-158 C1: enter through resident transitions with the entire menu absent.
// This complements the raster/initials/record-save suites: no fixture preload
// may hide an unchecked jump into a former region/content/boss image.
import test from 'node:test';
import assert from 'node:assert/strict';
import {installRuntimeSegments} from '../scripts/runtime-image.mjs';
import {Drive, cpuOver, runUntil, label, readBuild, readLabels, manifest, root, atrSector} from './boss-harness.mjs';

const run = manifest.overlays.runs.find(r => r.name === 'menu-data');
const image = readBuild('menu-overlay.bin');
const main = name => label('main', name);
const menuSectors = Array.from({length:run.sectors},(_,i)=>run.startSector+i);
const lateFire = f => f > 220 && f % 8 < 4 ? 0 : 1;
function machine() {
  const memory = new Uint8Array(65536);
  installRuntimeSegments(memory, root);
  memory.fill(0x5a,0xc00,0x2000);
  memory[0xa600]=0;
  memory[main('sound_enabled')]=1;
  memory[main('GAME_MUSIC_ENABLED')]=1;
  memory[main('DIFFICULTY_SETTING')]=1;
  memory[0xd300]=0xff;
  return memory;
}
function invoke(memory,name,{fire=lateFire,stops={},sectorOf=atrSector,noReply=false}={}) {
  const drive = new Drive({trig:fire,sectorOf});
  if(noReply) { const advance=drive.advance.bind(drive); drive.originalAdvance=advance; drive.advance=()=>{drive.rxQueue=[];advance();}; }
  const cpu = cpuOver(drive,memory);
  cpu.sp=0xff; cpu.push(0);cpu.push(1);cpu.pc=main(name);
  const end=runUntil(cpu,{returned:2,...stops},{maxSteps:150_000_000});
  return {cpu,drive,end};
}
const menuIntact = memory => assert.deepEqual(Buffer.from(memory.subarray(run.destination,run.destination+run.bytes)), image);

test('C1 cold/menu entry reads and verifies the whole executable image before using it',()=>{
  const memory=machine();
  const r=invoke(memory,'enter_main_menu');
  assert.equal(r.end,'returned');
  assert.deepEqual(r.drive.readSectors,menuSectors);
  assert.equal(memory[main('game_state')],1);
  assert.equal(memory[label('director','l2_valid')],0);
  menuIntact(memory);
  memory[main('menu_star_frame')]=37;
  invoke(memory,'enter_main_menu');
  assert.equal(memory[main('menu_star_frame')],37,'menu reload preserves the twinkle phase');
  assert.ok(main('frontend_loop')>=0x1180 && main('frontend_loop')<0x2000);
  for(const name of ['main_loop','enter_main_menu','enter_game_over','quit_gameplay_to_menu',
    'render_frontend_data','update_frontend_marker','toggle_game_music_setting'])
    assert.ok(main(name)>=0x2000,`${name} must survive a region/boss overwrite`);
});

test('C1 START GAME -> play -> GAME OVER -> menu -> START GAME works twice with P1 armed only in play',()=>{
  const memory=machine();invoke(memory,'enter_main_menu');
  for(let pass=0;pass<2;pass++) {
    memory[main('frontend_selection')]=0;
    const start=invoke(memory,'menu_start_flash',{stops:{play:main('start_gameplay')}});
    assert.equal(start.end,'play');
    assert.equal(memory[0xc04],0xa5);
    assert.equal(memory[label('director','l2_valid')],1);
    const play=invoke(memory,'start_gameplay',{stops:{loop:main('main_loop')}});
    assert.equal(play.end,'loop');
    assert.equal(memory[main('game_state')],6);
    for(const n of ['score_bcd_lo','score_bcd_hi','score_bcd_top'])memory[main(n)]=0;
    invoke(memory,'insert_top_score');
    const over=invoke(memory,'enter_game_over');
    assert.deepEqual(over.drive.readSectors,menuSectors);
    assert.equal(memory[main('game_state')],7);
    assert.equal(memory[label('director','l2_valid')],0);
    assert.notEqual(memory[0xc04],0xa5);
    // Zero/unranked result follows the real GAME OVER FIRE branch back.
    for(const n of ['score_bcd_lo','score_bcd_hi','score_bcd_top'])memory[main(n)]=0;
    const back=invoke(memory,'handle_game_over_input',{fire:()=>0,stops:{menu:main('frontend_loop')}});
    assert.ok(['menu','returned'].includes(back.end));
    assert.equal(memory[main('game_state')],1);
    menuIntact(memory);
  }
});

test('C1 OPTIONS values, TOP SCORES/back, EXIT NO/YES and the post-exit screen use checked code',()=>{
  const memory=machine();invoke(memory,'enter_main_menu');
  invoke(memory,'enter_options');
  const before=memory[main('sound_enabled')];invoke(memory,'toggle_sound');
  assert.equal(memory[main('sound_enabled')],before^1);
  invoke(memory,'toggle_sound');assert.equal(memory[main('sound_enabled')],before);
  const music=memory[main('GAME_MUSIC_ENABLED')];invoke(memory,'toggle_game_music');
  assert.equal(memory[main('GAME_MUSIC_ENABLED')],music^1);
  memory[main('DIFFICULTY_SETTING')]=0;invoke(memory,'select_previous_difficulty');
  assert.equal(memory[main('DIFFICULTY_SETTING')],2);
  invoke(memory,'select_next_difficulty');assert.equal(memory[main('DIFFICULTY_SETTING')],0);
  invoke(memory,'enter_top_scores');assert.equal(memory[main('game_state')],3);
  invoke(memory,'handle_top_scores_input',{fire:()=>0});assert.equal(memory[main('game_state')],1);
  invoke(memory,'enter_exit_confirmation');
  memory[main('stick_value')]=15;memory[main('frontend_selection')]=0;
  invoke(memory,'handle_exit_input',{fire:()=>0});assert.equal(memory[main('game_state')],1);
  invoke(memory,'enter_exit_confirmation');memory[main('frontend_selection')]=1;
  const r=invoke(memory,'handle_exit_input',{fire:()=>0,stops:{wait:main('wait_frame')}});
  assert.equal(r.end,'wait');assert.equal(memory[main('game_state')],5);
  assert.equal(memory[0xd400],0x22);
});

test('C1 a damaged executable sector never reaches menu code; the resident error screen can retry',()=>{
  const memory=machine();
  const badSector=run.startSector+run.sectors-1;
  const bad=n=>{const b=Buffer.from(atrSector(n));if(n===badSector)b[0]^=1;return b;};
  const r=invoke(memory,'enter_main_menu',{sectorOf:bad,stops:{failure:label('reader','sector_reader_failure_screen')}});
  assert.equal(r.end,'failure');assert.equal(r.cpu.a,4);
  assert.equal(memory[label('director','l2_valid')],0);
  assert.equal(runUntil(r.cpu,{screen:label('reader','sector_reader_wait_for_fire')}),'screen');
  assert.equal(memory[0xd400],0x22,'the resident fallback screen is displayed');
  r.drive.sectorOf=atrSector;
  r.cpu.step();
  assert.equal(runUntil(r.cpu,{menu:main('frontend_loop')},{maxSteps:150_000_000}),'menu');
  menuIntact(memory);
});

test('C1 missing disk displays a resident fallback and repeated FIRE retries keep the stack bounded',()=>{
  const memory=machine();
  const failure=label('reader','sector_reader_failure_screen');
  const r=invoke(memory,'enter_main_menu',{noReply:true,stops:{failure}});
  assert.equal(r.end,'failure');
  const sp=r.cpu.sp;
  for(let retry=0;retry<3;retry++) {
    r.cpu.step();
    let menuFetches=0;
    assert.equal(runUntil(r.cpu,{failure},{maxSteps:150_000_000,watch:pc=>{
      if(pc>=manifest.menuFrontend.codeAddress&&pc<0x2000)menuFetches++;
    }}),'failure');
    assert.equal(r.cpu.sp,sp);
    assert.equal(menuFetches,0);
    assert.equal(memory[label('director','l2_valid')],0);
    assert.ok(r.cpu.a!==0);
  }
  r.drive.advance=r.drive.originalAdvance;
  r.cpu.step();
  assert.equal(runUntil(r.cpu,{menu:main('frontend_loop')},{maxSteps:150_000_000}),'menu');
  menuIntact(memory);
});

test('C1 reclaimed spans remain empty; all menu-only entry points are in the checked image',()=>{
  const memory=machine();
  const reclaimed=manifest.menuFrontend.reclaimed;
  assert.ok(reclaimed.length>10);
  for(const span of reclaimed) {
    assert.ok(span.bytes>0);
    assert.ok(memory.subarray(span.address,span.endExclusive).every(b=>b===0),span.name);
  }
  for(const name of ['frontend_loop','dispatch_frontend_input','handle_main_menu_input',
    'handle_options_input_resident','handle_top_scores_input','handle_exit_input',
    'toggle_sound','toggle_game_music','select_previous_difficulty','enter_exited_state',
    'select_menu_display','render_menu_state','draw_main_menu_scene','draw_options_labels',
    'draw_sound_value','draw_difficulty_value','draw_top_score_rows','music_tick',
    'music_start_menu','menu_star_tick','build_menu_star_glyphs','frontend_hint_dli'])
    assert.ok(main(name)>=manifest.menuFrontend.codeAddress && main(name)<run.destination+run.bytes,name);
  assert.ok(main('menu_star_frame')>=0x2000,'the mutable phase is resident');
});
