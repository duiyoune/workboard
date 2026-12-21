'use strict'
const $=s=>document.querySelector(s)
const paths={
 new:'M3 11l18-8-8 18-2-8-8-2zM11 13L21 3',
 home:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
 clock:'M3 12a9 9 0 1 0 18 0 9 9 0 1 0-18 0M12 7v5l3 2',
 history:'M3 5v5h5M3.5 10A9 9 0 1 1 5 18M12 7v5l4 2',
 work:'M3 7h18v13H3zM8 7V4h8v3M3 12q9 4 18 0M12 13v3',
 todo:'M9 4H5v17h14V4h-4M9 3h6v3H9zM9 13l2 2 4-5',
 hold:'M3 12a9 9 0 1 0 18 0 9 9 0 1 0-18 0M9.5 9v6m5-6v6',
 lock:'M5 10h14v11H5zM8 10V7a4 4 0 1 1 8 0v3M12 14v3',
 show:'M2 12q10-16 20 0-10 16-20 0M9 12a3 3 0 1 0 6 0 3 3 0 1 0-6 0',
 search:'M3 10a7 7 0 1 0 14 0 7 7 0 1 0-14 0M15 15l6 6',
 refresh:'M20 5v5h-5M4 19v-5h5M4 9a8.5 8.5 0 0 1 16 1M20 15a8.5 8.5 0 0 1-16-1',
 arrow:'M9 6l6 6-6 6', close:'M6 6l12 12M18 6L6 18',link:'M14 4h6v6M20 4L10 14M10 5H4v15h15v-6'
}
const icon=n=>'<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+paths[n]+'"/></svg>'
const esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;')
const defaultTab='active'
const labels={active:'未结束',work:'进行中',todo:'待我处理',wait:'等反馈',hold:'暂缓',done:'已结束'}
const matchesTab=(j,s)=>s==='active'?j.state!=='done':j.state===s
const count=(jobs,s)=>jobs.filter(j=>matchesTab(j,s)).length
const views={home:'项目总览',new:'新题推荐',history:'进展记录'}
const fmt=t=>new Date(Date.parse(t)+28800000).toISOString().slice(5,16).replace('T',' ').replace('-','/')
const stale=t=>Date.now()-Date.parse(t)>10800000
let data,key,view=location.hash==='#new'?'new':'home',tab=defaultTab,loading=false
const pFor=j=>data.platforms.find(p=>p.id===j.p)
const mark=p=>'<span class="mark" style="color:'+(/^#[0-9a-f]{6}$/i.test(p.color)?p.color:'#065')+'">'+esc(p.abbr)+'</span>'
const badge=j=>'<span class="tag '+j.state+'">'+esc(j.stage)+'</span>'
function showView(v){window.history.replaceState(null,'',location.pathname+location.search+(v==='new'?'#new':''));view=v;tab=defaultTab;$('#q').value='';render();window.scrollTo(0,0)}
function openJob(id){
 const j=data.jobs.find(a=>a.id===id)
 if(!j)return
 const p=pFor(j),d=$('#details')
 d.innerHTML='<div class="detailtop"><div class="flex">'+mark(p)+esc(p.name)+'</div><button aria-label="关闭">'+icon('close')+'</button></div>'+
 '<h2>'+esc(j.title)+'</h2>'+badge(j)+'<div class="box"><b>下一步</b><p>'+esc(j.action)+'</p>'+(j.tail!==j.action?'<p class="muted">'+esc(j.tail)+'</p>':'')+'</div>'+
 '<p class="muted">'+esc(j.source)+'<br>上次核实 '+fmt(j.time)+'（北京时间）'+(j.issue?'<br>'+esc(j.issue):stale(j.time)?' · 历史记录':'')+'</p>'+
 (/^https:\/\//.test(j.url)?'<a class="primary" rel="noopener noreferrer" target="_blank" href="'+esc(j.url)+'">打开来源页面 '+icon('link')+'</a>':'')+
 (j.items?.length?'<h3>逐题进展 · '+j.items.length+'</h3>'+j.items.map(([k,v])=>'<div class="item">'+esc(k)+'<small>'+esc(v)+'</small></div>').join(''):'')+
 (data.history.some(h=>h.id===id)?'<h3>近期变动</h3>'+data.history.filter(h=>h.id===id).slice(0,10).map(h=>'<div class="item">'+esc(h.body)+'<small>'+fmt(h.time)+'</small></div>').join(''):'')
 d.querySelector('button').onclick=()=>d.close()
 d.showModal();d.scrollTop=0
}
const kinds={active:'全部',ready:'可领题',apply:'可报名',verify:'待确认',old:'待复核'}
const ageLimit=5*3600000
const oldScan=t=>!t||Date.now()-Date.parse(t)>ageLimit
const expired=r=>r.deadline&&Date.parse(r.deadline.length===10?r.deadline+'T23:59:59+08:00':r.deadline)<Date.now()
function opportunities(){
 return (data.discovery?.items||[]).filter(r=>!expired(r)).map(r=>{
  const s=data.discovery.sources[r.p]
  return oldScan(r.time)||(s?.issue&&(s.failed||Date.parse(s.time)>Date.parse(r.time)))?{...r,kind:'old'}:r
 }).sort((a,b)=>Object.keys(kinds).indexOf(a.kind)-Object.keys(kinds).indexOf(b.kind)||(a.deadline||'z').localeCompare(b.deadline||'z'))
}
function renderNew(rows){
 const d=data.discovery
 const q=$('#q').value.trim().toLowerCase()
 const results=rows.filter(r=>[pFor(r).name,r.title,r.why,r.action,r.id].join(' ').toLowerCase().includes(q))
 const cards=results.filter(r=>tab==='active'||r.kind===tab)
 const status=data.platforms.map(p=>[p,d?.sources[p.id]])
 const missing=status.filter(([,s])=>s?.issue||oldScan(s?.time)).length
 $('#sync').innerHTML=(d?'筛查于 '+fmt(d.checked):'等待首次筛查')+' · <em>每 4 小时更新</em>'
 notice(!d?'尚未收到筛查记录。':oldScan(d.checked)?'筛查已超过 5 小时，历史机会请先复核。':missing?missing+' 个平台仅部分核实或待更新，详情见下方「核查范围」。':'')
 $('#title').innerHTML='匹配机会<small>'+cards.length+' 项</small>'
 $('#tabs').innerHTML=Object.entries(kinds).map(([s,name])=>'<button data-tab="'+s+'" aria-pressed="'+(s===tab)+'" class="'+(s===tab?'on':'')+'">'+name+' '+results.filter(r=>s==='active'||r.kind===s).length+'</button>').join('')
 const styles={ready:'work',apply:'wait',verify:'todo',old:'done'}
 $('#list').innerHTML=(cards.length?'<div class="opps">'+cards.map(r=>{
  const p=pFor(r)
  return '<article><div class="flex">'+mark(p)+esc(p.name)+'<span class="tag '+styles[r.kind]+'">'+kinds[r.kind]+'</span></div><h3>'+esc(r.title)+'</h3><p>'+esc(r.why)+'</p><p class="requirements">'+esc(r.action)+'</p><div class="opplink"><small>'+(r.deadline?'截止 '+(r.deadline.length===10?esc(r.deadline):fmt(r.deadline)):'未见明确截止')+'<br>核实于 '+fmt(r.time)+'</small><a href="'+esc(r.url)+'" target="_blank" rel="noopener noreferrer">查看来源 '+icon('link')+'</a></div></article>'
 }).join('')+'</div>':'<div class="empty">'+(q||tab!=='active'?'当前筛选下没有记录':missing?'已核实范围内暂未发现匹配机会。':'本轮暂无匹配机会。')+'</div>')+
 '<details class="coverage" '+(!cards.length?'open':'')+'><summary>核查范围 · '+(status.length-missing)+' / '+status.length+' 个平台完成核查</summary>'+status.map(([p,s])=>'<div class="item"><b>'+esc(p.name)+'</b> · '+(s?.time?fmt(s.time):'待核查')+'<small>'+esc(s?.note)+'</small>'+(s?.issue||oldScan(s?.time)?'<small class="problem">'+esc(s?.issue||'上次核实已超过 5 小时')+'</small>':'')+'</div>').join('')+'</details>'
}
function render(){
 const rowsNew=opportunities(),discover=view==='new'
 const history=view==='history',full=view==='home'||history
 const pool=data.jobs.filter(j=>full||j.p===view)
 const nav=(id,title,lead,n='')=>'<button data-view="'+esc(id)+'" class="'+(view===id?'on':'')+'">'+lead+esc(title)+'<small>'+n+'</small></button>'
 $('#nav').innerHTML=Object.entries(views).map(([v,t])=>nav(v,t,icon(v),v==='new'?rowsNew.length:'')).join('')
 $('#side').innerHTML=data.platforms.map(p=>nav(p.id,p.name,mark(p),count(data.jobs.filter(j=>j.p===p.id),defaultTab))).join('')
 $('#page').innerHTML=Object.entries(views).concat(data.platforms.map(p=>[p.id,p.name])).map(([k,v])=>'<option value="'+esc(k)+'">'+esc(v)+'</option>').join('')
 $('#page').value=view
 $('#heading').textContent=views[view]||data.platforms.find(p=>p.id===view)?.name
 $('#sync').innerHTML='汇总于 '+fmt(data.updated)+' · <em>每 2 小时更新</em>'
 const issues=new Set(pool.filter(j=>j.issue&&(history||matchesTab(j,tab))).map(j=>pFor(j).name))
 notice(stale(data.updated)?'汇总已超过 3 小时未更新，以下为上次记录。':issues.size?[...issues].join('、')+' 有未核实项，已保留上次记录。':'')
 $('#metrics').hidden=history||discover
 $('#metrics').innerHTML=['work','todo','wait','hold'].map(s=>'<button data-tab="'+s+'" class="'+(s===tab?'active':'')+'">'+labels[s]+'<strong>'+count(pool,s)+'</strong><i class="'+s+'">'+icon(s==='wait'?'clock':s)+'</i></button>').join('')
 $('#q').parentElement.hidden=history
 $('#tabs').hidden=history
 $('#newLink').hidden=view!=='home'
 $('#newLink').innerHTML=icon('new')+'<b>新题推荐</b><span>'+['ready','apply','verify','old'].map(k=>[k,rowsNew.filter(r=>r.kind===k).length]).filter(([,n])=>n).map(([k,n])=>kinds[k]+' '+n).join(' · ')+(rowsNew.length?'':'查看核查范围')+'</span><small>每 4 小时</small>'+icon('arrow')
 $('#section').classList.toggle('newView',discover)
 if(discover)return renderNew(rowsNew)
 if(history){
 $('#title').textContent='进展记录'
 $('#list').innerHTML=data.history.map(h=>'<button class="event" '+(data.jobs.some(j=>j.id===h.id)?'data-job="'+esc(h.id)+'"':'disabled')+'><time>'+fmt(h.time)+'</time><span><b>'+esc(h.title)+'</b><small>'+esc(h.body)+'</small></span>'+(h.id?icon('arrow'):'')+'</button>').join('')
 return
 }
 const q=$('#q').value.trim().toLowerCase()
 const hits=pool.filter(j=>[pFor(j).name,j.title,j.stage,j.action,j.tail,j.items?.flat().join(' ')].join(' ').toLowerCase().includes(q))
 $('#tabs').innerHTML=Object.entries(labels).map(([s,t])=>'<button data-tab="'+s+'" aria-pressed="'+(s===tab)+'" class="'+(s===tab?'on':'')+'">'+t+' '+count(hits,s)+'</button>').join('')
 const order={todo:0,work:1,wait:2,hold:3,done:4}
 const rows=hits.filter(j=>matchesTab(j,tab)).sort((a,b)=>order[a.state]-order[b.state]||Date.parse(b.time)-Date.parse(a.time))
 $('#title').innerHTML='项目列表<small>'+rows.length+' 项</small>'
 const empty=tab===defaultTab&&count(hits,'done')?'匹配的项目都在「已结束」中，点击上方标签查看。':'当前筛选下没有记录'
 $('#list').innerHTML=rows.length?'<div class="row head"><span>项目名称</span><span>所属平台</span><span>当前进度</span><span>下一步</span><span>核实时间</span></div>'+rows.map(j=>{
 const p=pFor(j),old=stale(j.time)||j.issue
 return '<button class="row" data-job="'+esc(j.id)+'"><span class="flex">'+mark(p)+esc(j.title)+'</span><span class="plat">'+esc(p.name)+'</span>'+badge(j)+'<span class="action">'+esc(j.action)+'</span><time class="'+(old?'stale':'')+'">'+fmt(j.time)+(old?'<small>'+(j.issue?'未核实':'历史记录')+'</small>':'')+'</time>'+icon('arrow')+'</button>'
 }).join(''):'<div class="empty">'+empty+'</div>'
}
function notice(s){$('#notice').textContent=s;$('#notice').hidden=!s}
function recovery(el,message){
 el.hidden=false
 el.textContent=message+' '
 const link=document.createElement('a')
 link.textContent='重新加载最新版'
 link.href=location.pathname+'?v='+Date.now()
 el.append(link)
}
async function load(pass){
 if(loading)return
 loading=true;$('#submit').disabled=$('#refresh').disabled=true;$('#error').textContent=''
 try{
 const r=await fetch('board.bin?t='+Date.now(),{cache:'no-store',credentials:'omit',signal:AbortSignal.timeout(20000)})
 if(!r.ok)throw Error('network')
 const bytes=new Uint8Array(await r.arrayBuffer())
 if(bytes.length<48||new TextDecoder().decode(bytes.slice(0,4))!=='WBD2')throw Error('format')
 let k=key
 if(!k){
 const material=await crypto.subtle.importKey('raw',new TextEncoder().encode(pass.trim()),'PBKDF2',false,['deriveKey'])
 k=await crypto.subtle.deriveKey({name:'PBKDF2',hash:'SHA-256',salt:bytes.slice(4,20),iterations:1200000},material,{name:'AES-GCM',length:256},false,['decrypt'])
 }
 const raw=await crypto.subtle.decrypt({name:'AES-GCM',iv:bytes.slice(20,32)},k,bytes.slice(32))
 const fresh=JSON.parse(new TextDecoder().decode(raw))
 if(data&&Date.parse(data.published||data.updated)>Date.parse(fresh.published||fresh.updated))throw Error('回退')
 data=fresh;render();key=k;$('#pass').value='';$('#gate').hidden=true;$('#app').hidden=false
 }catch(e){
 const el=key?$('#notice'):$('#error')
 if(e.message==='format')recovery(el,'页面与数据版本不一致。')
 else if(e.name==='OperationError')recovery(el,key?'访问码可能已更新，请重新解锁。':'解锁失败，请核对访问码或刷新页面。')
 else recovery(el,key?'刷新失败，保留上次读取的进度。':'暂时无法加载，请检查网络。')
 }finally{loading=false;$('#submit').disabled=$('#refresh').disabled=false}
}
$('#show').innerHTML=icon('show')
$('#show').onclick=()=>{$('#pass').type=$('#pass').type==='text'?'password':'text'}
$('#login').onsubmit=e=>{e.preventDefault();load($('#pass').value)}
$('#refresh').innerHTML=icon('refresh')+'<span>刷新</span>'
$('#refresh').onclick=()=>load()
$('#lock').innerHTML=icon('lock')
$('#lock').onclick=()=>location.reload()
$('.search span').innerHTML=icon('search')
$('#q').oninput=()=>render()
$('#page').onchange=e=>showView(e.target.value)
$('#app').onclick=e=>{
 const b=e.target.closest('button');if(!b)return
 const x=b.dataset
 if(x.view)showView(x.view)
 if(x.tab){tab=tab===x.tab?defaultTab:x.tab;render()}
 if(x.job)openJob(x.job)
}
$('#details').onclick=e=>{if(e.clientX<e.currentTarget.getBoundingClientRect().left)e.currentTarget.close()}
setInterval(()=>{if(key&&!document.hidden&&!$('#details').open)load()},300000)
document.addEventListener('visibilitychange',()=>{if(key&&!document.hidden&&!$('#details').open)load()})
