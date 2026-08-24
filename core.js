// core.js — CiteLens pure logic

export function splitSentences(text){
  if(!text||!text.trim()) return [];
  const re=/[^.!?؟\n]+[.!?؟]+|[^.!?؟\n]+$/g;
  return (text.match(re)||[text]).map(s=>s.trim()).filter(Boolean);
}

export function parseCitations(text){
  const res=[];
  // [1] [1,2] [1-3] [1, 2, 3]
  const re1=/\[(\d+(?:\s*[-,]\s*\d+)*)\]/g;
  let m;
  while((m=re1.exec(text))!=null){
    const inner=m[1];
    const nums=[];
    // split by comma
    const parts=inner.split(",").map(s=>s.trim()).filter(Boolean);
    for(const p of parts){
      if(p.includes("-")){
        const [a,b]=p.split("-").map(x=>parseInt(x.trim(),10));
        if(!isNaN(a)&&!isNaN(b)) for(let i=Math.min(a,b);i<=Math.max(a,b);i++) nums.push(i);
      } else {
        const n=parseInt(p,10); if(!isNaN(n)) nums.push(n);
      }
    }
    res.push({raw:m[0], nums, index:m.index});
  }
  // (Author 2024) or (Author et al., 2024)
  const re2=/\(([A-Za-z\u0600-\u06FF][\w\u0600-\u06FF\s]*?(?:et al\.?)?\s*,?\s*\d{4}[a-z]?)\)/g;
  while((m=re2.exec(text))!=null){
    res.push({raw:m[0], nums:[], authorYear:m[1], index:m.index});
  }
  // Sort by index
  res.sort((a,b)=>a.index-b.index);
  return res;
}

export function parseReferences(refText){
  // Try to split by numbered list: [1] or 1. or 1)
  const lines=refText.split(/\n+/).map(s=>s.trim()).filter(Boolean);
  const refs=[];
  let idx=0;
  // If lines look like "[1] ..." or "1. ..."
  for(const line of lines){
    let m=line.match(/^\[(\d+)\]\s*(.*)/);
    if(m){ refs.push({num:parseInt(m[1],10), text:m[2]}); continue; }
    m=line.match(/^(\d+)[\.\)]\s+(.*)/);
    if(m){ refs.push({num:parseInt(m[1],10), text:m[2]}); continue; }
    // fallback: treat each line as ref incrementally
    // Only if line looks like citation (contains year or doi)
    if(line.length>20) refs.push({num: ++idx + 1000, text:line}); // 1000+ for non-numbered
    // else skip
  }
  // If no numbered refs found but we pushed incremental, re-number
  if(refs.length && refs[0].num>1000){
    refs.forEach((r,i)=> r.num=i+1);
  }
  // If still empty and refText contains [n] style, try split by [n]
  if(!refs.length){
    const re=/\[(\d+)\]\s*([^\[]+)/g;
    let mm;
    while((mm=re.exec(refText))!=null) refs.push({num:parseInt(mm[1],10), text: mm[2].trim()});
  }
  return refs;
}

export function analyzeDoc(docText, refText){
  const sents=splitSentences(docText);
  const refs=parseReferences(refText);
  const refNums=new Set(refs.map(r=>r.num));
  const citedNums=new Set();
  const sentenceInfo=sents.map((sent, idx)=>{
    const cites=parseCitations(sent);
    const nums=cites.flatMap(c=>c.nums);
    nums.forEach(n=> citedNums.add(n));
    const hasCite=cites.length>0;
    // heuristic: claim sentences are longer than 40 chars and contain factual language (is/are/was/according)
    const isClaim = sent.length>40 && !/^\s*(introduction|conclusion|abstract)/i.test(sent);
    return {idx, sentence: sent, cites, nums, hasCite, isClaim};
  });
  // Uncited claims: isClaim true but no cite
  const uncited = sentenceInfo.filter(s=> s.isClaim && !s.hasCite);
  // Unused refs: in ref list but never cited
  const unused = refs.filter(r=> !citedNums.has(r.num));
  // Orphan citations: cite num not in ref list
  const orphans=[];
  for(const s of sentenceInfo){
    for(const n of s.nums) if(!refNums.has(n)) orphans.push({sentenceIdx: s.idx, num:n, sentence: s.sentence});
  }
  // Coverage
  const totalClaims = sentenceInfo.filter(s=> s.isClaim).length;
  const citedClaims = sentenceInfo.filter(s=> s.isClaim && s.hasCite).length;
  const coverage = totalClaims? Math.round(citedClaims/totalClaims*100):0;
  return {
    sentences: sentenceInfo,
    refs,
    citedNums: Array.from(citedNums).sort((a,b)=>a-b),
    uncited,
    unused,
    orphans,
    coverage,
    totalClaims,
    citedClaims
  };
}

export function summarizeAnalysis(a){
  return {totalClaims:a.totalClaims, citedClaims:a.citedClaims, coverage:a.coverage, uncited:a.uncited.length, unused:a.unused.length, orphans:a.orphans.length, refs:a.refs.length};
}
