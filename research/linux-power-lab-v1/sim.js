'use strict';
function createLab(){
 const seed={'/':'d','/home':'d','/home/student':'d','/home/student/notes':'d','/home/student/notes/readme.txt':'Linux sandbox\nPractice without changing a real computer.','/home/student/notes/errors.log':'ready\nerror: sample\nready'};
 let fs,cwd,modes;
 const reset=()=>{fs=new Map(Object.entries(seed));modes=new Map();cwd='/home/student'};
 reset();
 const path=(p)=>{let a=[];for(const k of (p.startsWith('/')?p:cwd+'/'+p).split('/')){if(k==='..')a.pop();else if(k&&k!=='.')a.push(k)}return '/'+a.join('/')};
 const parent=p=>p.substring(0,p.lastIndexOf('/'))||'/';
 const allowed=p=>p.startsWith('/home/student/');
 const exists=p=>fs.has(p);
 const list=p=>[...fs.keys()].filter(q=>q!==p&&parent(q)===p).sort().map(q=>q.split('/').pop()+(fs.get(q)==='d'?'/':'')).join('\n');
 const mode=p=>modes.get(p)||(fs.get(p)==='d'?'755':'644');
 const permissions=()=>Object.fromEntries([...fs.keys()].sort().map(p=>[p,mode(p)]));
 const view=()=>Object.fromEntries([...fs].sort((a,b)=>a[0].localeCompare(b[0])));
 const err=(s)=>{throw new Error(s)};
 function run(line){
   const before=view(), beforeMode=permissions();let stdout='',stderr='',status=0;
   try {
     if(line.length>300)err('入力上限は300文字');
     if(/[|&;<>`$\\\r\n]/.test(line))err('パイプ、展開、リダイレクト、複合コマンドは対象外です');
     if(!line.trim())err('コマンドを入力してください');
     const words=line.trim().match(/"[^"]*"|'[^']*'|[^\s"'\x00-\x1f]+/g)||[];
     if(!/^(?:"[^"]*"|'[^']*'|[^\s"'\x00-\x1f]+)(?:\s+(?:"[^"]*"|'[^']*'|[^\s"'\x00-\x1f]+))*$/.test(line.trim()))err('引用符または空白を確認してください');
     const [cmd,...args]=words.map(x=>/^["']/.test(x)?x.slice(1,-1):x), a=args[0], p=path(a||'.'), b=args[1], q=path(b||'.');
     const max=(n)=>{if(args.length>n)err('引数が多すぎます')};
     const exactly=(n)=>{if(args.length!==n||args.some(x=>!x))err('引数が不足または過剰です')};
     const simple=()=>{if(args.some(x=>x.startsWith('-')))err('そのオプションはこの教材では未対応です')};
     const file=(p)=>{if(!exists(p)||fs.get(p)==='d')err('ファイルが見つかりません: '+p);if(!(Number(mode(p)[0])&4))err('模擬の所有者には読取り権限がありません: '+p);return fs.get(p)};
     const target=(p)=>{if(!allowed(p))err('変更は /home/student/ の下に限ります');if(fs.get(parent(p))!=='d')err('親ディレクトリがありません');if(fs.size>=64&&!exists(p))err('仮想ファイル数の上限です')};
     switch(cmd){
       case 'whoami':max(0);stdout='student';break;
       case 'ps':max(0);stdout='PID  COMMAND (模擬固定表)\n  1  init-lab\n  2  training-terminal';break;
       case 'chmod':exactly(2);{if(!/^[0-7]{3}$/.test(a))err('3桁の8進数を指定してください（例：600）');target(q);if(!exists(q)||fs.get(q)==='d')err('模擬ファイルだけ変更できます');modes.set(q,a);}break;
       case 'pwd':max(0);stdout=cwd;break;
       case 'ls':max(1);simple();if(!exists(p))err('見つかりません: '+p);stdout=fs.get(p)==='d'?list(p):p.split('/').pop();break;
       case 'cd':max(1);simple();if(!a){cwd='/home/student';break}if(fs.get(p)!=='d')err('ディレクトリが見つかりません: '+p);cwd=p;break;
       case 'cat':exactly(1);simple();stdout=file(p);break;
       case 'head':case 'tail':exactly(1);simple();{const rows=file(p).split('\n');stdout=(cmd==='head'?rows.slice(0,10):rows.slice(-10)).join('\n')}break;
       case 'grep':exactly(2);simple();stdout=file(q).split('\n').filter(x=>x.includes(a)).join('\n');if(!stdout)status=1;break;
       case 'wc':exactly(1);simple();{const x=file(p);stdout=[(x.match(/\n/g)||[]).length,(x.match(/\S+/g)||[]).length,new TextEncoder().encode(x).length,p].join(' ')}break;
       case 'find':max(1);simple();if(!exists(p))err('見つかりません: '+p);stdout=[...fs.keys()].filter(x=>x===p||x.startsWith(p==='/'?'/':p+'/')).sort().join('\n');break;
       case 'echo':stdout=args.join(' ');break;
       case 'mkdir':case 'touch':exactly(1);simple();target(p);if(exists(p)&&!(cmd==='touch'&&fs.get(p)!=='d'))err('既存項目があります');if(!exists(p))fs.set(p,cmd==='mkdir'?'d':'');break;
       case 'cp':case 'mv':exactly(2);simple();{const x=file(p);if(cmd==='mv')target(p);target(q);if(exists(q))err('上書きは行いません');fs.set(q,x);if(cmd==='mv'){modes.set(q,mode(p));modes.delete(p);fs.delete(p)}}break;
       case 'rm':exactly(1);simple();if(!exists(p)||fs.get(p)==='d')err('模擬ファイルだけ削除できます');target(p);fs.delete(p);modes.delete(p);break;
       default:err('このコマンドは仮想工房の対象外です: '+cmd);
     }
   } catch(e){status=2;stderr=e.message}
   const after=view(), afterMode=permissions(), changed=[...new Set([...Object.keys(before),...Object.keys(after)])].filter(k=>before[k]!==after[k]||beforeMode[k]!==afterMode[k]).map(k=>(k in before?(k in after?'変更 ':'削除 '):'追加 ')+k);
   return {stdout,stderr,status,cwd,changed,after,permissions:afterMode};
 }
 return {run,view,permissions,reset,cwd:()=>cwd};
}
if(typeof module==='object') module.exports={createLab};
