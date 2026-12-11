/* Mini-runtime per a La Penya FBC: plantilles {{...}}, <sc-if>, <sc-for>, estat i re-render amb morph del DOM */
(function(){
class DCLogic{constructor(p){this.props=p||{};this.state={};}
  setState(u){this.state=Object.assign({},this.state,typeof u==='function'?u(this.state):u);DC.schedule();}}
window.DCLogic=DCLogic;
function get(scope,expr){expr=expr.trim();if(expr==='true')return true;if(expr==='false')return false;if(expr==='null')return null;
  if(/^-?\d+(\.\d+)?$/.test(expr))return +expr;if(/^'.*'$/.test(expr))return expr.slice(1,-1);
  let v=scope;for(const k of expr.split('.')){if(v==null)return undefined;v=v[k];}return v;}
const RX=/\{\{([^}]*)\}\}/g;
function interp(str,scope){const m=str.match(/^\{\{([^}]*)\}\}$/);if(m)return get(scope,m[1]);
  return str.replace(RX,(_,e)=>{const v=get(scope,e);return v==null||v===false?'':String(v);});}
function build(node,scope,out){
  if(node.nodeType===3){out.push(document.createTextNode(node.nodeValue.indexOf('{{')<0?node.nodeValue:interp(node.nodeValue,scope)));return;}
  if(node.nodeType!==1)return;
  const tag=node.tagName.toLowerCase();
  const sc=node.getAttribute('data-sc');
  if(tag==='template'&&sc){const ch=node.content?node.content.childNodes:node.childNodes;
   if(sc==='if'){if(interp(node.getAttribute('value'),scope))for(const c of ch)build(c,scope,out);return;}
   const list=interp(node.getAttribute('list'),scope)||[];const as=node.getAttribute('as');
   list.forEach((it,i)=>{const s=Object.create(scope);s[as]=it;s.index=i;for(const c of ch)build(c,s,out);});return;}
  if(tag==='sc-for'){const list=interp(node.getAttribute('list'),scope)||[];const as=node.getAttribute('as');
    list.forEach((it,i)=>{const s=Object.create(scope);s[as]=it;s.index=i;for(const c of node.childNodes)build(c,s,out);});return;}
  const el=node.namespaceURI==='http://www.w3.org/2000/svg'?document.createElementNS(node.namespaceURI,node.tagName):document.createElement(tag);
  el._ev={};
  for(const a of node.attributes){if(a.name.startsWith('hint-'))continue;
    const ev=a.name.match(/^on(.+)$/i);
    if(ev&&a.value.indexOf('{{')===0){const f=interp(a.value,scope);if(typeof f==='function')el._ev[ev[1].toLowerCase()]=f;continue;}
    const v=a.value.indexOf('{{')<0?a.value:interp(a.value,scope);
    if(a.name==='value'&&(tag==='select'||tag==='input'||tag==='textarea')){el._val=v;continue;}
    if(v===false||v==null)continue;el.setAttribute(a.name,v===true?'':String(v));}
  const kids=[];for(const c of node.childNodes)build(c,scope,kids);kids.forEach(k=>el.appendChild(k));
  out.push(el);}
function applyEv(el,src){const old=el._ev||{};const nw=src._ev||{};
  for(const k in old)if(!nw[k])el['on'+k]=null;for(const k in nw)el['on'+k]=nw[k];el._ev=nw;
  if('_val' in src){el._val=src._val;el.value=src._val==null?'':src._val;}}
function morph(a,b){ // a = DOM viu, b = nou
  if(a.nodeType!==b.nodeType||a.nodeName!==b.nodeName){a.parentNode.replaceChild(b,a);fixTree(b);return;}
  if(a.nodeType===3){if(a.nodeValue!==b.nodeValue)a.nodeValue=b.nodeValue;return;}
  for(const at of [...a.attributes])if(!b.hasAttribute(at.name))a.removeAttribute(at.name);
  for(const at of b.attributes)if(a.getAttribute(at.name)!==at.value)a.setAttribute(at.name,at.value);
  morphKids(a,b);applyEv(a,b);}
function morphKids(a,b){const ak=[...a.childNodes],bk=[...b.childNodes];
  for(let i=0;i<bk.length;i++){if(i<ak.length)morph(ak[i],bk[i]);else{a.appendChild(bk[i]);fixTree(bk[i]);}}
  for(let i=bk.length;i<ak.length;i++)a.removeChild(ak[i]);}
function fixTree(n){if(n.nodeType!==1)return;applyEv(n,n);for(const c of n.children)fixTree(c);}
const DC={comp:null,tpl:null,root:null,pending:false,
  schedule(){if(this.pending)return;this.pending=true;requestAnimationFrame(()=>{this.pending=false;this.render();});},
  render(){const vals=this.comp.renderVals();const frag=document.createElement('div');const out=[];
    for(const c of this.tpl.content.childNodes)build(c,vals,out);out.forEach(n=>frag.appendChild(n));
    if(!this.root.firstChild){morphKids(this.root,frag);}else morphKids(this.root,frag);},
  mount(tplEl,Cls,props,root){this.tpl=tplEl;this.root=root;this.comp=new Cls(props);this.render();if(this.comp.componentDidMount)this.comp.componentDidMount();}};
window.DC=DC;
})();
