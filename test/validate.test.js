import assert from "node:assert/strict";
import test from "node:test";
import { validateRics } from "../bin/validate.js";
import { marker } from "../bin/migrate.js";

test("the migration marker cannot hide errors in either language", () => {
  const source = [marker, "@lyrics {", "  line { bogus: 3; }", "}", ".after {"].join("\r\n");
  const { errors } = validateRics(source);
  assert.equal(errors.length, 2);
  assert.match(errors[0], /LY002: .*bogus.*line 3, column 10/);
  assert.match(errors[1], /Unclosed block.*line 5, column 8/);
});

test("unmarked blocks preserve host scope, comments, strings and UTF-16 columns", () => {
  const tail = '@lyrics { credits { label: "😀}"; } /* } */ } .a {color:$missing;}';
  const source = [
    '$ink: red; /* @lyrics { */',
    '@lyrics { line { color: $ink; } // }',
    '} .before {color:$ink;}',
    tail,
  ].join("\n");
  const { errors, warnings } = validateRics(source);
  assert.deepEqual(errors, []);
  assert.deepEqual(warnings, [
    `style.rics: Undefined variable: $missing (line 4, column ${tail.indexOf("$") + 1})`,
  ]);
});

test("motion conflicts stay warnings at the source position", () => {
  const { errors, warnings } = validateRics(`@lyrics {
  @keyframes a {to {opacity: 1;}}
  letter {animation: a, a;}
}`);
  assert.deepEqual(errors, []);
  assert.equal(warnings.length, 1);
  assert.match(warnings[0], /LY009: Overlapping opacity.*line 2, column 30/);
});

test("host warnings survive a malformed nested block", () => {
  const { errors, warnings } = validateRics("@lyrics { line { color: red; opacity: 1:2; } }\n.a { color: $bad; }");
  assert.match(errors[0], /LY001: .*line 1/);
  assert.match(warnings[0], /\$bad .*line 2, column 13/);
});

test("syntax recovery never drops an extra brace or unclosed string", () => {
  for (const suffix of ["}", '"unfinished']) {
    const { errors } = validateRics(`@lyrics {}\n${suffix}`);
    assert.match(errors[0], /line 2, column 1/);
  }
});

test("migrate and validate share the compiler's seconds fixes", async () => {
  const { migrateSource } = await import("../bin/migrate.js");
  const host = 'a { content: "🎵 early-seconds: 0.67"; }\r\n';
  const source = host + "@lyrics { scroll { early-seconds: 0.67; } panel { lyric-ending-threshold-s: 0; } }";
  assert.match(validateRics(source).errors[0], /early: 670ms/);
  const { output } = migrateSource(source);
  assert.equal(output, host + "@lyrics { scroll { early: 670ms; } panel { lyric-ending-threshold: 0ms; } }");
  assert.equal(migrateSource(output).output, output);
  assert.deepEqual(validateRics(output).errors, []);
  assert.match(migrateSource("/* blyrics-early-scroll-consider-s = 0.67; */").block, /early: 670ms/);
});

test("old bare zero wobble used the one-second fallback only in legacy themes", async () => {
  const { migrateSource } = await import("../bin/migrate.js");
  const source = "@lyrics { scroll { early-seconds: 0.67; } word { wobble-duration: 0; } }";
  const modern = source.replace("early-seconds: 0.67", "early: 670ms");
  assert.equal(migrateSource(source).output, modern.replace("duration: 0", "duration: 1000ms"));
  assert.equal(migrateSource(modern).output, modern);
});

test("migrate converts all six second-based settings in one pass", async () => {
  const { migrateSource } = await import("../bin/migrate.js");
  const source = `@lyrics {
  scroll { early-seconds: 0.67; }
  panel {
    passive-scroll-seconds-per-line: 3;
    passive-scroll-bottom-pause-s: 1.5;
    passive-scroll-top-pause-s: 0;
    passive-scroll-reset-duration-s: 0.25;
    lyric-ending-threshold-s: 2;
  }
}`;
  const { output } = migrateSource(source);
  assert.equal(output, `@lyrics {
  scroll { early: 670ms; }
  panel {
    passive-scroll-line-duration: 3000ms;
    passive-scroll-bottom-pause: 1500ms;
    passive-scroll-top-pause: 0ms;
    passive-scroll-reset-duration: 250ms;
    lyric-ending-threshold: 2000ms;
  }
}`);
  assert.deepEqual(validateRics(output).errors, []);
  assert.equal(migrateSource(output).output, output);
});
