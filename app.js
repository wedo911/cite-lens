import { analyzeDoc, summarizeAnalysis } from "./core.js";

const I18N={
  en:{ subtitle:'Paste your <b>document</b> + <b>references</b> → find <b>uncited claims</b> & <b>unused refs</b>. 100% local, private.', privacy:'Privacy: all parsing in browser. No upload. Supports [1] [1,2] [1-3] and (Author 2024).', labelDoc:'Document', labelRef:'References', howTitle:'How it works', run:'Check coverage',
    doc:`Climate change is accelerating due to carbon emissions [1]. The policy aims to cut emissions by 40% before 2030. Recent studies show funding gaps [2]. The new plan lacks details and has not been peer-reviewed.`,
    ref:`[1] IPCC. Climate Change 2023. Synthesis Report.\n[2] Smith et al. Funding gaps in climate policy. Nature 2024.\n[3] Unused Reference That Is Never Cited. 2023.`
  },
  ar:{ subtitle:'الصق <b>المستند</b> + <b>المراجع</b> ← اكتشف <b>الادعاءات بلا استشهاد</b> و <b>المراجع غير المستخدمة</b>. محلي 100%.', privacy:'الخصوصية: كل التحليل في المتصفح. بلا رفع. يدعم [1] و (مؤلف 2024).', labelDoc:'المستند', labelRef:'المراجع', howTitle:'كيف يعمل', run:'تحقق من التغطية',
    doc:`يتسارع تغير المناخ بسبب انبعاثات الكربون [1]. تهدف السياسة إلى خفض الانبعاثات بنسبة 40% قبل 2030. دراسات حديثة تظهر فجوات تمويل [2]. الخطة الجديدة تفتقر إلى التفاصيل ولم تُراجع من الأقران.`,
    ref:`[1] IPCC. تقرير تغير المناخ 2023.\n[2] سميث وآخرون. فجوات تمويل سياسة المناخ. 2024.\n[3] مرجع غير مستخدم أبداً. 2023.`
  }
};

const $=s=>document.querySelector(s);
const taDoc=$("#taDoc"), taRef=$("#taRef"), statsEl=$("#stats"), outEl=$("#out"), langSel=$("#langSel");

function setLang(l){
  const t=I18N[l]||I18N.en;
  $("#subtitle").innerHTML=t.subtitle; $("#privacyNote").textContent=t.privacy; $("#labelDoc").textContent=t.labelDoc; $("#labelRef").textContent=t.labelRef; $("#howTitle").textContent=t.howTitle; $("#runBtn").textContent=t.run;
  document.documentElement.lang=l; document.documentElement.dir=l==="ar"?"rtl":"ltr";
  taDoc.classList.toggle("arabic", l==="ar"); taRef.classList.toggle("arabic", l==="ar");
  localStorage.setItem("ci_lang", l);
}
langSel.addEventListener("change", e=> setLang(e.target.value));
setLang(localStorage.getItem("ci_lang")||"en"); langSel.value=localStorage.getItem("ci_lang")||"en";

function counts(){
  $("#countDoc").textContent=`${taDoc.value.length} chars`;
  $("#countRef").textContent=`${taRef.value.length} chars`;
}
taDoc.addEventListener("input", counts); taRef.addEventListener("input", counts);
if("serviceWorker" in navigator) navigator.serviceWorker.register("./sw.js").catch(()=>{});

let lastAnalysis=null;
function run(){
  const doc=taDoc.value, ref=taRef.value;
  if(!doc.trim() || !ref.trim()){ alert(langSel.value==="ar"?"الصق المستند والمراجع":"Paste doc and refs"); return; }
  const a=analyzeDoc(doc, ref);
  lastAnalysis=a;
  const sum=summarizeAnalysis(a);
  statsEl.textContent=`coverage ${sum.coverage}% · ${sum.citedClaims}/${sum.totalClaims} claims · uncited ${sum.uncited} · unused ${sum.unused} · orphans ${sum.orphans}`;
  outEl.style.display="flex"; outEl.innerHTML="";
  // stats cards
  const grid=document.createElement("div"); grid.className="grid2";
  grid.innerHTML=`<div class="stat"><span class="k">Coverage</span><b>${sum.coverage}%</b><span class="k">${sum.citedClaims}/${sum.totalClaims} claims cited</span></div><div class="stat"><span class="k">Refs</span><b>${a.refs.length}</b><span class="k">unused ${sum.unused} · cited ${a.citedNums.join(", ")||"—"}</span></div>`;
  outEl.appendChild(grid);
  // uncited
  if(a.uncited.length){
    const card=document.createElement("div"); card.className="card";
    card.innerHTML=`<b>Uncited claims (${a.uncited.length})</b><div class="k">Sentences >40 chars without citations — consider adding sources.</div>`;
    for(const u of a.uncited){
      const d=document.createElement("div"); d.className="item warn"; d.style.marginTop="8px";
      d.innerHTML=`<div class="k">#${u.idx+1}</div><div style="white-space:pre-wrap">${u.sentence}</div>`;
      if(/[\u0600-\u06FF]/.test(u.sentence)) d.classList.add("arabic");
      card.appendChild(d);
    }
    outEl.appendChild(card);
  } else {
    const card=document.createElement("div"); card.className="card"; card.innerHTML=`<b>Uncited claims: none ✅</b>`; outEl.appendChild(card);
  }
  // unused
  if(a.unused.length){
    const card=document.createElement("div"); card.className="card";
    card.innerHTML=`<b>Unused references (${a.unused.length})</b><div class="k">In ref list but never cited.</div>`;
    for(const u of a.unused){
      const d=document.createElement("div"); d.className="item bad"; d.style.marginTop="8px";
      d.innerHTML=`<div class="k">[${u.num}]</div><div style="white-space:pre-wrap">${u.text}</div>`;
      card.appendChild(d);
    }
    outEl.appendChild(card);
  }
  // orphans
  if(a.orphans.length){
    const card=document.createElement("div"); card.className="card";
    card.innerHTML=`<b>Orphan citations (${a.orphans.length})</b><div class="k">[n] cited but not in ref list.</div>`;
    for(const o of a.orphans){
      const d=document.createElement("div"); d.className="item bad"; d.style.marginTop="8px";
      d.innerHTML=`<div class="k">[${o.num}] in #${o.sentenceIdx+1}</div><div style="white-space:pre-wrap">${o.sentence}</div>`;
      card.appendChild(d);
    }
    outEl.appendChild(card);
  }
  // per-sentence overview
  const card=document.createElement("div"); card.className="card";
  card.innerHTML=`<b>Per-sentence</b>`;
  for(const s of a.sentences){
    const col=s.hasCite? "good": (s.isClaim? "warn":"");
    const d=document.createElement("div"); d.className="item "+col; d.style.marginTop="8px";
    const cites=s.cites.map(c=>c.raw).join(", ")||"—";
    d.innerHTML=`<div class="k">#${s.idx+1} · cites: ${cites} ${s.isClaim?"· claim":""}</div><div style="white-space:pre-wrap">${s.sentence}</div>`;
    if(/[\u0600-\u06FF]/.test(s.sentence)) d.classList.add("arabic");
    card.appendChild(d);
  }
  outEl.appendChild(card);
}

$("#runBtn").addEventListener("click", run);
$("#clearBtn").addEventListener("click", ()=>{ taDoc.value=""; taRef.value=""; counts(); outEl.style.display="none"; statsEl.textContent="—"; });
$("#exDocBtn").addEventListener("click", ()=>{ const t=I18N[langSel.value]||I18N.en; taDoc.value=t.doc; counts(); });
$("#exRefBtn").addEventListener("click", ()=>{ const t=I18N[langSel.value]||I18N.en; taRef.value=t.ref; counts(); });
$("#exportJsonBtn").addEventListener("click", ()=>{
  if(!lastAnalysis){ alert("Run first"); return; }
  const blob=new Blob([JSON.stringify(lastAnalysis,null,2)],{type:"application/json"});
  const a=document.createElement("a"); a.href=URL.createObjectURL(blob); a.download="cite-lens.json"; a.click(); URL.revokeObjectURL(a.href);
});
$("#exportMdBtn").addEventListener("click", ()=>{
  if(!lastAnalysis){ alert("Run first"); return; }
  let md=`# CiteLens report\n\nCoverage: ${lastAnalysis.coverage||0}%\n\n## Uncited\n`;
  for(const u of lastAnalysis.uncited) md+=`- #${u.idx+1}: ${u.sentence}\n`;
  md+=`\n## Unused refs\n`;
  for(const r of lastAnalysis.unused) md+=`- [${r.num}] ${r.text}\n`;
  const blob=new Blob([md],{type:"text/markdown"});
  const a=document.createElement("a"); a.href=URL.createObjectURL(blob); a.download="cite-lens.md"; a.click(); URL.revokeObjectURL(a.href);
});
counts();
