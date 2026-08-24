import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { parseCitations, parseReferences, analyzeDoc } from "../core.js";

describe("parseCitations", ()=>{
  it("[1]", ()=>{ const c=parseCitations("See [1]."); assert.deepEqual(c[0].nums,[1]); });
  it("[1,2]", ()=>{ const c=parseCitations("[1,2]"); assert.deepEqual(c[0].nums,[1,2]); });
  it("[1-3]", ()=>{ const c=parseCitations("[1-3]"); assert.deepEqual(c[0].nums,[1,2,3]); });
  it("(Author 2024)", ()=>{ const c=parseCitations("(Smith 2024)"); assert.equal(c[0].raw,"(Smith 2024)"); });
});

describe("parseReferences", ()=>{
  it("[1] style", ()=>{ const r=parseReferences("[1] Foo bar 2023.\n[2] Baz 2024."); assert.equal(r.length,2); assert.equal(r[0].num,1); });
  it("1. style", ()=>{ const r=parseReferences("1. Foo\n2. Bar"); assert.equal(r[0].num,1); });
});

describe("analyzeDoc", ()=>{
  it("coverage", ()=>{
    const doc="Climate change is accelerating due to carbon emissions [1]. The policy aims to cut emissions by 40% before 2030 which is a major target. Recent studies show significant funding gaps in the implementation [2]. The new plan lacks concrete details and has not been peer-reviewed yet.";
    const refs="[1] IPCC 2023.\n[2] Smith 2024.\n[3] Unused 2023.";
    const a=analyzeDoc(doc, refs);
    assert.equal(a.refs.length,3);
    assert.ok(a.uncited.length>=1); // policy sentence uncited
    assert.equal(a.unused.length,1); // [3]
    assert.ok(a.coverage>=0);
  });
  it("orphan", ()=>{
    const a=analyzeDoc("See [99].", "[1] Foo");
    assert.equal(a.orphans.length,1);
  });
});
