import { test } from "node:test";
import assert from "node:assert/strict";
import { compileWithDetails } from "rics";
import { translateAnimations } from "../bin/animations.js";

const keys = "@keyframes lift { 40% { transform: translateY(-0.1em); opacity: .7; } }";
test("retains CSS and adds a single idempotent binding that compiles in RICS",()=>{
 const source = keys + ".blyrics--word { animation: 400ms linear lift; }";
 const out = translateAnimations(source,[],[]);
 assert.ok(out.startsWith(source));
 assert.ok(out.includes("--blyrics-syllable-animation: lift 400ms;"));
 assert.equal(translateAnimations(out,[],[]),out);
 assert.deepEqual(compileWithDetails(out).errors,[]);
});
test("flags ambiguous, scoped and unsupported animation CSS without rewriting",()=>{
 for (const source of [keys+".blyrics--letter:hover {animation: lift 2s}", keys+".blyrics--word { animation: lift 1s infinite; }",keys.replace("translateY","rotate")+".blyrics--line {animation-name: lift}",keys+".blyrics--word {animation-name: lift;animation-duration:1s;}"]){
 const flags=[];
 assert.equal(translateAnimations(source,[],flags),source);
 assert.ok(flags.length);
 }
});

test("migrating the same file twice preserves the original and adds just one binding", async () => {
  const {mkdtemp,writeFile,readFile,rm}=await import("node:fs/promises");
  const {execFileSync}=await import("node:child_process");
  const {tmpdir}=await import("node:os");
  const {join}=await import("node:path");
  const dir=await mkdtemp(join(tmpdir(),"bl-keyframes-"));
  try {
    const file=join(dir,"style.rics");
    const source=keys+".blyrics-word-group {animation-name:lift}";
    await writeFile(file,source);
    const run=(...args)=>execFileSync(process.execPath,["bin/cli.js","migrate",dir,...args]);
    run();
    assert.equal(await readFile(file,"utf8"),source);
    run("--write");
    run("--write");
    assert.equal((await readFile(file,"utf8")).split("--blyrics-word-animation: lift;").length,2);
  } finally {
    await rm(dir,{recursive:true,force:true});
  }
});
