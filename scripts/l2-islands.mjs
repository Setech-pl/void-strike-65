import {slalomLayout} from './capital-slalom-layout.mjs';
import fs from 'node:fs';
import {fileURLToPath} from 'node:url';
const definitions=JSON.parse(fs.readFileSync(new URL('../assets/graphics/l2-islands.json',import.meta.url)));
export const ISLAND_RECIPES=definitions.recipes;
const ISLAND_RECIPE_SLOTS = 3;
const templates = [...ISLAND_RECIPES, ...(definitions.templates ?? [])];
export const ISLAND_RECIPE_BYTES=36;
export const ISLAND_RECORD_BYTES=6;
export const ISLAND_DESCRIPTORS_OFFSET=8;
export const ISLAND_SPANS_OFFSET=28;
export const ISLAND_LOOKUP_OFFSET=128;
export const DOCK_OFFSET = 0x52;
export const DOCK_BYTES = 6;
export const ISLAND_REPLACEMENT_OFFSET = DOCK_OFFSET + DOCK_BYTES;
const LEFT_CAPS = [116, 112, 108];
const RIGHT_CAPS = [140, 144, 148];

export function islandBounds([left, right], shift, difficulty) {
 return [Math.max(128 + 4 * left, LEFT_CAPS[difficulty]) + shift,
  Math.min(128 + 4 * right, RIGHT_CAPS[difficulty]) + shift];
}

export function islandSpans(bytes, sector) {
 const descriptor = ISLAND_DESCRIPTORS_OFFSET + sector * 2;
 const offset = ISLAND_SPANS_OFFSET + bytes[descriptor];
 return Array.from({ length: bytes[descriptor + 1] }, (_, index) => {
  const at = offset + ISLAND_RECORD_BYTES * index;
  const [start, end, tag] = bytes.subarray(at, at + 3);
  return { start, end, recipe: (tag >> 4) & 3, hostile: Boolean(tag & 8),
   shift: bytes.readInt8(4 + (tag >> 6)) };
 });
}

function recipeParts(parts, fail) {
 if (!Array.isArray(parts) || parts.length !== 6) fail('needs six bounded parts');
 return parts.flatMap(part => {
  if (!Array.isArray(part) || part.length !== 6) fail('each part needs two bounds and four glyph roles');
  const [left,right,...roles] = part;
  if (!Number.isInteger(left) || !Number.isInteger(right) || left < -5 || right > 5 || left > right ||
      roles.some(role => !Number.isInteger(role) || role < 0 || role > 9)) fail('invalid bounds or glyph role');
  return [left & 255, right & 255, ...roles];
 });
}

export function writeCapitalFeatures(bytes, source, geometry, alliedSequence) {
 const failDock = message => { throw Error(`Repair dock: ${message}`); };
 const failRecipe = message => { throw Error(`Island recipe: ${message}`); };
 const dock = source.repairDock;
 const recipe = source.islandRecipe;
 let encodedRecipe;
 if (recipe !== undefined) {
  if (!recipe || typeof recipe !== 'object' || Array.isArray(recipe) ||
      !Number.isInteger(recipe.slot) || recipe.slot < 1 || recipe.slot > ISLAND_RECIPE_SLOTS ||
      !source.sectors.some(sector => sector.kind === 'capital')) {
   failRecipe('slot must be 1–3 on a level with a capital');
  }
  if (Object.keys(recipe).some(key => !['slot', 'parts', 'template'].includes(key)) ||
      Object.hasOwn(recipe, 'parts') === Object.hasOwn(recipe, 'template')) {
   failRecipe('supply exactly one of parts or template');
  }
  const parts = Object.hasOwn(recipe, 'template')
   ? templates.find(({ id }) => id === recipe.template)?.parts
   : recipe.parts;
  if (!parts) failRecipe('unknown template or missing parts');
  encodedRecipe = recipeParts(parts, failRecipe);
 }
 if (dock !== undefined) {
  if (!dock || typeof dock !== 'object' || Array.isArray(dock) ||
      Object.keys(dock).some(key => !['sector','row'].includes(key))) failDock('expected sector and row');
  const { sector, row } = dock;
  if (!Number.isInteger(sector) || sector < 0 || sector >= 15 ||
      source.sectors[sector]?.kind !== 'capital') failDock('sector must name a capital');
  if (!Number.isInteger(row) || row < 0 || row % 8 !== 0) failDock('row must start on an eight-row module');
  const first = (geometry.firstRow + row) / 8;
  const last = first + 3;
  if (first < geometry.phaseStarts[1] || last > geometry.phaseStarts[2] ||
      alliedSequence.subarray(first, last).some(tag => tag > 3)) {
   failDock('three plain allied combat modules must be clear of turrets');
  }
  // VS65-148: dock_row probes the rows either side of the bay with an
  // 8-bit row step, so neither bay edge may sit on a 256-row page.
  if (first % 32 === 0 || last % 32 === 0) failDock('the bay must not start or end on a 256-row page');
  for (const { start, end, shift } of islandSpans(bytes, sector)) {
   // Reserve for the widest legal substitute on HARD. A fighter clearing
   // the dock lip sweeps HPOS 84 through 99.
   if (start < last && first < end && LEFT_CAPS[2] + shift < 100) failDock('an island blocks the bay mouth');
  }
  // Clear columns 3–8. The full 16-HPOS fighter enters at X=60–68
  // and exits when its left edge reaches X=84.
  bytes.set([sector + 1, first, last, 3, 84, 68], DOCK_OFFSET);
 }
 if (encodedRecipe !== undefined) {
  bytes[DOCK_OFFSET] |= recipe.slot << 4;
  bytes.set(encodedRecipe, ISLAND_REPLACEMENT_OFFSET);
 }
}
export function islandRecipeBytes(){
 if(definitions.formatVersion!==1||ISLAND_RECIPES.length!==ISLAND_RECIPE_SLOTS)throw Error('L2 recipe format/set changed');
 return Buffer.from(ISLAND_RECIPES.flatMap(({id, parts}) =>
  recipeParts(parts, message => { throw Error(`Invalid L2 recipe ${id}: ${message}`); })));
}
export function compileIslandExtension(source,hull,geometry){
 const bytes=Buffer.alloc(256);bytes[0]=0x4c;bytes[1]=1;
 let used=0;const sets=new Map();
 const fail=message=>{throw Error(`L2 islands: ${message}`);};
 for(const [index,sector] of source.sectors.entries()){
  const spec=sector.islands??{};
  if(typeof spec!=='object'||Array.isArray(spec)||spec===null)fail('islands must be an object');
  for(const key of Object.keys(spec))if(!['pattern','density','firstRow','spacingRows','heightRows','minGapRows'].includes(key))fail(`unknown field ${key}`);
  const pattern=spec.pattern??'none',density=spec.density??'standard';
  if(!['none','salvage','slalom','slalom-tight'].includes(pattern)||!['standard','sparse'].includes(density))fail('unknown pattern/density');
  if(sector.kind!=='capital'){
   if(sector.islands!==undefined)fail('islands are capital-only');
   continue;
  }
  if((sector.hazards?.debris??0)!==0)fail('capital hazards.debris must be zero');
  if(pattern==='none')continue;
  const slalom=pattern.startsWith('slalom');
  if(slalom && Object.keys(spec).some(k=>k!=='pattern'))fail('slalom placement is deterministic; only pattern is allowed');
  const layout=slalom?slalomLayout(hull.rows,pattern):null;
  if(layout){
   if(bytes[3] && bytes[3]!==layout.offset)fail('mixed slalom offsets within a level');
   bytes[3]=layout.offset;bytes[5]=(-layout.offset)&255;bytes[6]=layout.offset;
  }
  const first=layout?.first??spec.firstRow??96,spacing=layout?.spacing??spec.spacingRows??112,height=layout?.height??spec.heightRows??48,gap=spec.minGapRows??64;
  for(const v of [first,spacing,height,gap])if(!Number.isInteger(v)||v%8!==0)fail('placement must use whole eight-row modules');
  if(first<64||first>960||height<24||height>48||gap<64||spacing<height+gap)fail('unsafe placement/clear gap');
  const records=[];
  for(let row=first,n=0;row+height<=hull.rows-64;row+=spacing,n++){
   if(density==='sparse'&&(n&1))continue;
   const start=(geometry.firstRow+row)/8;
   if(start<0||start+height/8>120)fail('span exceeds the finite coordinate');
   const recipe=n%3,faction=n&1;
   records.push([start,start+height/8,(recipe<<4)|(faction<<3)|((layout?.spans[n].position??0)<<6),0,0,0]);
  }
  const key=JSON.stringify(records);let firstRecord=sets.get(key);
  if(firstRecord===undefined){
   if(used+records.length>7)fail('more than seven span records');
   firstRecord=used;sets.set(key,used);
   for(const record of records){Buffer.from(record).copy(bytes,ISLAND_SPANS_OFFSET+used*ISLAND_RECORD_BYTES);used++;}
  }
  bytes[ISLAND_DESCRIPTORS_OFFSET+index*2]=firstRecord*ISLAND_RECORD_BYTES;bytes[ISLAND_DESCRIPTORS_OFFSET+1+index*2]=records.length;
 }
 bytes[2]=used;
 return bytes;
}
