import {Runtime,takePendingRun} from './runtime.js';
import {CodeEditor,paintTokens} from './editor.js';
import {examples,courses} from './examples.js';
import {palettes} from './themes.js';

const $=selector=>document.querySelector(selector),all=selector=>[...document.querySelectorAll(selector)];
const icon=path=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+path+'</svg>';
const icons={explorer:icon('<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M9 4v16"/>'),new:icon('<path d="M5 3h10l4 4v14H5zM15 3v5h4M8 14h8m-4-4v8"/>'),open:icon('<path d="M3 7h7l2 3h9l-3 10H3zM3 7V4h7l2 3h8"/>'),export:icon('<path d="M12 3v12m-5-5 5 5 5-5M4 18v3h16v-3"/>'),settings:icon('<path d="M4 6h16M4 12h16M4 18h16"/><circle cx="8" cy="6" r="2" fill="var(--panel)"/><circle cx="15" cy="12" r="2" fill="var(--panel)"/><circle cx="10" cy="18" r="2" fill="var(--panel)"/>'),sun:icon('<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l2 2m10 10 2 2M5 19l2-2M17 7l2-2"/>'),moon:icon('<path d="M20 15A9 9 0 0 1 9 4a9 9 0 1 0 11 11z"/>'),check:icon('<path d="m4 12 5 5L20 6"/>'),run:'<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M6 4l14 8-14 8z"/></svg>',stop:'<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="6" y="6" width="12" height="12" rx="1"/></svg>',more:icon('<circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>')};
const assignIcon=(id,name)=>$(id).innerHTML=icons[name];
for(const [id,name] of Object.entries({'#explorer-toggle':'explorer','#new':'new','#open':'open','#toolbar-new':'new','#toolbar-open':'open','#export':'export','#settings-toggle':'settings','#file-actions':'more'}))assignIcon(id,name);
for(const el of all('[data-icon]'))el.innerHTML=icons[el.dataset.icon];
const prefsDefault={theme:'dark',syntax:'vscode',font:'JetBrains Mono',size:15,outputWidth:32};
const key='verse-standalone-workspace-v1',newID=()=>typeof crypto.randomUUID==='function'?crypto.randomUUID():Date.now().toString(36)+Math.random().toString(36).slice(2);
const allowedFonts=['JetBrains Mono','IBM Plex Mono','Source Code Pro','System monospace'];
let prefs={...prefsDefault},files=[],tabs=[],active='',closed=false,storageOK=true,toastTimer,renameTarget,removeTarget,runSource=null,stdout='',stderr='',diagnostics=[],outTab='output',currentStatus='Runtime not loaded',dragging=false;
const fileKey=id=>'file:'+id,exampleKey=id=>'example:'+id,lookup=tab=>tab.startsWith('file:')?files.find(f=>fileKey(f.id)===tab):examples.find(e=>exampleKey(e.id)===tab);
const local=()=>active.startsWith('file:')?lookup(active):null;
const normalizedName=name=>name.toLowerCase(),validName=name=>name.length>0&&name.length<=100&&!/[\\/:*?"<>|\x00-\x1f]/.test(name);
function uniqueName(base='untitled.verse'){
 let name=base;if(!name.toLowerCase().endsWith('.verse'))name+='.verse';const stem=name.slice(0,-6);let n=2;
 while(files.some(f=>normalizedName(f.name)===normalizedName(name)))name=stem+'-'+n+++'.verse';return name;
}
function makeFile(source='',name='untitled.verse',saved=false){
 const f={id:newID(),name:uniqueName(name),source,saved};files.push(f);return f;
}
function restore(){
 try{
  const data=JSON.parse(localStorage.getItem(key)||'null');
  if(data?.version===1){
   if(data.prefs&&typeof data.prefs==='object')prefs={...prefsDefault,...data.prefs};
   if(Array.isArray(data.files)){const ids=new Set(),names=new Set();files=data.files.filter(f=>f&&typeof f.id==='string'&&typeof f.name==='string'&&validName(f.name)&&typeof f.source==='string'&&!ids.has(f.id)&&!names.has(normalizedName(f.name))&&(ids.add(f.id),names.add(normalizedName(f.name)),true)).map(f=>({id:f.id,name:f.name,source:f.source,saved:!!f.saved}))}
   if(Array.isArray(data.tabs))tabs=[...new Set(data.tabs.filter(t=>typeof t==='string'&&lookup(t)))];
   if(typeof data.active==='string'&&lookup(data.active))active=data.active;
   closed=!!data.closed;
  }
 }catch{storageOK=false}
 if(!files.length)makeFile(examples[0].source,'untitled.verse',true);
 if(!active)active=fileKey(files[0].id);
 if(!tabs.includes(active))tabs.push(active);
 if(!['dark','light','system'].includes(prefs.theme))prefs.theme='dark';
 if(!Object.hasOwn(palettes,prefs.syntax))prefs.syntax='vscode';
 if(!allowedFonts.includes(prefs.font))prefs.font='JetBrains Mono';
}
function persist(){
 try{localStorage.setItem(key,JSON.stringify({version:1,files,tabs,active,prefs,closed}));storageOK=true}
 catch{storageOK=false}
 $('#storage-warning').hidden=storageOK;
 $('#storage-warning').textContent=storageOK?'':'Browser storage is unavailable or full. Download your files to preserve them.';
}
function toast(message){$('#toast').textContent=message;$('#toast').hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('#toast').hidden=true,2400)}
function setStatus(message){currentStatus=message;$('#status').textContent=message}
function setResult(message,kind=''){$('#run-status').textContent=message;$('#run-status').className='result-label'+(kind?' '+kind:'')}
function showLoading(show,total=null,loaded=0){
 $('#loading').hidden=!show;
 const progress=$('#runtime-progress');
 if(total!==null&&total>0){progress.max=total;progress.value=Math.max(0,Math.min(total,loaded));$('#progress-detail').textContent=(loaded/1048576).toFixed(1)+' / '+(total/1048576).toFixed(1)+' MiB loaded'}
 else{progress.removeAttribute('value');$('#progress-detail').textContent=''}
}
restore();
const editor=new CodeEditor($('#code'),$('#highlight'),$('#line-numbers'),onInput,(line,col)=>$('#cursor').textContent='Ln '+line+', Col '+col);
function applyPrefs(){
 prefs.size=Math.min(24,Math.max(12,Number(prefs.size)||15));prefs.outputWidth=Math.max(24,Math.min(60,Number(prefs.outputWidth)||32));
 const mode=prefs.theme==='system'?(matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'):prefs.theme,root=document.documentElement;
 root.dataset.theme=mode;root.style.setProperty('--fs',prefs.size+'px');root.style.setProperty('--mono',prefs.font==='System monospace'?'ui-monospace,Consolas,monospace':'"'+prefs.font+'",ui-monospace,Consolas,monospace');root.style.setProperty('--output-width',prefs.outputWidth+'%');
 for(const [k,v] of Object.entries(palettes[prefs.syntax][mode]))root.style.setProperty('--'+(k==='bg'?'syntax-bg':k==='fg'?'syntax-fg':k),v);
 $('#font').value=prefs.font;$('#font-size').value=prefs.size;$('#syntax').value=prefs.syntax;$('#font-size-status').textContent=prefs.size+' px';$('#divider').setAttribute('aria-valuenow',String(prefs.outputWidth));
 $('#brand-mark').src=mode==='dark'?'../assets/branding/verse-standalone-mark-light.svg':'../assets/branding/verse-standalone-mark.svg';
 assignIcon('#theme-toggle',mode==='dark'?'sun':'moon');
 for(const b of all('#theme-options button'))b.setAttribute('aria-pressed',String(b.dataset.theme===prefs.theme));
 paintTokens($('#font-sample'),'if (Value := Find(2)):\n    Print("Found")');editor.paint();persist();
}
function row(tab,item){const b=document.createElement('button');b.type='button';b.className='file-row'+(active===tab?' active':'');b.dataset.file=tab;b.setAttribute('aria-current',active===tab?'true':'false');const v=document.createElement('span');v.className='file-icon';v.textContent='V';const n=document.createElement('span');n.className='name';n.textContent=item.label||item.name;n.title=item.name;b.append(v,n);if(tab.startsWith('file:')&&!item.saved){const m=document.createElement('span');m.className='modified';m.textContent='•';m.title='Draft';b.append(m)}b.addEventListener('click',()=>openTab(tab));return b}
function renderExplorer(){
 const q=$('#filter').value.trim().toLowerCase(),match=item=>!q||[item.name,item.label,item.group,courses.find(c=>c.id===item.course)?.title].some(value=>value?.toLowerCase().includes(q));
 const matchingFiles=files.filter(match);$('#files').replaceChildren(...matchingFiles.map(f=>row(fileKey(f.id),f)));if(q&&matchingFiles.length)$('#files-section').open=true;
 const groups=[...new Set(examples.map(e=>e.group))],exampleContainer=$('#examples'),tutorialContainer=$('#tutorials');
 const openGroups=new Set(all('#examples details[open],#tutorials details[open]').map(d=>d.dataset.group)),initial=!exampleContainer.children.length&&!tutorialContainer.children.length;
 exampleContainer.replaceChildren();tutorialContainer.replaceChildren();
 for(const group of groups){
  const items=examples.filter(e=>e.group===group&&match(e));if(!items.length)continue;
  const isTutorial=group==='Tutorials',container=isTutorial?tutorialContainer:exampleContainer;
  const d=isTutorial?document.createDocumentFragment():document.createElement('details');
  if(q)container.parentElement.open=true;
  if(!isTutorial){d.dataset.group=group;d.open=initial||openGroups.has(group)||!!q;
   const title=document.createElement('summary');title.textContent=group;d.append(title);}

  for(const course of courses.filter(c=>c.group===group)){
   const lessons=items.filter(e=>e.course===course.id);if(!lessons.length)continue;
   const section=document.createElement('details');section.className='course-group';section.dataset.group='course:'+course.id;
   section.open=openGroups.has(section.dataset.group)||!!q||lessons.some(e=>active===exampleKey(e.id));
   const summary=document.createElement('summary');summary.textContent=course.title;section.append(summary);
   const playlist=document.createElement('a');playlist.className='course-source';playlist.href=course.playlist;playlist.target='_blank';playlist.rel='noopener noreferrer';playlist.textContent='Official Epic playlist ↗';playlist.title=course.description;playlist.setAttribute('aria-label','Watch the official Epic Games playlist. '+course.description);section.append(playlist);
   for(const lesson of lessons){
    const pair=document.createElement('div');pair.className='course-lesson';
    const link=document.createElement('a');link.href=lesson.video;link.target='_blank';link.rel='noopener noreferrer';link.className='lesson-source';link.textContent='↗';link.setAttribute('aria-label','Watch '+lesson.label+' on YouTube');link.title='Watch official lesson';
    pair.append(row(exampleKey(lesson.id),lesson),link);section.append(pair);
   }
   d.append(section);
  }
  d.append(...items.filter(e=>!e.course).map(e=>row(exampleKey(e.id),e)));container.append(d);
 }
 $('#file-actions').disabled=!local();
}
function renderTabs(){
 const fragment=document.createDocumentFragment();
 for(const t of tabs){const item=lookup(t);if(!item)continue;
  const div=document.createElement('div');div.className='tab'+(t===active?' selected':'');const main=document.createElement('button');main.type='button';main.className='tab-main';main.setAttribute('role','tab');main.setAttribute('aria-selected',String(t===active));main.setAttribute('aria-controls','editor-area');
  const mark=document.createElement('span');mark.className='file-icon';mark.textContent='V';const title=document.createElement('span');title.textContent=item.name+(t.startsWith('file:')&&!item.saved?' •':'');main.append(mark,title);main.addEventListener('click',()=>openTab(t));
  const close=document.createElement('button');close.type='button';close.className='close-tab';close.setAttribute('aria-label','Close '+item.name);close.textContent='×';close.addEventListener('click',()=>closeTab(t));div.append(main,close);fragment.append(div);
 }
 $('#tabs').replaceChildren(fragment);
}
function openTab(tab,{focus=true}={}){
 const item=lookup(tab);if(!item)return;active=tab;if(!tabs.includes(tab))tabs.push(tab);editor.setValue(item.source);renderExplorer();renderTabs();updateDiagnosticMarks();persist();$('#workspace').classList.remove('mobile-open');if(focus)editor.input.focus();
}
function closeTab(tab){
 const at=tabs.indexOf(tab);if(at<0)return;tabs=tabs.filter(t=>t!==tab);
 if(active===tab){if(tabs.length)openTab(tabs[Math.min(at,tabs.length-1)]);else{if(!files.length)makeFile();openTab(fileKey(files[0].id))}}
 else{renderTabs();persist()}
}
function onInput(source){
 if(active.startsWith('example:')){
  const original=lookup(active),f=makeFile(source,original.name,false);active=fileKey(f.id);tabs.push(active);toast('Example copied to My Files');
 }else{const f=local();if(f){f.source=source;f.saved=false}}
 renderExplorer();renderTabs();persist();updateDiagnosticMarks();
}
function newFile(){const f=makeFile();openTab(fileKey(f.id));toast('New file')}
function showRename(tab=active){
 const item=lookup(tab);if(!item)return;renameTarget=tab;$('#dialog-title').textContent=tab.startsWith('example:')?'Save example as file':'Save file';$('#file-name').value=item.name;$('#file-error').textContent='';$('#file-dialog').showModal();$('#file-name').focus();$('#file-name').select()
}
function save(){
 const f=local();if(!f||/^untitled(?:-\d+)?\.verse$/i.test(f.name)){showRename();return}
 f.saved=true;persist();renderExplorer();renderTabs();toast(storageOK?'Saved locally':'Saved for this session only');
}
$('#file-form').addEventListener('submit',event=>{
 event.preventDefault();let name=$('#file-name').value.trim();if(!name.toLowerCase().endsWith('.verse'))name+='.verse';const item=lookup(renameTarget);
 if(!item||!validName(name)||files.some(f=>normalizedName(f.name)===normalizedName(name)&&fileKey(f.id)!==renameTarget)){$('#file-error').textContent='Use a unique valid .verse file name.';return}
 if(renameTarget.startsWith('example:')){const f=makeFile(item.source,name,true);openTab(fileKey(f.id),{focus:false})}else{item.name=name;item.saved=true;renderExplorer();renderTabs();persist()}
 $('#file-dialog').close();toast(storageOK?'Saved locally':'Saved for this session only');editor.input.focus()
});
function exportFile(){
 const item=lookup(active);if(!item)return;const blob=new Blob([editor.value],{type:'text/plain;charset=utf-8'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=item.name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);toast('Downloaded '+item.name)
}
$('#file-picker').addEventListener('change',async event=>{
 const selected=event.target.files[0];event.target.value='';if(!selected)return;
 if(selected.size>262144){toast('Choose a Verse file under 256 KiB.');return}
 try{const text=await selected.text(),name=validName(selected.name)?selected.name:'imported.verse',f=makeFile(text,name,true);openTab(fileKey(f.id));toast('Opened '+f.name)}catch{toast('Could not read this file.')}
});
function removeFile(){
 const f=local();if(!f)return;removeTarget=f.id;$('#remove-label').textContent=f.name;$('#remove-dialog').showModal()
}
$('#remove-dialog').addEventListener('close',()=>{
 if($('#remove-dialog').returnValue!=='remove')return;const tab=fileKey(removeTarget);files=files.filter(f=>f.id!==removeTarget);tabs=tabs.filter(t=>t!==tab);if(!files.length)makeFile();if(active===tab)openTab(tabs.at(-1)||fileKey(files[0].id));else{renderExplorer();renderTabs();persist()}toast('Local file removed')
});
function applyExplorer(){const w=$('#workspace');w.classList.toggle('collapsed',closed);document.body.classList.toggle('explorer-collapsed',closed);$('#explorer-toggle').setAttribute('aria-expanded',String(innerWidth<=900?w.classList.contains('mobile-open'):!closed))}
function toggleExplorer(){if(innerWidth<=900)$('#workspace').classList.toggle('mobile-open');else closed=!closed;applyExplorer();persist()}
function setOutputTab(tab){outTab=tab;$('#output-tab').setAttribute('aria-selected',String(tab==='output'));$('#diagnostics-tab').setAttribute('aria-selected',String(tab==='diagnostics'));$('#output-content').hidden=tab!=='output';$('#diagnostic-content').hidden=tab!=='diagnostics'}
function parseDiagnostics(text){
 const result=[];for(const line of text.split('\n')){const m=/^<?[^>\n]*>?\((\d+),(\d+)(?:,(\d+),(\d+))?\):\s*(?:Verse\s+compiler\s+)?(error|warning)\s+([A-Z]\d+):\s*(.*)$/i.exec(line.trim());if(m)result.push({line:+m[1],col:+m[2],endLine:+(m[3]||m[1]),endCol:+(m[4]||(+m[2]+1)),kind:m[5].toLowerCase(),code:m[6],message:m[7]})}
 return result;
}
function updateDiagnosticMarks(){const matching=runSource&&active===runSource.tab&&editor.value===runSource.source;editor.setDiagnostics(matching?diagnostics.filter(d=>d.kind==='error').map(d=>d.line):[])}
function renderDiagnostics(){
 diagnostics=parseDiagnostics(stderr);const node=$('#diagnostics');node.replaceChildren();$('#diagnostic-count').textContent=diagnostics.length?'('+diagnostics.length+')':'';
 if(!diagnostics.length){const p=document.createElement('p');p.className='hint';p.textContent=stderr?'No source locations were reported. See Output for runtime details.':'No diagnostics.';node.append(p)}
 for(const d of diagnostics){const div=document.createElement('div');div.className='diagnostic';const b=document.createElement('button');b.type='button';b.textContent=d.kind[0].toUpperCase()+d.kind.slice(1)+' '+d.code+' · Line '+d.line+', Column '+d.col;
  b.addEventListener('click',()=>{if(!runSource||active!==runSource.tab||editor.value!==runSource.source){toast('The source has changed. Run or check it again for current locations.');return}editor.jump(d.line,d.col,d.endLine,d.endCol)});
  const p=document.createElement('p');p.textContent=d.message;div.append(b,p);node.append(div);
 }
 updateDiagnosticMarks();
}
function appendOutput(items){
 let old=stdout;for(const item of items){if(item.channel==='stderr')stderr+=item.text;else stdout+=item.text}
 const pane=$('#output-content'),follow=pane.scrollHeight-pane.scrollTop-pane.clientHeight<35;
 if(stdout!==old)$('#stdout').textContent=stdout;$('#stderr').textContent=stderr;if(stderr)renderDiagnostics();$('#output-hint').hidden=true;if(follow)pane.scrollTop=pane.scrollHeight
}
function resetOutput(){$('#retry').hidden=true;stdout='';stderr='';diagnostics=[];$('#stdout').textContent='';$('#stderr').textContent='';renderDiagnostics();$('#output-hint').hidden=false;$('#output-hint').textContent='Run your code to see the result here.'}
function setBusy(busy){const focused=document.activeElement;$('#run').hidden=busy;$('#check').disabled=busy;$('#stop').hidden=!busy;$('#stop').disabled=false;$('#clear').disabled=busy;if(busy&&focused===$('#run'))$('#stop').focus();else if(!busy&&focused===$('#stop'))$('#run').focus()}
function endRun(label,kind,detail){$('#retry').hidden=label!=='Runtime error';showLoading(false);setBusy(false);setResult(label,kind);setStatus(label);if(detail){$('#output-hint').textContent=detail;$('#output-hint').hidden=false}else if(!stdout&&!stderr){$('#output-hint').textContent=label==='Check complete'?'No compiler errors.':'The program produced no output.';$('#output-hint').hidden=false}else $('#output-hint').hidden=true}
const runtime=new Runtime(message=>{
 switch(message.type){
  case 'working':setBusy(true);setResult('Preparing Verse…');setStatus('Preparing runtime');showLoading(true);$('#output-hint').hidden=true;break;
  case 'manifest':$('#runtime-info').textContent='VerseStandalone '+message.value.version+' · ue6-main\nShipping · '+message.value.snapshot+'\nBrowser runtime · independently maintained Unreal Engine fork\nBuilt by marynate';break;
  case 'fetch':setResult('Loading Verse…');setStatus('Loading runtime');showLoading(true);break;
  case 'progress':showLoading(true,message.value.total,message.value.loaded);break;
  case 'compiling':setResult('Preparing Verse…');setStatus('Compiling runtime');showLoading(true);break;
  case 'starting':setResult('Starting Verse…');setStatus('Starting runtime');showLoading(true);break;
  case 'initialized':showLoading(false);setResult(message.check?'Checking…':'Compiling & running…');setStatus(message.check?'Checking code':'Running code');break;
  case 'output':appendOutput(message.value);break;
  case 'exit':if(message.code===0)endRun(message.check?'Check complete':'Execution complete','success');else{renderDiagnostics();endRun(diagnostics.length?'Compilation failed':'Execution failed','error');if(diagnostics.length)setOutputTab('diagnostics');else if(!stderr)endRun('Execution failed','error','Verse returned exit code '+message.code+'.')}break;
  case 'error':endRun('Runtime error','error',message.message);setOutputTab('output');break;
  case 'cancelled':endRun('Cancelled','','Your source is unchanged. Run again when ready.');break;
 }
},persist);
function run(check=false,source=editor.value){
 if(runtime.busy)return;if(new TextEncoder().encode(source).byteLength>262144){endRun('Source too large','error','The browser playground supports source files up to 256 KiB.');return}
 runSource={tab:active,source};resetOutput();setOutputTab('output');runtime.start(source,check)
}
function stop(){if(runtime.busy){$('#stop').disabled=true;setResult('Stopping…');setStatus('Stopping');runtime.stop()}}
const contextMenu=$('#editor-context-menu'),codeInput=$('#code');
let contextSelection=null;
function closeEditorMenu(restore=false){
 if(contextMenu.hidden)return;
 contextMenu.hidden=true;
 if(restore){codeInput.focus({preventScroll:true});if(contextSelection)codeInput.setSelectionRange(...contextSelection)}
 contextSelection=null;
}
function openEditorMenu(x,y){
 contextSelection=[codeInput.selectionStart,codeInput.selectionEnd,codeInput.selectionDirection];
 const hasSelection=contextSelection[0]!==contextSelection[1];
 contextMenu.querySelector('[data-action="run"]').disabled=runtime.busy;
 for(const action of ['cut','copy'])contextMenu.querySelector('[data-action="'+action+'"]').disabled=!hasSelection;
 contextMenu.hidden=false;
 const rect=contextMenu.getBoundingClientRect();
 contextMenu.style.left=Math.max(6,Math.min(x,innerWidth-rect.width-6))+'px';
 contextMenu.style.top=Math.max(6,Math.min(y,innerHeight-rect.height-6))+'px';
 contextMenu.querySelector('button:not(:disabled)')?.focus({preventScroll:true});
}
codeInput.addEventListener('contextmenu',event=>{
 if(event.shiftKey){closeEditorMenu(true);return}
 event.preventDefault();openEditorMenu(event.clientX,event.clientY);
});
codeInput.addEventListener('keydown',event=>{
 if(event.key==='ContextMenu'||(event.shiftKey&&event.key==='F10')){
  event.preventDefault();const r=codeInput.getBoundingClientRect();openEditorMenu(r.left+16,r.top+16);
 }
});
contextMenu.addEventListener('keydown',event=>{
 if(event.key==='Escape'){event.preventDefault();event.stopPropagation();closeEditorMenu(true);return}
 if(!['ArrowDown','ArrowUp','Home','End'].includes(event.key))return;
 event.preventDefault();const buttons=[...contextMenu.querySelectorAll('button:not(:disabled)')],index=buttons.indexOf(document.activeElement);
 buttons[event.key==='Home'?0:event.key==='End'?buttons.length-1:(index+(event.key==='ArrowDown'?1:-1)+buttons.length)%buttons.length]?.focus();
});
contextMenu.addEventListener('click',async event=>{
 const action=event.target.closest('button')?.dataset.action;if(!action)return;
 closeEditorMenu(true);
 if(action==='run'){run(false);return}
 if(action==='select'){codeInput.select();return}
 if(action==='cut'||action==='copy'){
  try{if(document.execCommand(action))return}catch{}
  toast('Use '+(action==='cut'?'Ctrl+X':'Ctrl+C')+' or Shift+right-click.');return;
 }
 if(action==='paste'){
  const tab=active,before=codeInput.value,start=codeInput.selectionStart,end=codeInput.selectionEnd;
  try{
   const text=await navigator.clipboard.readText();
   if(active!==tab||codeInput.value!==before||codeInput.selectionStart!==start||codeInput.selectionEnd!==end)return;
   codeInput.focus({preventScroll:true});
   if(!document.execCommand('insertText',false,text))toast('Use Ctrl+V or Shift+right-click.');
  }catch{toast('Use Ctrl+V or Shift+right-click.')}
 }
});
addEventListener('pointerdown',event=>{if(!contextMenu.hidden&&!event.target.closest('#editor-context-menu'))closeEditorMenu(false)});
contextMenu.addEventListener('focusout',event=>{if(!contextMenu.contains(event.relatedTarget))closeEditorMenu(false)});
addEventListener('resize',()=>closeEditorMenu(false));
$('#retry').onclick=()=>run(false);$('#run').onclick=()=>run(false);$('#check').onclick=()=>run(true);$('#stop').onclick=stop;$('#clear').onclick=()=>{if(runtime.busy)return;runSource=null;resetOutput();setResult('Ready to run');setStatus(runtime.module?'Runtime prepared':'Runtime not loaded')};
$('#output-tab').onclick=()=>setOutputTab('output');$('#diagnostics-tab').onclick=()=>setOutputTab('diagnostics');
$('#new').onclick=$('#toolbar-new').onclick=newFile;$('#open').onclick=$('#toolbar-open').onclick=()=>$('#file-picker').click();$('#save').onclick=save;$('#export').onclick=exportFile;$('#filter').oninput=renderExplorer;$('#explorer-toggle').onclick=toggleExplorer;
function setFileMenu(open){$('#file-menu').hidden=!open;$('#file-actions').setAttribute('aria-expanded',String(open));if(open)$('#files-section').open=true}
$('#file-actions').onclick=event=>{event.preventDefault();event.stopPropagation();setFileMenu($('#file-menu').hidden)};$('#files-section').addEventListener('toggle',()=>{if(!$('#files-section').open)setFileMenu(false)});$('#rename').onclick=()=>{setFileMenu(false);showRename()};$('#remove').onclick=()=>{setFileMenu(false);removeFile()};$('#dialog-cancel').onclick=()=>$('#file-dialog').close();
$('#settings-toggle').onclick=()=>{const show=$('#settings-panel').hidden;$('#settings-panel').hidden=!show;$('#settings-toggle').setAttribute('aria-expanded',String(show));$('#version-panel').hidden=true};$('#close-settings').onclick=()=>{$('#settings-panel').hidden=true;$('#settings-toggle').setAttribute('aria-expanded','false')};
$('#version').onclick=()=>{$('#version-panel').hidden=!$('#version-panel').hidden;$('#settings-panel').hidden=true;$('#settings-toggle').setAttribute('aria-expanded','false')};$('#close-version').onclick=()=>$('#version-panel').hidden=true;
$('#theme-toggle').onclick=()=>{prefs.theme=document.documentElement.dataset.theme==='dark'?'light':'dark';applyPrefs()};for(const b of all('#theme-options button'))b.onclick=()=>{prefs.theme=b.dataset.theme;applyPrefs()};
$('#syntax').onchange=()=>{prefs.syntax=$('#syntax').value;applyPrefs()};$('#font').onchange=()=>{prefs.font=$('#font').value;applyPrefs()};$('#font-size').onchange=()=>{prefs.size=Number($('#font-size').value);applyPrefs()};$('#font-minus').onclick=()=>{prefs.size--;applyPrefs()};$('#font-plus').onclick=()=>{prefs.size++;applyPrefs()};$('#reset-settings').onclick=()=>{prefs={...prefsDefault};applyPrefs()};
matchMedia('(prefers-color-scheme: dark)').addEventListener('change',()=>{if(prefs.theme==='system')applyPrefs()});
$('#divider').addEventListener('pointerdown',event=>{if(innerWidth<=900)return;dragging=true;$('#divider').setPointerCapture(event.pointerId)});
$('#divider').addEventListener('pointermove',event=>{if(dragging){prefs.outputWidth=Math.round(Math.max(24,Math.min(60,(innerWidth-event.clientX)/innerWidth*100)));document.documentElement.style.setProperty('--output-width',prefs.outputWidth+'%');$('#divider').setAttribute('aria-valuenow',String(prefs.outputWidth))}});
$('#divider').addEventListener('pointerup',()=>{dragging=false;persist()});$('#divider').addEventListener('pointercancel',()=>{dragging=false;persist()});
$('#divider').addEventListener('keydown',event=>{if(event.key==='ArrowLeft'||event.key==='ArrowRight'){event.preventDefault();prefs.outputWidth+=event.key==='ArrowLeft'?2:-2;applyPrefs()}});
addEventListener('resize',()=>{if(innerWidth>900)$('#workspace').classList.remove('mobile-open');applyExplorer()});
addEventListener('keydown',event=>{if((event.ctrlKey||event.metaKey)&&event.key.toLowerCase()==='s'){event.preventDefault();save()}else if((event.ctrlKey||event.metaKey)&&event.key==='Enter'){event.preventDefault();closeEditorMenu(true);run()}else if(event.key==='Escape'){$('#settings-panel').hidden=true;$('#version-panel').hidden=true;$('#settings-toggle').setAttribute('aria-expanded','false');setFileMenu(false);$('#workspace').classList.remove('mobile-open');applyExplorer()}});
addEventListener('click',event=>{if(!event.target.closest('#file-actions,#file-menu'))setFileMenu(false)});
addEventListener('pagehide',()=>{persist();runtime.release()});
openTab(active,{focus:false});applyExplorer();applyPrefs();resetOutput();setOutputTab('output');
const pending=takePendingRun();if(pending)run(pending.check,pending.source);
