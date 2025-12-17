/* Lumi • Three-Phase Decision App (Free)
   Local-only. No network calls. Uses localStorage.
*/
const KEY = "lumi_three_phase_case_v1";

function nowISO(){
  const d = new Date();
  const pad = (n)=> String(n).padStart(2,"0");
  return `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function loadCase(){
  try{
    const raw = localStorage.getItem(KEY);
    if(!raw) return {
      title:"", question:"", createdAt: nowISO(),
      phase1:{},
      phase2:{},
      phase3:{},
      notes:""
    };
    return JSON.parse(raw);
  }catch(e){
    return {
      title:"", question:"", createdAt: nowISO(),
      phase1:{},
      phase2:{},
      phase3:{},
      notes:""
    };
  }
}

export function saveCase(obj){
  localStorage.setItem(KEY, JSON.stringify(obj));
}

export function resetCase(){
  localStorage.removeItem(KEY);
}

export function clamp(n,min,max){ return Math.max(min, Math.min(max,n)); }

export function scoreFromAnswers(answers, weights){
  // answers: {key: number 0..4}, weights: {key: number}
  let totalW = 0, got = 0;
  for(const k of Object.keys(weights)){
    const w = weights[k];
    totalW += w;
    const v = Number(answers?.[k] ?? 0);
    got += clamp(v,0,4) * w;
  }
  // normalize to 0..100
  const max = totalW * 4;
  const pct = max ? Math.round((got / max) * 100) : 0;
  return {pct, totalW, got, max};
}

export function verdict(pct){
  if(pct >= 75) return {label:"推进", tone:"good", hint:"可继续推进，但记得留一手。"};
  if(pct >= 55) return {label:"可玩但要控风险", tone:"warn", hint:"能做，但要慢、要留退路。"};
  if(pct >= 35) return {label:"先别硬刚", tone:"warn", hint:"现在动容易受伤，先调整变量。"};
  return {label:"止损/换线", tone:"bad", hint:"这条线成本太高，建议换目标或撤。"};
}

export function toneColor(tone){
  if(tone==="good") return "var(--good)";
  if(tone==="bad") return "var(--bad)";
  return "var(--warn)";
}

export function setMeter(el, pct){
  const bar = el.querySelector("i");
  if(bar) bar.style.width = `${clamp(pct,0,100)}%`;
}

export function bindCommon(){
  // watermark footer
  const w = document.querySelector("[data-watermark]");
  if(w) w.textContent = "lumistudio2025";
}

export function copyText(text){
  return navigator.clipboard.writeText(text);
}

export function mdExport(caseObj){
  const p1 = caseObj.phase1 || {};
  const p2 = caseObj.phase2 || {};
  const p3 = caseObj.phase3 || {};
  const lines = [];
  lines.push(`# Lumi • 三部曲记录`);
  lines.push(`- 主题：${caseObj.title || "(未填)"}`);
  lines.push(`- 问题：${caseObj.question || "(未填)"}`);
  lines.push(`- 建档：${caseObj.createdAt || ""}`);
  lines.push(``);
  lines.push(`## 第一部曲：能不能玩（定局）`);
  for(const [k,v] of Object.entries(p1)){
    lines.push(`- ${k}: ${v}/4`);
  }
  lines.push(``);
  lines.push(`## 第二部曲：会怎么走（读象）`);
  for(const [k,v] of Object.entries(p2)){
    lines.push(`- ${k}: ${v}/4`);
  }
  lines.push(``);
  lines.push(`## 第三部曲：我现在怎么办（应事）`);
  for(const [k,v] of Object.entries(p3)){
    lines.push(`- ${k}: ${v}`);
  }
  lines.push(``);
  if(caseObj.notes){
    lines.push(`## 备注`);
    lines.push(caseObj.notes);
  }
  return lines.join("\n");
}
