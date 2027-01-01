const keywords=new Set('if else then for loop return var set using array map class struct interface block true false case option spawn sync race rush branch defer break continue module extension type and or not let where external enum import scoped'.split(' '));
const types=new Set('int float logic string char char32 void any comparable rational vector2 vector3 rotation transform color range tuple'.split(' '));
export function tokenize(source){
 const result=[];let i=0;const add=(text,role='')=>result.push({text,role});
 while(i<source.length){
  const start=i,c=source[i],next=source[i+1];
  if(c==='#'){
   if(next==='<'){i+=2;let depth=1;while(i<source.length&&depth){if(source.startsWith('#<',i)){depth++;i+=2}else if(source.startsWith('>#',i)){depth--;i+=2}else i++}}
   else{while(i<source.length&&source[i]!=='\n')i++}
   add(source.slice(start,i),'comment');continue;
  }
  if(c==='"'||c==="'"){i++;while(i<source.length){if(source[i]==='\\'){i=Math.min(source.length,i+2);continue}if(source[i++]===c)break}add(source.slice(start,i),'str');continue}
  if(/[0-9]/.test(c)){const m=/^(?:0[xX][0-9a-fA-F]+|0[bB][01]+|\d+(?:\.\d+)?(?:[eE][+-]?\d+)?)/.exec(source.slice(i));i+=m[0].length;add(m[0],'num');continue}
  if(c==='<'&&/^[a-z_]+>/.test(source.slice(i+1))){const m=/^<[a-z_]+>/.exec(source.slice(i));if(m){i+=m[0].length;add(m[0],'kw');continue}}
  if(/[A-Za-z_]/.test(c)){while(i<source.length&&/[A-Za-z_0-9]/.test(source[i]))i++;const word=source.slice(start,i),role=keywords.has(word)?'kw':types.has(word)?'typ':/^\s*(?:<[^>]+>\s*)?\(/.test(source.slice(i))?'fn':'var';add(word,role);continue}
  i++;while(i<source.length&&!/[A-Za-z_0-9#"'\x3c]/.test(source[i]))i++;add(source.slice(start,i));
 }
 return result;
}
export function paintTokens(target,source,diagnosticLines=new Set()){
 const fragment=document.createDocumentFragment();let line=1,lineNode=document.createElement('span');
 const appendLine=()=>{if(diagnosticLines.has(line))lineNode.classList.add('diagnostic-line');fragment.append(lineNode,document.createTextNode('\n'));line++;lineNode=document.createElement('span')};
 for(const {text,role} of tokenize(source)){
  const parts=text.split('\n');for(let n=0;n<parts.length;n++){
   if(parts[n]){if(role){const node=document.createElement('span');node.className='tok-'+role;node.textContent=parts[n];lineNode.append(node)}else lineNode.append(document.createTextNode(parts[n]))}
   if(n<parts.length-1)appendLine();
  }
 }
 if(diagnosticLines.has(line))lineNode.classList.add('diagnostic-line');fragment.append(lineNode,document.createTextNode('\n'));
 target.replaceChildren(fragment);
}
export class CodeEditor{
 constructor(input,highlight,numbers,onChange,onCursor){
  this.input=input;this.highlight=highlight;this.numbers=numbers;this.onChange=onChange;this.onCursor=onCursor;this.diagnosticLines=new Set();
  input.addEventListener('input',()=>{this.diagnosticLines.clear();this.paint();onChange(input.value)});
  input.addEventListener('scroll',()=>this.syncScroll());
  for(const name of ['select','keyup','click','focus'])input.addEventListener(name,()=>this.cursor());
  input.addEventListener('keydown',event=>{
   if(event.isComposing)return;
   if(event.key==='Tab'&&!event.ctrlKey&&!event.metaKey){event.preventDefault();this.indent(event.shiftKey)}
   if(event.key==='Enter'&&!event.ctrlKey&&!event.metaKey&&!event.shiftKey){event.preventDefault();this.newLine()}
  });
 }
 get value(){return this.input.value}
 setValue(value){this.input.value=value;this.input.setSelectionRange(0,0);this.input.scrollTop=0;this.input.scrollLeft=0;this.diagnosticLines.clear();this.paint()}
 setDiagnostics(lines){this.diagnosticLines=new Set(lines);this.paint()}
 paint(){paintTokens(this.highlight,this.input.value,this.diagnosticLines);this.numbers.textContent=this.input.value.split('\n').map((_,i)=>i+1).join('\n')+'\n';this.syncScroll();this.cursor()}
 syncScroll(){this.highlight.scrollTop=this.input.scrollTop;this.highlight.scrollLeft=this.input.scrollLeft;this.numbers.scrollTop=this.input.scrollTop}
 cursor(){const before=this.input.value.slice(0,this.input.selectionStart).split('\n');this.onCursor(before.length,before.at(-1).length+1)}
 replace(text,start=this.input.selectionStart,end=this.input.selectionEnd,selection='end'){this.input.setRangeText(text,start,end,selection);this.input.dispatchEvent(new Event('input',{bubbles:true}))}
 newLine(){const pos=this.input.selectionStart,prev=this.value.slice(0,pos).split('\n').at(-1),base=prev.match(/^\s*/)[0].replace(/\t/g,'    '),extra=/:\s*$/.test(prev)?'    ':'';this.replace('\n'+base+extra)}
 indent(outdent){
  const {selectionStart:a,selectionEnd:b}=this.input;
  if(!outdent&&a===b){this.replace('    ');return}
  const start=this.value.lastIndexOf('\n',a-1)+1,end=this.value.indexOf('\n',b),stop=end===-1?this.value.length:end;
  const lines=this.value.slice(start,stop).split('\n'),changed=lines.map(line=>outdent?line.replace(/^(?: {1,4}|\t)/,''):'    '+line).join('\n');
  this.replace(changed,start,stop,'select');
 }
 jump(line,column,endLine=line,endColumn=column+1){
  const lines=this.value.split('\n'),index=(l,c)=>{let pos=0;const row=Math.max(0,Math.min(lines.length-1,l-1));for(let i=0;i<row;i++)pos+=lines[i].length+1;return pos+Math.max(0,Math.min(lines[row].length,c-1))};
  this.input.focus();this.input.setSelectionRange(index(line,column),Math.max(index(line,column),index(endLine,endColumn)));const rowHeight=parseFloat(getComputedStyle(this.input).lineHeight)||25;this.input.scrollTop=Math.max(0,(line-3)*rowHeight);this.syncScroll();this.cursor();
 }
}
