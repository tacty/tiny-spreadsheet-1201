import{mkdirSync as A,readdirSync as B,readFileSync as C,writeFileSync as D}from'node:fs';
const {MAKEFUN_INPUT_DIR:IN='/input',MAKEFUN_OUTPUT_DIR:OUT='/output'}=process.env;
const err=c=>({e:c}),isE=v=>v!==null&&typeof v==='object'&&'e' in v;
const [VAL,NA,NUM,REF,DIV,CIR,NAM]=['#VALUE!','#N/A','#NUM!','#REF!','#DIV/0!','#CIRC!','#NAME?'].map(err);
const NUMRE=/^[+-]?(\d+(\.\d+)?|\.\d+)([eE][+-]?\d+)?%?$/,fin=v=>Number.isFinite(v)?v:NUM;
const toN=v=>isE(v)?v:v===null?0:typeof v==='number'?v:typeof v==='boolean'?(v?1:0):NUMRE.test(v.trim())?parseFloat(v):VAL;
const toS=v=>isE(v)?v:v===null?'':typeof v==='string'?v:typeof v==='boolean'?(v?'TRUE':'FALSE'):+v.toPrecision(15)+'';
const toB=v=>isE(v)?v:v===null?false:typeof v==='boolean'?v:typeof v==='number'?v!==0:(s=>s==='true'?true:s==='false'?false:VAL)(v.toLowerCase());
const rk=v=>typeof v==='number'?0:typeof v==='string'?1:2;
const cmp=(a,b)=>{const f=(v,o)=>v===null?(typeof o==='number'?0:typeof o==='string'?'':false):v;a=f(a,b);b=f(b,a);const p=rk(a),q=rk(b);if(p!==q)return p<q?-1:1;if(p===1){a=a.toLowerCase();b=b.toLowerCase();}return a<b?-1:a>b?1:0;};
const seek=(v,l,m)=>{let f=-1;for(let i=0;i<l.length;i++){const x=l[i];if(x===null||isE(x)||typeof x!==typeof v)continue;const c=cmp(x,v);if(!m&&!c)return i;if(m){if(m>0?c>0:c<0)break;f=i;}}return f;};
const cell=s=>[s.charCodeAt(0)-64,+s.slice(1)];
const TOK=/\s*(?:(\d+(?:\.\d+)?)|("(?:[^"]|"")*")|(\$?[A-Z]\$?\d+(?::\$?[A-Z]\$?\d+)?)(?![\w.(])|([A-Za-z_][\w.]*)|(<>|<=|>=|[-+*/^&=<>%(),]))/y;
function parse(src){const ts=[];let m,i=0;TOK.lastIndex=0;while(TOK.lastIndex<src.length&&(m=TOK.exec(src)))ts.push(m);
const is=v=>ts[i]?.[5]===v;
const chain=(sub,ops)=>()=>{let n=sub();while(ts[i]&&ops.includes(ts[i][5]))n=['b',ts[i++][5],n,sub()];return n;};
function prim(){const t=ts[i++];if(t[1])return ['l',+t[1]];if(t[2])return ['l',t[2].slice(1,-1).replaceAll('""','"')];
if(t[3]){const ps=t[3].replaceAll('$','').split(':').map(cell),a=ps[0],b=ps[1]||a;return ['g',[Math.min(a[0],b[0]),Math.min(a[1],b[1]),Math.max(a[0],b[0]),Math.max(a[1],b[1])],ps.length===1];}
if(t[4]){const w=t[4].toUpperCase(),args=[];if(!is('('))return w==='TRUE'?['l',true]:w==='FALSE'?['l',false]:['l',NAM];for(i++;!is(')');is(',')&&i++)args.push(top());i++;return ['f',w,args];}
const n=top();i++;return n;}
const una=()=>{let n=is('-')?(i++,['b','-',['l',0],una()]):is('+')?(i++,una()):prim();while(is('%')){i++;n=['b','/',n,['l',100]];}return n;};
const top=[['^'],['*','/'],['+','-'],['&'],['=','<>','<','>','<=','>=']].reduce(chain,una);return top();}
const show=v=>isE(v)?v.e:v===null?'0':typeof v==='string'?JSON.stringify(v):typeof v==='boolean'?(v?'TRUE':'FALSE'):String(v);
function book(text){const cells=new Map();
for(const line of text.split('\n')){if(!line)continue;const [ref,s]=line.split('\t'),[c,r]=cell(ref),x={ref};
if(s[0]==='=')x.ast=parse(s.slice(1));else x.v=s[0]==="'"?s.slice(1):s==='TRUE'?true:s==='FALSE'?false:/^-?\d+(\.\d+)?$/.test(s)?+s:s;cells.set(r*32+c,x);}
const get=(c,r)=>{const x=cells.get(r*32+c);if(!x)return null;if('v' in x)return x.v;if(x.busy)return CIR;x.busy=1;x.v=evalN(x.ast);x.busy=0;return x.v;};
const box=n=>n[0]==='g'?n[1]:null;
const vals=g=>{const o=[];for(let r=g[1];r<=g[3];r++)for(let c=g[0];c<=g[2];c++)o.push(get(c,r));return o;};
const toI=n=>{const x=toN(evalN(n));return isE(x)?x:Math.trunc(x);};
const walk=(a,f)=>{for(const n of a){const g=box(n),vs=g?vals(g):[evalN(n)];for(const v of vs){const r=f(v,+!!g);if(isE(r))return r;}}};
const agg=(a,kind)=>{if(!a.length)return VAL;const ns=[];const bad=walk(a,(v,rg)=>{if(isE(v))return v;if(rg){if(typeof v==='number')ns.push(v);}else{const x=toN(v);if(isE(x))return x;ns.push(x);}});if(isE(bad))return bad;if(kind===1&&!ns.length)return DIV;if(kind>1)return ns.length?Math[kind===2?'min':'max'](...ns):0;return fin(ns.reduce((p,q)=>p+q,0)/(kind===1?ns.length:1));};
const cnt=a=>{if(!a.length)return VAL;let n=0;walk(a,(v,rg)=>{if(rg?typeof v==='number':!isE(v)&&(typeof v==='number'||typeof v==='boolean'||(typeof v==='string'&&!isE(toN(v)))))n++;});return n;};
const cat=a=>{if(!a.length)return VAL;let s='';const bad=walk(a,v=>{const t=toS(v);if(isE(t))return t;s+=t;});return isE(bad)?bad:s;};
const edge=(a,left)=>{if(!a.length||a.length>2)return VAL;const t=toS(evalN(a[0]));if(isE(t))return t;const n=a.length===2?toI(a[1]):1;if(isE(n))return n;if(n<0)return VAL;return left?t.slice(0,n):n?t.slice(-n):'';};
const dpart=(a,k)=>{if(a.length!==1)return VAL;const n=toN(evalN(a[0]));if(isE(n))return n;const s=Math.floor(n);if(s<61||s>2958465)return NUM;const d=new Date((s-25569)*864e5);return [d.getUTCFullYear(),d.getUTCMonth()+1,d.getUTCDate()][k];};
const look=a=>{const v=evalN(a[0]);return isE(v)?v:v===null?NA:box(a[1])?v:VAL;};
const at=(g,r,c)=>r<1||c<1?VAL:r>g[3]-g[1]+1||c>g[2]-g[0]+1?REF:get(g[0]+c-1,g[1]+r-1);
const FN={SUM:a=>agg(a,0),AVERAGE:a=>agg(a,1),MIN:a=>agg(a,2),MAX:a=>agg(a,3),COUNT:cnt,CONCAT:cat,
IF:a=>{if(a.length<2||a.length>3)return VAL;const b=toB(evalN(a[0]));return isE(b)?b:b?evalN(a[1]):a.length===3?evalN(a[2]):false;},
VLOOKUP:a=>{if(a.length<3||a.length>4)return VAL;const v=look(a);if(isE(v))return v;const col=toI(a[2]);if(isE(col))return col;const ap=a.length===4?toB(evalN(a[3])):true;if(isE(ap))return ap;const g=a[1][1],k=seek(v,vals([g[0],g[1],g[0],g[3]]),ap?1:0);return k<0?NA:at(g,k+1,col);},
INDEX:a=>{if(a.length<2||a.length>3)return VAL;const g=box(a[0]);if(!g)return VAL;const x=toI(a[1]);if(isE(x))return x;if(a.length===3){const y=toI(a[2]);return isE(y)?y:at(g,x,y);}return g[1]===g[3]&&g[2]>g[0]?at(g,1,x):at(g,x,1);},
MATCH:a=>{if(a.length<2||a.length>3)return VAL;const v=look(a);if(isE(v))return v;const q=a.length===3?toI(a[2]):1;if(isE(q))return q;const g=a[1][1];if(g[3]>g[1]&&g[2]>g[0])return NA;const k=seek(v,vals(g),Math.sign(q));return k<0?NA:k+1;},
LEFT:a=>edge(a,1),RIGHT:a=>edge(a,0),
LEN:a=>{if(a.length!==1)return VAL;const t=toS(evalN(a[0]));return isE(t)?t:t.length;},
DATE:a=>{if(a.length!==3)return VAL;const ys=a.map(n=>toI(n)),e=ys.find(isE);if(e)return e;if(ys[0]<1900||ys[0]>9999)return NUM;const t=ys[0]*12+ys[1]-1,yy=Math.floor(t/12);if(yy<100)return NUM;const s=Date.UTC(yy,t-yy*12,1)/864e5+ys[2]+25568;return s<61||s>2958465?NUM:s;},
YEAR:a=>dpart(a,0),MONTH:a=>dpart(a,1),DAY:a=>dpart(a,2)};
function evalN(n){const k=n[0];if(k==='l')return n[1];if(k==='g')return n[2]?get(n[1][0],n[1][1]):VAL;if(k==='f')return FN[n[1]]?FN[n[1]](n[2]):NAM;
const a=evalN(n[2]);if(isE(a))return a;const b=evalN(n[3]);if(isE(b))return b;const o=n[1];
if(o==='&')return toS(a)+toS(b);
if('+-*/^'.includes(o)){const x=toN(a);if(isE(x))return x;const y=toN(b);if(isE(y))return y;const z=o==='+'?x+y:o==='-'?x-y:o==='*'?x*y:o==='/'?(y===0?DIV:x/y):x===0&&y===0?NUM:x===0&&y<0?DIV:x**y;return typeof z==='number'?fin(z):z;}
const c=cmp(a,b);return o==='='?c===0:o==='<>'?c!==0:o==='<'?c<0:o==='>'?c>0:o==='<='?c<=0:c>=0;}
let out='';for(const [k,x]of cells)if(x.ast)out+=x.ref+'\t'+show(get(k%32,k>>5))+'\n';return out;}
for(const id of B(IN)){const o=OUT+'/'+id;A(o,{recursive:true});D(o+'/values.txt',book(C(IN+'/'+id+'/workbook.txt','utf8')));}
