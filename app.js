const $=s=>document.querySelector(s),esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const FL=[['nameBn','Name (Bangla)','নাম (বাংলা)'],['nameEn','Name (English)','নাম (ইংরেজি)'],['nid','NID number','এনআইডি নম্বর'],['brn','Birth reg. number','জন্মনিবন্ধন নম্বর'],['dob','Date of birth','জন্ম তারিখ'],['father','Father','পিতা'],['mother','Mother','মাতা'],['spouse','Spouse','স্বামী/স্ত্রী'],['gender','Gender','লিঙ্গ'],['address','Address','ঠিকানা']];
const T={dash:['Dashboard','ড্যাশবোর্ড'],newhh:['New Household','নতুন খানা'],scan:['Scanner','স্ক্যানার'],mem:['Members','সদস্য'],ver:['Verification','যাচাই'],exp:['Export','এক্সপোর্ট'],set:['Settings','সেটিংস']};
const P={dash:'M3 3h7v9H3zM14 3h7v5h-7zM14 12h7v9h-7zM3 16h7v5H3z',newhh:'M3 11l9-8 9 8M5 10v10h14V10M10 20v-6h4v6',scan:'M4 7h3l2-3h6l2 3h3v13H4zM12 17a4 4 0 1 0 0-8 4 4 0 0 0 0 8z',mem:'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM22 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8',ver:'M22 11.1V12a10 10 0 1 1-5.9-9.1M22 4L12 14l-3-3',exp:'M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3',set:'M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M1 14h6M9 8h6M17 16h6'};
const IC=Object.fromEntries(Object.entries(P).map(([k,d])=>[k,`<svg viewBox="0 0 24 24" width=22 height=22 fill=none stroke=currentColor stroke-width=2 stroke-linecap=round stroke-linejoin=round><path d="${d}"/></svg>`]));
const TY={nid_front:'NID front',nid_back:'NID back',birth_cert:'Birth certificate',unsupported:'Unsupported / unknown'};
const QW={blurry:'Blurry — retake sharper',dark:'Poor lighting',glare:'Glare on document',overlapping:'Documents overlap — spread them apart',cut_off:'Document cut off'};
const ST={verified:'Verified',review:'Needs review',unreadable:'Unreadable'};
let S={hh:[],cur:null,log:[]},key=null,local=0,view='dash',lang=0,mode='gemini',consent=0,busy='',n=0;
const cfg={model:'gemini-3.5-flash',auto:1,models:[],ref:new Date().toISOString().slice(0,10),order:FL.map(f=>f[0]),off:[],sep:'n'};
const id=()=>'i'+ ++n,cur=()=>S.hh.find(h=>h.id==S.cur),allD=()=>S.hh.flatMap(h=>h.docs),allM=()=>S.hh.flatMap(h=>h.mem),any=i=>allD().find(x=>x.id==i)||allM().find(x=>x.id==i);
const val=(o,k)=>(o.fields||o)[k],nz=s=>String(s||'').toLowerCase().replace(/[\s.,\-]/g,''),lg=t=>{S.log=[new Date().toLocaleTimeString()+' — '+t,...S.log].slice(0,30)};
const sel=(o,v)=>Object.entries(o).map(([k,l])=>`<option value=${k} ${k==v?'selected':''}>${l}</option>`).join('');
const hs=h=>h.mem.length&&h.mem.every(m=>m.status=='verified')?'verified':'review';
const nm=m=>esc(m.nameEn||m.nameBn||'(unnamed)'),dts=m=>[...new Set(allD().filter(d=>d.member==m.id).map(d=>TY[d.type]))];
const age=dob=>{if(!/^\d{4}-\d{2}-\d{2}$/.test(dob||'')||!cfg.ref)return null;const a=new Date(dob),b=new Date(cfg.ref);let y=b.getFullYear()-a.getFullYear();if(b.getMonth()<a.getMonth()||b.getMonth()==a.getMonth()&&b.getDate()<a.getDate())y--;return y<0?null:y};
function toast(m){const e=$('#toast');e.textContent=m;e.style.display='block';clearTimeout(toast.t);toast.t=setTimeout(()=>e.style.display='none',1500)}
async function cp(t){try{await navigator.clipboard.writeText(t)}catch{const a=document.createElement('textarea');a.value=t;document.body.append(a);a.select();document.execCommand('copy');a.remove()}toast('Copied ✓')}
/* ---------- Gemini ---------- */
const API='https://generativelanguage.googleapis.com/v1beta/';
async function gx(path,opt={},k=key){
 if(!navigator.onLine)throw Error('No internet connection. Reconnect and retry.');
 let r;try{r=await fetch(API+path,{...opt,headers:{'Content-Type':'application/json','x-goog-api-key':k}})}catch{throw Error('Network error — could not reach Google. Retry when online.')}
 if(!r.ok){let m='';try{m=(await r.json()).error.message}catch{}
  const er=Error(r.status==429?'Quota exceeded or rate-limited. Wait a minute or check your Gemini plan.':(r.status==400||r.status==403)&&/key|permission/i.test(m)?'Invalid, expired or restricted API key.':r.status==404?'This model is not available to your key. Choose another in Settings → Gemini model.':'Gemini error '+r.status+': '+m.slice(0,160));er.code=r.status;throw er}
 return r.json()}
const setMsg=(t,e)=>{const x=$('#am');x.textContent=t;x.className=e?'er':''};
async function connect(){const k=$('#k').value.trim();if(!k)return setMsg('Enter your API key.',1);setMsg('⏳ Validating…');
 try{const r=await gx('models?pageSize=1000',{},k);key=k;await pickModel(r);render()}catch(e){setMsg(e.message,1)}}
const PROMPT=`You read Bangladesh identity documents: NID cards (front/back, old and smart layouts) and birth registration certificates (Bangla or English). The image may contain several separate documents: find EVERY one and never merge them. Return JSON only: {"documents":[{"box_2d":[ymin,xmin,ymax,xmax] normalized 0-1000 around that document,"rotation":clockwise degrees (0/90/180/270) needed to make it upright,"type":"nid_front|nid_back|birth_cert|unsupported","quality":"good|blurry|dark|glare|overlapping|cut_off","fields":{"nameBn","nameEn","nid","brn","dob","father","mother","spouse","gender","address"},"confidence":{same keys, 0 to 1}}]}. Rules: copy text exactly as printed and keep Bangla spelling; never guess or invent: use null for anything missing or unreadable (confidence 0). Write ID numbers with ASCII digits only, digit for digit. dob as YYYY-MM-DD only if unambiguous, otherwise exactly as printed. gender only if printed on the document. Fill only fields that appear on that document.`;
async function pickModel(r){try{r=r||await gx('models?pageSize=1000');
 const L=(r.models||[]).filter(m=>(m.supportedGenerationMethods||[]).includes('generateContent')&&/^models\/gemini-\d.*flash/.test(m.name)&&!/image|tts|live|audio|embed|robotics|computer|native|exp|custom/.test(m.name)).map(m=>m.name.slice(7));
 const sc=n=>parseFloat(n.match(/gemini-(\d+(?:\.\d+)?)/)[1])*100-(/lite/.test(n)?30:0)-(/preview/.test(n)?5:0);
 L.sort((a,b)=>sc(b)-sc(a));cfg.models=L;if(L.length&&(cfg.auto||!L.includes(cfg.model)))cfg.model=L[0]}catch{}}
async function ai(src,t=1){try{return await ai0(src)}catch(e){if(e.code==404&&t){const m=cfg.model;cfg.auto=1;await pickModel();if(cfg.model!=m)return ai(src,0)}throw e}}
async function ai0(src){
 const r=await gx(`models/${cfg.model}:generateContent`,{method:'POST',body:JSON.stringify({contents:[{parts:[{text:PROMPT},{inline_data:{mime_type:'image/jpeg',data:src.split(',')[1]}}]}],generationConfig:{responseMimeType:'application/json'}})});
 const t=(r.candidates?.[0]?.content?.parts||[]).map(p=>p.text||'').join('');
 if(!t)throw Error('Gemini returned nothing (image may be blocked). Try a clearer photo.');
 let j;try{j=JSON.parse(t.replace(/```json|```/g,''))}catch{throw Error('Could not read Gemini response. Retry.')}
 return Array.isArray(j)?j:j.documents||[]}
/* ---------- Local OCR ---------- */
async function ocr(src){
 if(!window.Tesseract)await new Promise((o,e)=>{const s=document.createElement('script');s.src='https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js';s.onload=o;s.onerror=()=>e(Error('Could not load OCR engine (needs internet once).'));document.head.append(s)});
 return (await Tesseract.recognize(src,'ben+eng')).data.text}
const bd=s=>s.replace(/[০-৯]/g,c=>'০১২৩৪৫৬৭৮৯'.indexOf(c));
async function extract(src){
 if(mode=='gemini')return ai(src);
 const t=await ocr(src),u=bd(t),m=re=>((t.match(re)||[])[1]||'').trim()||null,g=u.match(/\b(\d{17}|\d{13}|\d{10})\b/),d=u.match(/\b\d{1,2}[ \/-](?:[A-Za-z]{3,9}|\d{1,2})[ \/-]\d{4}\b/);
 const type=/birth|জন্ম\s*নিবন্ধন/i.test(t)?'birth_cert':/national|জাতীয়|NID/i.test(t)?'nid_front':'unsupported',f={};
 if(g)f[type=='birth_cert'?'brn':'nid']=g[1];if(d)f.dob=d[0];
 f.nameEn=m(/\bName\s*[:：]\s*([A-Za-z][A-Za-z .'-]{2,})/i);f.nameBn=m(/নাম\s*[:：]\s*([^\n]+)/);
 f.father=m(/Father(?:'s Name)?\s*[:：]\s*([A-Za-z .'-]{3,})/i)||m(/পিতা\s*[:：]?\s*([^\n]+)/);f.mother=m(/Mother(?:'s Name)?\s*[:：]\s*([A-Za-z .'-]{3,})/i)||m(/মাতা\s*[:：]?\s*([^\n]+)/);
 return [{type,fields:f,confidence:Object.fromEntries(Object.keys(f).map(k=>[k,.3])),raw:t}]}
/* ---------- Images ---------- */
const load=src=>new Promise((o,e)=>{const i=new Image;i.onload=()=>o(i);i.onerror=()=>e(Error('Could not read image.'));i.src=src});
const rd=f=>new Promise(o=>{const r=new FileReader;r.onload=()=>o(r.result);r.readAsDataURL(f)});
function cv(img,sx,sy,sw,sh,max,rot=0){const sc=Math.min(1,max/Math.max(sw,sh)),w=Math.round(sw*sc),h=Math.round(sh*sc),c=document.createElement('canvas'),sw2=rot%180;c.width=sw2?h:w;c.height=sw2?w:h;const x=c.getContext('2d');x.translate(c.width/2,c.height/2);x.rotate(rot*Math.PI/180);x.drawImage(img,sx,sy,sw,sh,-w/2,-h/2,w,h);return c.toDataURL('image/jpeg',.88)}
const cl=f=>Object.fromEntries(FL.map(([k])=>{let v=f?.[k];v=v==null||String(v).trim()==''||v=='null'?null:String(v).trim();return[k,v]}));
const mk=(x,img)=>{const f=cl(x.fields);return{id:id(),type:x.type||'unsupported',img,fields:f,orig:{...f},conf:x.confidence||{},quality:x.quality,raw:x.raw,status:'review',member:null,rej:[]}};
function gate(){if(mode=='ocr')return 1;if(!key)return toast('Connect Gemini first');if(!consent)return toast('Tick the consent box first');return 1}
async function run(files){const h=cur();if(busy||!files.length)return;if(!h)return toast('Create or select a household first');if(!gate())return;
 let i=0;for(const f of files){busy=`Processing ${++i}/${files.length}…`;render();let sm='';
  try{const img=await load(await rd(f)),W=img.naturalWidth,H=img.naturalHeight;sm=cv(img,0,0,W,H,1800);const L=await extract(sm);
   if(!L.length)throw Error('No document detected. Retake with better light and the document fully in view.');
   L.forEach(x=>{let b=x.box_2d;if(!(b&&b.length==4&&b.every(Number.isFinite)))b=[0,0,1000,1000];
    const X=Math.max(0,b[1]/1000*W),Y=Math.max(0,b[0]/1000*H),w=Math.max(20,Math.min(W-X,(b[3]-b[1])/1000*W)),hh=Math.max(20,Math.min(H-Y,(b[2]-b[0])/1000*H));
    h.docs.push(mk(x,mode=='ocr'?sm:cv(img,X,Y,w,hh,1400,((+x.rotation||0)%360+360)%360)))});
   lg(`Household ${h.no}: ${L.length} document(s) scanned`)}
  catch(e){h.docs.push({id:id(),type:'failed',img:sm,err:e.message,fields:{},orig:{},conf:{},status:'review',member:null,rej:[]});lg(`Household ${h.no}: scan failed`)}}
 busy='';render()}
async function rep(d){if(busy||!gate())return;busy='Reprocessing…';render();
 try{const L=await extract(d.img);if(!L.length)throw Error('No document detected.');const x=L[0],f=cl(x.fields);
  Object.assign(d,{type:x.type||d.type,fields:f,orig:{...f},conf:x.confidence||{},quality:x.quality,raw:x.raw,err:null,status:'review'});
  if(L.length>1)toast('Several documents found — kept the first. Rescan the others separately.')}catch(e){d.err=e.message}
 busy='';render()}
/* ---------- Matching ---------- */
const dupOf=d=>!d.err&&allD().find(x=>x!==d&&!x.err&&x.type==d.type&&['nid','brn'].some(k=>d.fields[k]&&x.fields[k]&&nz(d.fields[k])==nz(x.fields[k])));
function sug(d,h){return h.mem.filter(m=>!d.rej.includes(m.id)).map(m=>{const r=[];
 [['nid','same NID number'],['brn','same birth reg. number'],['dob','same date of birth'],['nameEn','same English name'],['nameBn','same Bangla name'],['father','same father'],['mother','same mother']].forEach(([k,t])=>d.fields[k]&&m[k]&&nz(d.fields[k])==nz(m[k])&&r.push(t));
 return{m,r}}).filter(x=>x.r.length>=2&&x.r.some(t=>/NID|birth reg|date|name/.test(t)))}
function assign(did,mid){const d=any(did),m=any(mid);d.member=mid||null;if(m){FL.forEach(([k])=>{if(!m[k]&&d.fields[k])m[k]=d.fields[k]});lg('Document attached to a member')}}
/* ---------- Views ---------- */
const noh=()=>'<div class=card>Select or create a household first (Dashboard → Open, or New Household).</div>';
const vAuth=()=>`<div class=card><h2>Connect Gemini</h2><p>Enter your own Gemini API key (BYOK). It is kept in this tab's memory only — never saved, never logged — and erased on reload or logout. Anyone who can inspect this browser or network could see it, so use a restricted key (HTTP-referrer and API restrictions) on a paid tier for citizen data.</p><label>Gemini API key</label><div class=row><input id=k type=password autocomplete=off style=flex:1><button data-a=tog>👁</button></div><p id=am></p><div class=row><button class=p data-a=connect>Connect Gemini</button><button data-a=local>Use Local OCR only (no key)</button></div></div>`;
function vDash(){const D=allD(),M=allM(),ok=D.filter(d=>!d.err),
 st=[['Households',S.hh.length],['Members',M.length],['Documents scanned',ok.length],['Awaiting verification',ok.filter(d=>d.status!='verified').length],['Verified profiles',M.filter(m=>m.status=='verified').length],['Failed scans',D.length-ok.length]];
 return `${S.hh.length?'':'<div class="card hero"><h2>Welcome 👋</h2><p>Scan NID cards and birth certificates, organise them by household, and copy the details into the census portal with a tap.</p><br><button data-a=nav data-v=newhh>Start first household</button></div>'}<div class=g>${st.map(([l,v])=>`<div class=card><div class=n>${v}</div>${l}</div>`).join('')}</div><div class=card style=margin-top:12px><h3>Households</h3>${S.hh.map(h=>`<div class=row><b style=flex:1>${esc(h.no)} · ${esc(h.head)||'—'} · ${h.mem.length} members</b><span class="b ${hs(h)=='verified'?'ok':'wr'}">${ST[hs(h)]}</span><button data-a=open data-id=${h.id}>Open</button></div>`).join('')||'No households yet.'}</div><div class=card><h3>Recent activity</h3>${S.log.slice(0,8).map(l=>`<div>${esc(l)}</div>`).join('')||'None yet.'}</div>`}
const vNew=()=>`<div class=card><h2>New household</h2><label>Household number</label><input id=hn value="H-${String(S.hh.length+1).padStart(3,'0')}"><label>Household head name</label><input id=hh><label>Address</label><input id=ha><br><br><button class=p data-a=mkhh>Create household</button><p>Who belongs to the household is your decision under the census rules — nothing is assumed.</p></div>${S.hh.map(h=>`<div class="card row"><b style=flex:1>${esc(h.no)} · ${esc(h.head)||'—'}</b><button data-a=open data-id=${h.id}>Open</button><button class=d data-a=delhh data-id=${h.id}>Delete</button></div>`).join('')}`;
const acts=d=>`<button data-a=rot data-id=${d.id}>⟳</button><button data-a=rep data-id=${d.id}>↻ Reprocess</button><button class=d data-a=rm data-id=${d.id}>🗑</button>`;
function vScan(){const h=cur();
 return `<div class=steps><span class="${h?'on':''}">1 Household</span><span class=on>2 Scan</span><span>3 Verify</span><span>4 Export</span></div><div class=card><h2>Scanner</h2><label>Household</label><select id=hsel><option value="">— choose —</option>${S.hh.map(x=>`<option value=${x.id} ${x.id==S.cur?'selected':''}>${esc(x.no)} · ${esc(x.head)}</option>`).join('')}</select>
 <div class=opts><label class=opt><input type=radio name=mode value=gemini ${mode=='gemini'?'checked':''}><b>Gemini AI</b><small>Images are sent to Google · finds several documents per photo · best accuracy</small></label><label class=opt><input type=radio name=mode value=ocr ${mode=='ocr'?'checked':''}><b>Local OCR</b><small>Stays on this device · one document per photo · weak on Bangla</small></label></div>
 ${mode=='gemini'?`<label class=consent><input type=checkbox id=cons ${consent?'checked':''}>I consent to sending these document images to Google's Gemini API.</label>`:''}<br>
 <div class=acts2><button class=p data-a=cam>📷 Take photo</button><button data-a=up>🖼 Upload photos</button></div><input id=cam type=file accept="image/*" capture=environment hidden><input id=up type=file accept="image/*" multiple hidden></div>
 ${h?h.docs.map(d=>`<div class="card row"><img src="${d.img}" style="width:84px;height:64px;object-fit:cover;border-radius:6px"><div style=flex:1><b>${TY[d.type]||'Failed scan'}</b><br>${d.err?`<span class=er>${esc(d.err)}</span>`:ST[d.status]}</div>${acts(d)}</div>`).join(''):noh()}`}
const ff=o=>'<div class=fg>'+FL.map(([k,en,bn])=>{const dd=!!o.fields,v=val(o,k)??'',c=dd?o.conf[k]:null,low=dd&&!o.err&&(v===''||c<.7),a=`data-id=${o.id} data-k=${k}`;
 return `<div class=fld><div><label>${lang?bn:en}${c!=null?` <span class=b>${Math.round(c*100)}%</span>`:''}</label><input class="${low?'low':''}" value="${esc(v)}" ${a}></div><button data-a=cf ${a}>📋</button><button data-a=cl ${a}>✖</button></div>`}).join('')+'</div>';
function card(d,h){const m=h.mem.find(x=>x.id==d.member),s=m?[]:sug(d,h),dp=dupOf(d),c=m?FL.filter(([k])=>m[k]&&d.fields[k]&&nz(m[k])!=nz(d.fields[k])):[];
 return `<div class="card dc"><img class=t src="${d.img}"><div class=row style=margin:6px><span class=b>${TY[d.type]||'Failed scan'}</span>${d.quality&&d.quality!='good'?`<span class="b wr">${QW[d.quality]||esc(d.quality)}</span>`:''}${dp?'<span class="b er">Possible duplicate document</span>':''}${d.type=='unsupported'?'<span class="b er">Unsupported document</span>':''}</div>
 ${d.err?`<p class=er>⚠ ${esc(d.err)}</p>`:''}${d.raw?`<details><summary>OCR text</summary><pre style="white-space:pre-wrap">${esc(d.raw)}</pre></details>`:''}
 ${s.map(x=>`<p>🔗 Possible match: <b>${nm(x.m)}</b> (${x.r.join(', ')}) <button data-a=sok data-id=${d.id} data-m=${x.m.id}>Confirm</button><button data-a=sno data-id=${d.id} data-m=${x.m.id}>Reject</button></p>`).join('')}
 ${c.length?`<p class=er>⚠ Conflicts with member: ${c.map(([k])=>`${k}: “${esc(m[k])}” vs “${esc(d.fields[k])}”`).join('; ')}</p>`:''}
 <label>Belongs to member</label><div class=row><select data-asg=${d.id} style=flex:1><option value="">— not assigned —</option>${h.mem.map((x,i)=>`<option value=${x.id} ${x.id==d.member?'selected':''}>${i+1}. ${nm(x)}</option>`).join('')}</select>${m?'':`<button data-a=mkm data-id=${d.id}>＋ New member from this</button>`}</div>
 ${d.err?'':ff(d)}<label>Status (never auto-verified)</label><select data-k=status data-id=${d.id}>${sel(ST,d.status)}</select>
 <div class=row style=margin-top:8px><button data-a=ca data-id=${d.id}>📋 Copy all</button><button data-a=rst data-id=${d.id}>Restore AI values</button>${acts(d)}</div></div>`}
const vVer=()=>{const h=cur();return h?h.docs.map(d=>card(d,h)).join('')||'<div class=card>No documents yet — use the Scanner.</div>':noh()};
function vMem(){const h=cur();if(!h)return noh();
 return `<div class=row><h2 style=flex:1>Household ${esc(h.no)} — ${h.mem.length} members</h2><button class=p data-a=addm>＋ Add member</button></div><datalist id=rel>${['Head','Wife','Husband','Son','Daughter','Father','Mother','Brother','Sister','Other relative'].map(r=>`<option>${r}`).join('')}</datalist>`+h.mem.map((m,i)=>`<div class=card><div class=row><b>${i+1}.</b><span class="b ${m.status=='verified'?'ok':'wr'}">${ST[m.status]}</span>${age(m.dob)!=null?`<span class=b>Age ${age(m.dob)}</span>`:''}<span class=b>${dts(m).join(', ')||'no documents'}</span><span style=flex:1></span><button data-a=mv data-id=${m.id} data-dir=-1>↑</button><button data-a=mv data-id=${m.id} data-dir=1>↓</button></div>${ff(m)}<label>Relationship with household head</label><input list=rel value="${esc(m.relation)}" data-id=${m.id} data-k=relation><label>Verification status</label><select data-id=${m.id} data-k=status>${sel(ST,m.status)}</select><div class=row style=margin-top:8px><button data-a=ca data-id=${m.id}>📋 Copy all</button><button class=d data-a=rmm data-id=${m.id}>Remove</button></div></div>`).join('')}
const vExp=()=>`<div class=card><h2>Export</h2><label>What to export</label><select id=sc><option value=hh>Current household</option><option value=all>All households</option>${allM().map(m=>`<option value=${m.id}>Member: ${nm(m)}</option>`).join('')}</select><label><input type=checkbox id=vo checked>Verified members only</label><p>Document images are never exported. Bangla text is preserved (UTF-8).</p><div class=row><button class=p data-a=exp data-f=xl>Excel CSV</button><button data-a=exp data-f=csv>CSV</button><button data-a=exp data-f=json>JSON</button></div></div>`;
function exp(f){const sc=$('#sc').value,vo=$('#vo').checked,H=sc=='all'?S.hh:sc=='hh'?S.hh.filter(h=>h.id==S.cur):S.hh.fil
