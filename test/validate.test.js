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
