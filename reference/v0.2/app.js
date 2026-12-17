(() => {
'use strict';
const mount=document.getElementById('studio'), data=document.getElementById('guide-data');
if(!mount||!data)return;
const MATERIAL='omarchy-linux-reference', VERSION='0.2', SCHEMA='learning-annotations/1', NOTE='learning-note/1', PREFIX='learning-studio:'+MATERIAL+':journal:', MAX=262144, LIMIT=500;
const TOK=/^[A-Za-z0-9][A-Za-z0-9_.:/-]{0,127}$/;
const guid=()=>{const a=crypto.getRandomValues(new Uint8Array(16));return Array.from(a,b=>b.toString(16).padStart(2,'0')).join('')};
const iso=x=>typeof x==='string'&&/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$/.test(x)&&Number.isFinite(Date.parse(x))&&new Date(x).toISOString()===x;
const size=x=>new TextEncoder().encode(x).length;
const own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
const keys=(o,req)=>o!==null&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).length===req.length&&req.every(k=>own(o,k));
const token=x=>typeof x==='string'&&TOK.test(x);
const fields=['revisionId','parent','annotationId','materialId','materialVersion','blockId','createdAt','updatedAt','text','deleted'];
const normalized=o=>{
if(!keys(o,fields)||!token(o.revisionId)||!(o.parent===null||token(o.parent))||!token(o.annotationId)||!token(o.materialId)||!token(o.materialVersion)||!token(o.blockId)||!iso(o.createdAt)||!iso(o.updatedAt)||o.createdAt>o.updatedAt||typeof o.text!=='string'||o.text.length>4000||typeof o.deleted!=='boolean'||(o.deleted?o.text!=='':!o.text.trim()))throw Error('注釈の項目・形式が不正です。');
return Object.fromEntries(fields.map(k=>[k,o[k]]));
};
const canonical=o=>JSON.stringify(o);
const envelope=rows=>({schema:SCHEMA,revisions:rows});
const parse=raw=>{
if(typeof raw!=='string'||size(raw)>MAX)throw Error('JSONは256 KiB以内にしてください。');
const o=JSON.parse(raw);
if(!keys(o,['schema','revisions'])||o.schema!==SCHEMA||!Array.isArray(o.revisions)||o.revisions.length>LIMIT)throw Error('未対応の注釈JSONです。');
return o.revisions.map(normalized);
};
function merge(...lists){
const map=new Map;
for(const r of lists.flat()){
const old=map.get(r.revisionId);
if(old && canonical(old)!==canonical(r))throw Error('同一改訂IDに異なる内容があります。全体を拒否しました。');
map.set(r.revisionId,r);
}
const rows=[...map.values()];
if(rows.length>LIMIT||size(canonical(envelope(rows)))>MAX)throw Error('この試作の上限（500改訂・256 KiB）を超えます。');
const roots=new Map;
for(const r of rows){
 if(r.parent===null){
   if(roots.has(r.annotationId))throw Error('一つの注釈IDに複数の初版があるため、全体を拒否しました。');
   if(r.deleted)throw Error('削除だけの初版は登録できません。');
   roots.set(r.annotationId,r.revisionId);
 }else{
   const p=map.get(r.parent);
   if(!p||p.deleted||['annotationId','materialId','materialVersion','blockId','createdAt'].some(k=>p[k]!==r[k])||p.updatedAt>r.updatedAt)throw Error('親改訂または出典が一致しません。全体を拒否しました。');
 }
 let v=r;const seen=new Set();
 while(v?.parent!==null&&v){if(seen.has(v.revisionId))throw Error('循環した改訂を拒否しました。');seen.add(v.revisionId);v=map.get(v.parent);}
}
return rows.sort((a,b)=>a.revisionId<b.revisionId?-1:a.revisionId>b.revisionId?1:0);
}
const heads=rows=>{const used=new Set(rows.map(r=>r.parent));return rows.filter(r=>!used.has(r.revisionId));};
const node=(tag,txt)=>{const n=document.createElement(tag);if(txt!==undefined)n.textContent=txt;return n};
const btn=(txt,fn)=>{const b=node('button',txt);b.type='button';b.addEventListener('click',fn);return b};
const group=(title,control)=>{const l=node('label',title+' ');l.append(control);return l};
const studio=node('div');studio.className='learning-studio';
const status=node('p','未保存操作なし。');status.setAttribute('role','status');
const error=node('p');error.setAttribute('role','alert');
const persistence=node('p','保存先の確認前です。');
const picker=node('select'), notes=node('textarea'), cards=node('ul'), fieldsPanel=node('div'), preview=node('textarea'), template=node('select'), kind=node('select'), noteSources=node('div'), importFile=node('input'), importSummary=node('p');
const sections=new Map;
let local=[], pending=[], editing=null, incoming=null, baseAtPreview=null, output=null, dirty=false, lastBlock=null;
try {
const g=JSON.parse(data.textContent);
for(const c of g.chapters)for(const b of c.blocks){
if(!token(b.id)||sections.has(b.id))throw Error('教材のブロックIDが欠落または重複しています。');
sections.set(b.id,{...b,chapter:c.title,chapterId:c.id});
const opt=node('option',c.title+' / '+b.title);opt.value=b.id;picker.append(opt);
}
if(!sections.size)throw Error('教材ブロックがありません。');
lastBlock=picker.value;
}catch(e){mount.append(node('p','注釈画面を開始できません。教材はそのまま読めます。 '+e.message));return}
const quarantine=r=>r.materialId!==MATERIAL||r.materialVersion!==VERSION||!sections.has(r.blockId);
const protect=(value)=>{const s=String(value??'');return s.split('\n').map(x=>x.replace(/([\\`*_{}\[\]()<>#+.!|~-])/g,'\\$1')).join('\n');};
function set(s,e=''){status.textContent=s;error.textContent=e}
function read(){
 const st=window.localStorage, a=[];
 const scan=()=>{const k=[];for(let i=0;i<st.length;i++){const key=st.key(i);if(key?.startsWith(PREFIX))k.push(key);}return [...new Set(k)].sort();};
 const names=scan();if(names.length>LIMIT)throw Error('ブラウザー内の保存件数が試作上限を超えています。');
 for(const k of names){const s=st.getItem(k);if(s===null)throw Error('照合中に保存先が変更されました。再取得してください。');a.push(parse(s));}
 if(canonical(names)!==canonical(scan()))throw Error('照合中に他のタブが保存しました。再取得してください。');
 return merge(...a);
}
function dest(){
 const scope=location.protocol==='file:'?'ローカルHTML（ブラウザーによって保存不可・別扱い）':location.origin;
 return '保存先：このブラウザーの localStorage（'+scope+'）。永続性・端末間同期・アプリ埋め込み内は未保証。大切な記録はJSONを別途保管。';
}
function reload(initial=false){
 try{local=read();persistence.textContent=dest()+' 再取得：'+local.length+'改訂。';set(initial?'保存先を読み取りました。':'ブラウザー保存を読み直しました。編集中の入力は保持しています。');}
 catch(e){persistence.textContent=dest()+' 読み取り不可／未確認。';set('未確認。既知の画面内データは保持しています。',e.message);}
 render();
}
function all(){return merge(local,pending);}
function currentBlock(id){
 if(!sections.has(id))return;
 picker.value=id;lastBlock=id;editing=null;notes.value='';notes.focus();render();
}
mount.addEventListener('learning-target',ev=>{if(!dirty)currentBlock(ev.detail?.blockId);else set('ブロックを切り替えませんでした。','編集中の注釈を追加するか、取消してください。');});
studio.append(node('h2','学習注釈・ノート工房（限定試作）'),node('p','教材本文は変更しません。注釈は教材版・ブロックに固定されます。正確な文字範囲、図の上への書き込み、手書き、Memo-Nexus接続は未実装。'),persistence,status,error);
notes.rows=4;notes.maxLength=4000;notes.placeholder='生のテキストとして保持。パスワード等は書かないでください。';
notes.addEventListener('input',()=>{dirty=true;set('未保存の入力があります。')});
const stage=btn('注釈の追加・編集を作業中の記録へ',()=>{
 try{
 const val=notes.value;if(!val.trim()||val.length>4000)throw Error('1〜4000文字の注釈を入力してください。');
 const now=new Date().toISOString(), old=editing?all().find(r=>r.revisionId===editing):null;
 if(editing&&(!old||!heads(all()).some(r=>r.revisionId===old.revisionId)||quarantine(old)||old.deleted))throw Error('編集元が変わりました。入力を控え、一覧から選び直してください。');
 const r=old?{...old,revisionId:guid(),parent:old.revisionId,updatedAt:now,text:val}:{revisionId:guid(),parent:null,annotationId:guid(),materialId:MATERIAL,materialVersion:VERSION,blockId:picker.value,createdAt:now,updatedAt:now,text:val,deleted:false};
 const checked=normalized(r);merge(local,pending,[checked]);pending.push(checked);
 editing=null;notes.value='';dirty=false;set('作業中の記録に反映。ブラウザーへは未保存です。');render();
 }catch(e){set('注釈を反映していません。',e.message)}
});
const cancel=btn('編集中の入力を取消',()=>{editing=null;notes.value='';dirty=false;set('編集中の入力を取り消しました。作業中の記録は保持。');render()});
studio.append(group('教材ブロック',picker),group('個人注釈（4,000文字以内）',notes),stage,cancel,node('h3','注釈一覧'),cards);
picker.addEventListener('change',()=>{if(editing||dirty){picker.value=lastBlock;set('編集中は出典を変えられません。','注釈を反映または取消してください。');}else{lastBlock=picker.value;render();}});
function render(){
 invalidateNote();
 let rows;
 try{rows=heads(all())}catch(e){set('注釈一覧の照合に失敗しました。',e.message);return;}
 cards.replaceChildren();
 const counts=new Map;
 for(const r of rows)counts.set(r.annotationId,1+(counts.get(r.annotationId)??0));
 for(const r of rows) {
 const conflict=counts.get(r.annotationId)>1;
 if(r.deleted&&!conflict)continue;
 const li=node('li');const q=quarantine(r);
 li.append(node('strong',(q?'参照保留｜':'')+(conflict?'競合候補｜':'')+(r.deleted?'削除改訂｜':'')+(q?r.blockId:sections.get(r.blockId).title)),node('p',r.deleted?'削除記録（他の候補は保持）':r.text),node('small',r.materialId+' @ '+r.materialVersion+' / '+r.blockId+'　更新 '+r.updatedAt));
 if(!q&&!r.deleted&&!conflict){
 li.append(btn('編集',()=>{if(dirty){set('編集中の入力を反映または取消してください。');return;}editing=r.revisionId;picker.value=r.blockId;lastBlock=r.blockId;notes.value=r.text;invalidateNote();notes.focus();set('注釈を編集中。まだ変更は保存されていません。');}),btn('削除を準備',()=>{
 try{const expected=r.revisionId;const confirmBtn=btn('この注釈の削除を作業中の記録に追加',()=>{
 try{if(dirty||editing)throw Error('編集中の注釈を反映または取消してください。');
 if(!heads(all()).some(x=>x.revisionId===expected))throw Error('対象が変わりました。');
 const del=normalized({...r,revisionId:guid(),parent:expected,updatedAt:new Date().toISOString(),text:'',deleted:true});merge(local,pending,[del]);pending.push(del);set('削除は未保存です。過去改訂は履歴に残ります。');render();
 }catch(e){set('削除を反映していません。',e.message)}
 });li.append(confirmBtn);confirmBtn.focus();}catch(e){set('削除を準備できません。',e.message)}
 }));
 }
 cards.append(li);
 }
 if(!cards.children.length)cards.append(node('li','注釈はありません。'));
 noteSources.replaceChildren();
 for(const r of rows.filter(r=>!r.deleted&&!quarantine(r)&&counts.get(r.annotationId)===1)){
 const c=node('input');c.type='checkbox';c.value=r.revisionId;
 noteSources.append(group(sections.get(r.blockId).title+'：'+r.text.slice(0,45),c));
 }
 studio.querySelector('[data-working]').textContent='作業中の未保存改訂：'+pending.length+'件'+(dirty?'／未反映の入力あり':'')+'。';
}
const working=node('p');working.dataset.working='';
studio.append(working);
studio.append(btn('ブラウザーに保存し、再取得・照合',()=>{
 if(dirty){set('未反映の入力は保存できません。','先に注釈を作業中の記録へ反映するか、取消してください。');return;}
 if(!pending.length){set('新たに保存する改訂はありません。');return;}
 let attempted=false;
 try{
 const st=window.localStorage, remote=read(), checked=merge(remote,pending);
 const remoteIds=new Set(remote.map(r=>r.revisionId));const delta=checked.filter(r=>!remoteIds.has(r.revisionId));
 const raw=canonical(envelope(delta));
 if(delta.length){
 const key=PREFIX+guid();if(st.getItem(key)!==null)throw Error('保存識別子が衝突しました。再試行してください。');
 attempted=true;st.setItem(key,raw);if(st.getItem(key)!==raw)throw Error('保存したバイト列を同じ値として読み直せません。');
 }
 const back=read();const actual=new Map(back.map(r=>[r.revisionId,canonical(r)]));
 if(!pending.every(r=>actual.get(r.revisionId)===canonical(r)))throw Error('保存した改訂の再取得結果が一致しません。');
 local=back;pending=[];persistence.textContent=dest()+' 再取得照合：'+new Date().toISOString()+'、'+back.length+'改訂。';
 const hv=heads(back), conflict=new Set(hv.map(r=>r.annotationId)).size!==hv.length;
 set(conflict?'保存・再取得照合済み。ただし競合枝あり。自動採用しません。':'保存・再取得照合済み。再起動・物理媒体への永続性は未確認。');render();
 }catch(e){set(attempted?'保存の確定状況は未確認。未保存作業は保持しています。':'今回の保存は確定していません。未保存作業は保持しています。',e.message);}
}),btn('ブラウザーから再取得',()=>reload()));
window.addEventListener('storage',e=>{if(e.key===null||e.key?.startsWith(PREFIX))set('別タブの変更を検知。自動上書きしません。必要なら再取得してください。')});
function download(text,filename,mime){
 const a=node('a'), u=URL.createObjectURL(new Blob([text],{type:mime+';charset=utf-8'}));a.href=u;a.download=filename;studio.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),30000);
}
studio.append(node('h3','注釈のJSON退避・復元'),btn('作業中も含めた注釈JSONを書き出す',()=>{try{
 if(dirty)throw Error('未反映の入力はJSONに含まれません。先に反映または取消してください。');
 download(JSON.stringify(envelope(all()),null,0),'omarchy-annotations.json','application/json');set('JSONのダウンロードを要求しました。保存先は端末側で確認してください。');
 }catch(e){set('書き出せませんでした。',e.message)}}));
importFile.type='file';importFile.accept='.json,application/json';
let ticket=0;
function invalidateImport(){incoming=null;baseAtPreview=null;importSummary.textContent='';}
importFile.addEventListener('change',async()=>{const req=++ticket;invalidateImport();const f=importFile.files?.[0];if(!f)return;
 try{
 if(f.size>MAX)throw Error('JSONは256 KiB以内にしてください。');
 const raw=await f.text();if(req!==ticket)return;const input=parse(raw), before=all(), after=merge(before,input);
 incoming=input;baseAtPreview=canonical(envelope(before));const current=heads(after), counts=new Set(current.map(r=>r.annotationId)).size;
 importSummary.textContent='確認候補：追加 '+(after.length-before.length)+'改訂、参照保留 '+current.filter(quarantine).length+'件、競合枝 '+(current.length-counts)+'件。既存改訂は消しません。';set('内容の形式を確認しました。まだ取り込んでいません。');
 }catch(e){if(req===ticket)set('不正または未対応のJSONです。既存記録は変更しません。',e.message)}
});
studio.append(group('注釈JSON（ノートJSONとは別形式）',importFile),importSummary,btn('確認候補を作業中の記録に追加',()=>{
 try{if(!incoming)throw Error('先に注釈JSONを選んでください。');
 if(dirty)throw Error('入力中の注釈を先に反映または取消してください。');
 const base=all();if(canonical(envelope(base))!==baseAtPreview)throw Error('確認後に作業記録が変わりました。ファイルを選び直してください。');
 const after=merge(base,incoming), known=new Set(base.map(r=>r.revisionId));pending.push(...after.filter(r=>!known.has(r.revisionId)));invalidateImport();importFile.value='';
 set('追加候補を作業中の記録へ反映。ブラウザーへは未保存です。');render();
 }catch(e){set('取り込んでいません。',e.message)}
}));
const templates={
 study:['学習ノート',['要点','自分の言葉で説明','次の確認事項']],
 experiment:['実験・検証ノート',['目的','実行前の予想','実行結果','考察','次の確認事項']],
 recovery:['障害・復旧記録',['症状','環境','切り分け','対応','再確認・残件']],
 review:['復習カード',['問い','答え','次の復習']]
};
for(const [k,[name]] of Object.entries(templates)){const o=node('option',name);o.value=k;template.append(o)}
for(const [k,n] of [['md','Markdown'],['txt','プレーンテキスト'],['json','JSON']]){const o=node('option',n);o.value=k;kind.append(o)}
let inputs=[];
function form(){
 inputs=templates[template.value][1].map(label=>{const v=node('textarea');v.rows=2;v.maxLength=1500;v.addEventListener('input',invalidateNote);return [label,v]});
 fieldsPanel.replaceChildren(...inputs.map(([l,e])=>group(l,e)));invalidateNote();
}
preview.readOnly=true;preview.rows=10;preview.setAttribute('aria-label','生成前プレビュー');
const useText=node('input'), useCommand=node('input'), useRef=node('input');for(const i of [useRef,useText,useCommand])i.type='checkbox';useRef.checked=true;
function invalidateNote(){output=null;preview.value='';}
template.addEventListener('change',form);kind.addEventListener('change',invalidateNote);picker.addEventListener('change',invalidateNote);
noteSources.addEventListener('change',invalidateNote);[useRef,useText,useCommand].forEach(x=>x.addEventListener('change',invalidateNote));
function makeNote(){
 const b=sections.get(picker.value), selected=new Set([...noteSources.querySelectorAll(':checked')].map(x=>x.value));
 const note={schema:NOTE,template:template.value,title:templates[template.value][0],generatedAt:new Date().toISOString(),fields:Object.fromEntries(inputs.map(([l,e])=>[l,e.value])),sources:[],annotations:[]};
 if(b&&(useRef.checked||useText.checked||useCommand.checked)){
 const r={materialId:MATERIAL,materialVersion:VERSION,sectionId:b.chapterId,blockId:b.id,title:b.title};
 if(useText.checked)r.explanation=b.text;
 if(useCommand.checked&&typeof b.command==='string')r.command=b.command;
 note.sources.push(r);
 }
 for(const r of heads(all())) if(selected.has(r.revisionId)&&!r.deleted&&!quarantine(r))note.annotations.push({...r});
 return note;
}
function textNote(n,md){
 const enc=md?protect:x=>String(x??'');
 const h=md?'## ':'';
 const sections=[(md?'# ':'')+enc(n.title),...Object.entries(n.fields).map(([k,v])=>h+enc(k)+'\n'+enc(v))];
 for(const r of n.sources)sections.push(h+enc('教材参照：'+r.title)+'\n'+enc(r.materialId+' @ '+r.materialVersion+' / '+r.sectionId+' / '+r.blockId)+(r.explanation?'\n'+enc(r.explanation):'')+(r.command?'\n'+enc('コマンド：'+r.command):''));
 for(const r of n.annotations)sections.push(h+'個人注釈\n'+enc(r.materialId+' @ '+r.materialVersion+' / '+r.blockId)+'\n'+enc(r.text));
 return sections.join('\n\n')+'\n';
}
studio.append(node('h3','学習ノートを組み立てる'),group('テンプレート',template),fieldsPanel,group('選んだ教材の参照IDを含める',useRef),group('選んだ教材の解説を含める',useText),group('選んだ教材のコマンドを含める（存在時）',useCommand),node('h4','取り込む個人注釈'),noteSources,group('出力形式',kind),btn('生成前プレビューを表示',()=>{
 try{const n=makeNote();output=kind.value==='json'?JSON.stringify(n,null,2)+'\n':textNote(n,kind.value==='md');preview.value=output;set('プレビューを作成しました。まだ出力していません。');}
 catch(e){set('プレビューを作成できません。',e.message)}
}),preview,btn('表示中のプレビューを書き出す',()=>{if(!output){set('先に生成前プレビューを表示してください。');return;}download(output,'omarchy-learning-note.'+kind.value,kind.value==='json'?'application/json':'text/plain');set('ダウンロードを要求しました。端末側で確認してください。');}));
form();mount.append(studio);reload(true);
})();
