import { loadCase, saveCase, scoreFromAnswers, verdict, setMeter, bindCommon, copyText, mdExport, toneColor } from "./app.js";

export function setupHome(){
  bindCommon();
  const c = loadCase();
  const elTitle = document.querySelector("#caseTitle");
  const elQ = document.querySelector("#caseQuestion");
  const elCreated = document.querySelector("#caseCreatedAt");
  if(elTitle) elTitle.value = c.title || "";
  if(elQ) elQ.value = c.question || "";
  if(elCreated) elCreated.textContent = c.createdAt || "";

  const saveBtn = document.querySelector("#saveCase");
  saveBtn?.addEventListener("click", ()=>{
    const cur = loadCase();
    cur.title = elTitle?.value?.trim() || "";
    cur.question = elQ?.value?.trim() || "";
    if(!cur.createdAt) cur.createdAt = new Date().toISOString();
    saveCase(cur);
    toast("已保存");
  });

  const resetBtn = document.querySelector("#resetCase");
  resetBtn?.addEventListener("click", ()=>{
    localStorage.removeItem("lumi_three_phase_case_v1");
    location.reload();
  });

  const exportBtn = document.querySelector("#exportMD");
  exportBtn?.addEventListener("click", async ()=>{
    const cur = loadCase();
    const md = mdExport(cur);
    try{
      await copyText(md);
      toast("已复制（Markdown）");
    }catch(e){
      toast("复制失败：浏览器不支持");
    }
  });

  // show snapshot
  const snap = document.querySelector("#snapshot");
  if(snap){
    const p1 = Object.keys(c.phase1||{}).length;
    const p2 = Object.keys(c.phase2||{}).length;
    const p3 = Object.keys(c.phase3||{}).length;
    snap.textContent = `进度：①${p1}项  ②${p2}项  ③${p3}项`;
  }
}

export function setupPhase(phaseNum, questions, weights, storageKey){
  bindCommon();
  const c = loadCase();
  const store = c[storageKey] || {};
  const wrap = document.querySelector("#qWrap");
  if(!wrap) return;

  wrap.innerHTML = questions.map(q => {
    const v = Number(store[q.key] ?? 0);
    return `
      <div class="card" style="margin-bottom:12px">
        <div class="hd">
          <div class="k">${escapeHtml(q.title)}</div>
          <span class="badge">0..4</span>
        </div>
        <div class="bd">
          <div class="small">${escapeHtml(q.help)}</div>
          <div class="row cols2" style="margin-top:10px">
            <div>
              <label>评分</label>
              <select data-q="${escapeAttr(q.key)}">
                ${[0,1,2,3,4].map(n => `<option value="${n}" ${n===v?"selected":""}>${n}</option>`).join("")}
              </select>
            </div>
            <div>
              <label>快速解释</label>
              <div class="notice">${escapeHtml(q.scale[v] || "")}</div>
            </div>
          </div>
        </div>
      </div>
    `;
  }).join("");

  // live update explain when select changes
  wrap.querySelectorAll("select[data-q]").forEach(sel=>{
    sel.addEventListener("change", ()=>{
      const key = sel.getAttribute("data-q");
      const val = Number(sel.value);
      const card = sel.closest(".card");
      const note = card?.querySelector(".notice");
      const q = questions.find(x=>x.key===key);
      if(note && q) note.textContent = q.scale[val] || "";
      saveAll();
      renderScore();
    });
  });

  const saveBtn = document.querySelector("#savePhase");
  saveBtn?.addEventListener("click", ()=>{
    saveAll();
    toast("已保存");
  });

  const copyBtn = document.querySelector("#copyPhase");
  copyBtn?.addEventListener("click", async ()=>{
    saveAll();
    const cur = loadCase();
    const md = mdExport(cur);
    try{ await copyText(md); toast("已复制（全记录）"); }catch(e){ toast("复制失败"); }
  });

  function saveAll(){
    const cur = loadCase();
    cur[storageKey] = cur[storageKey] || {};
    wrap.querySelectorAll("select[data-q]").forEach(sel=>{
      const key = sel.getAttribute("data-q");
      cur[storageKey][key] = Number(sel.value);
    });
    saveCase(cur);
  }

  function renderScore(){
    const cur = loadCase();
    const s = scoreFromAnswers(cur[storageKey]||{}, weights);
    const v = verdict(s.pct);
    const meter = document.querySelector(".meter");
    if(meter) setMeter(meter, s.pct);
    const pctEl = document.querySelector("#pct");
    const labEl = document.querySelector("#lab");
    const hintEl = document.querySelector("#hint");
    if(pctEl) pctEl.textContent = `${s.pct}%`;
    if(labEl) labEl.textContent = v.label;
    if(hintEl){
      hintEl.textContent = v.hint;
      hintEl.style.borderColor = toneColor(v.tone);
    }
  }

  renderScore();
}

export function setupPhase3(){
  bindCommon();
  const c = loadCase();
  const p3 = c.phase3 || {};
  const els = {
    action: document.querySelector("#p3_action"),
    pace: document.querySelector("#p3_pace"),
    guardrail: document.querySelector("#p3_guardrail"),
    stopline: document.querySelector("#p3_stopline"),
    notes: document.querySelector("#notes")
  };
  if(els.action) els.action.value = p3["行动建议"] || "";
  if(els.pace) els.pace.value = p3["节奏"] || "";
  if(els.guardrail) els.guardrail.value = p3["护栏"] || "";
  if(els.stopline) els.stopline.value = p3["止损线"] || "";
  if(els.notes) els.notes.value = c.notes || "";

  const saveBtn = document.querySelector("#saveP3");
  saveBtn?.addEventListener("click", ()=>{
    const cur = loadCase();
    cur.phase3 = cur.phase3 || {};
    cur.phase3["行动建议"] = els.action?.value?.trim() || "";
    cur.phase3["节奏"] = els.pace?.value?.trim() || "";
    cur.phase3["护栏"] = els.guardrail?.value?.trim() || "";
    cur.phase3["止损线"] = els.stopline?.value?.trim() || "";
    cur.notes = els.notes?.value || "";
    saveCase(cur);
    toast("已保存");
  });

  const exportBtn = document.querySelector("#exportMD2");
  exportBtn?.addEventListener("click", async ()=>{
    const cur = loadCase();
    const md = mdExport(cur);
    try{ await copyText(md); toast("已复制（Markdown）"); }catch(e){ toast("复制失败"); }
  });
}

function escapeHtml(s){
  return String(s||"").replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;");
}
function escapeAttr(s){
  return escapeHtml(s).replaceAll("'","&#39;");
}

function toast(msg){
  let t = document.querySelector("#toast");
  if(!t){
    t = document.createElement("div");
    t.id = "toast";
    t.style.position="fixed";
    t.style.left="50%";
    t.style.bottom="20px";
    t.style.transform="translateX(-50%)";
    t.style.padding="10px 12px";
    t.style.borderRadius="14px";
    t.style.border="1px solid rgba(175,198,255,.30)";
    t.style.background="rgba(0,0,0,.45)";
    t.style.backdropFilter="blur(8px)";
    t.style.color="var(--text)";
    t.style.zIndex="9999";
    t.style.fontWeight="700";
    document.body.appendChild(t);
  }
  t.textContent = msg;
  t.style.opacity="1";
  clearTimeout(window.__toastTimer);
  window.__toastTimer = setTimeout(()=>{ t.style.opacity="0"; }, 1800);
}
