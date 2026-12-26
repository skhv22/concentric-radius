import {corners, deriveRadii, hasRadius, normalizeRadii, resolveCorner, type Radii, type Insets} from './core.js';

export type RadiusMode = 'padding' | 'geometry';
export type RadiusSource = 'nearest-rounded' | 'parent' | HTMLElement;
export interface AutoRadiusOptions {
  mode?: RadiusMode;
  strategy?: 'auto' | 'strict' | 'preserve';
  source?: RadiusSource;
  minRadius?: number;
  observe?: boolean;
  debug?: boolean;
  epsilon?: number;
}
export interface RadiusController { refresh(element?: Element): void; disconnect(): void }
type Root = Document | ShadowRoot | HTMLElement;
const properties = ['border-top-left-radius','border-top-right-radius','border-bottom-right-radius','border-bottom-left-radius'] as const;
const attribute = 'data-auto-radius';
const minimumAttribute = 'data-radius-min';
const strategyAttribute = 'data-radius-strategy';
const owners = new WeakMap<HTMLElement, Registry>();
const registries = new WeakMap<Root, Registry>();
const html = (e: Element): e is HTMLElement => e.namespaceURI === 'http://www.w3.org/1999/xhtml' && 'style' in e;
const parent = (e: Element) => e.parentElement;
type Inline = {value:string; priority:string};
const inline = (e: HTMLElement): Inline[] => properties.map(p=>({value:e.style.getPropertyValue(p),priority:e.style.getPropertyPriority(p)}));
const equal = (a:Inline,b:Inline) => a.value === b.value && a.priority === b.priority;
interface Target {
  element:HTMLElement;
  options:AutoRadiusOptions;
  authored:Inline[];
  baseline?:Radii;
  written?:Inline[];
  expected?:Radii;
  blocked:boolean;
  observed:Set<Element>;
  manual:boolean;
  diagnostic?:string;
}
interface Read {
  rect:DOMRect;
  size:{width:number;height:number};
  radius:Radii|null;
  inset:Insets;
  transformed:boolean;
  shape:boolean;
  box:boolean;
  cascade:boolean;
}
function read(e:Element):Read {
  const view = e.ownerDocument.defaultView!;
  const s = view.getComputedStyle(e);
  const rect = e.getBoundingClientRect();
  const px = (p:string) => Number(s.getPropertyValue(p).replace(/px$/,''));
  const inset = {left:px('padding-left')+px('border-left-width'),right:px('padding-right')+px('border-right-width'),top:px('padding-top')+px('border-top-width'),bottom:px('padding-bottom')+px('border-bottom-width')};
  const transformed = ['transform','translate','rotate','scale','perspective'].some(p => {
    const v=s.getPropertyValue(p); return v !== '' && v !== 'none';
  }) || !['','1','normal','100%'].includes(s.getPropertyValue('zoom'));
  const width = px('width'), height = px('height');
  const computedSize = Number.isFinite(width) && Number.isFinite(height) && s.width.endsWith('px') && s.height.endsWith('px');
  // Computed local dimensions avoid viewport scaling in contextual mode.
  const size = computedSize ? {
    width:width+(s.boxSizing === 'border-box' ? 0 : inset.left+inset.right),
    height:height+(s.boxSizing === 'border-box' ? 0 : inset.top+inset.bottom)
  } : {width:rect.width,height:rect.height};
  const box = e.isConnected && s.display !== 'contents' && s.display !== 'none' && e.getClientRects().length === 1 && rect.width > 0 && rect.height > 0 && size.width > 0 && size.height > 0;
  const values = properties.map(p=>resolveCorner(s.getPropertyValue(p),size));
  const radius = values.every(v=>v !== null) ? {tl:values[0]!,tr:values[1]!,br:values[2]!,bl:values[3]!} : null;
  const shape = ['corner-shape','corner-top-left-shape','corner-top-right-shape','corner-bottom-right-shape','corner-bottom-left-shape'].every(p=>{
    const v=s.getPropertyValue(p);return !v || v.split(/\s+/).every(x=>x === 'round' || x === 'superellipse(1)');
  });
  const cascade = e.getAnimations?.().some(a=>{
    const effect = a.effect;
    return effect && 'getKeyframes' in effect && (effect as KeyframeEffect).getKeyframes().some(k=>Object.keys(k).some(p=>/border.*radius/i.test(p)));
  }) ?? false;
  return {rect,size,radius,inset,transformed,shape,box,cascade};
}
function rootContains(root:Root,e:Element):boolean {
  return root.contains(e) && e.getRootNode() === (root.nodeType === 1 ? root.getRootNode() : root);
}
function report(t:Target,message?:string) {
  if (message && message !== t.diagnostic && t.options.debug) console.warn('[Concentric]',message,t.element);
  t.diagnostic=message;
}
class Registry {
  readonly targets = new Map<HTMLElement,Target>();
  private dirty = new Set<Target>();
  private subscriptions = new Map<Element,Set<Target>>();
  private authoredMutations = new WeakMap<Element,string|null>();
  private resize?:ResizeObserver;
  private mutation?:MutationObserver;
  private frame:number|null=null;
  private active=true;
  private declarative=false;
  private defaults:AutoRadiusOptions={};
  private view:Window & typeof globalThis;
  private doc:Document;
  constructor(readonly root:Root, readonly observed:boolean) {
    this.doc=root.nodeType === 9 ? root as Document : root.ownerDocument!;
    if (!this.doc.defaultView) throw new Error('Concentric requires a document with a window');
    this.view=this.doc.defaultView;
    if (observed) {
      if (this.view.ResizeObserver) this.resize=new this.view.ResizeObserver(entries=>{
        for(const entry of entries) for(const t of this.subscriptions.get(entry.target) ?? []) this.mark(t);
      });
      if (this.view.MutationObserver) {
        this.mutation=new this.view.MutationObserver(records=>this.mutate(records));
        // Observe the style root, including theme ancestors outside an HTMLElement scope.
        this.mutation.observe(root.nodeType === 1 ? root.getRootNode() : root,{subtree:true,childList:true,attributes:true,attributeFilter:['class','style','id',attribute,minimumAttribute,strategyAttribute,'data-radius-root','data-theme','data-state','data-color-scheme','hidden','dir']});
      }
      this.view.addEventListener('resize',this.invalidate);
      this.doc.fonts?.addEventListener('loadingdone',this.invalidate);
      for(const event of ['scroll','transitionend','animationend','animationcancel','transitioncancel']) this.root.addEventListener(event,this.onEvent,true);
    }
  }
  private invalidate=()=>this.refresh();
  private onEvent=(event:Event)=>{
    if (event.type === 'scroll') {
      for(const t of this.targets.values()) if(this.mode(t)==='geometry') this.mark(t);
    } else this.refresh(event.target instanceof this.view.Element ? event.target : undefined);
  };
  private mode(t:Target):RadiusMode {return t.element.getAttribute(attribute)==='geometry' ? 'geometry' : t.element.getAttribute(attribute)==='padding' ? 'padding' : t.options.mode ?? 'padding';}
  enable(options:AutoRadiusOptions) {
    if(this.declarative)return;
    this.declarative=true;this.defaults=options;
    this.scan(this.root);
  }
  private scan(node:Root|Element) {
    if(node.nodeType===1) this.discover(node as Element);
    for(const e of node.querySelectorAll('['+attribute+']')) this.discover(e);
  }
  private discover(e:Element) {
    if(!html(e)||!rootContains(this.root,e))return;
    if(e.hasAttribute(attribute)&&e.getAttribute(attribute)!=='off') this.add(e,this.defaults,false);
    else { const t=this.targets.get(e); if(t&&!t.manual)this.remove(t); }
  }
  add(element:HTMLElement,options:AutoRadiusOptions,manual:boolean):Target|undefined {
    if(owners.has(element)){
      const existing=this.targets.get(element);
      if(!existing&&options.debug)console.warn('[Concentric] target already owned',element);
      return undefined;
    }
    const t:Target={element,options,authored:inline(element),blocked:false,observed:new Set(),manual};
    owners.set(element,this);this.targets.set(element,t);this.mark(t);return t;
  }
  private mark(t:Target) {
    if(!this.active)return;
    this.dirty.add(t);
    // A changed auto-radius source invalidates all registered descendants.
    for(const dependent of this.subscriptions.get(t.element) ?? []) this.dirty.add(dependent);
    if(this.frame===null) this.frame=this.view.requestAnimationFrame(()=>{this.frame=null;this.flush();});
  }
  refresh(element?:Element) {
    for(const t of this.targets.values()) if(!element||element===t.element||element.contains(t.element)||t.observed.has(element)) this.mark(t);
  }
  private mutate(records:MutationRecord[]) {
    const styleWrites=new Set<Element>();
    for(const m of records) {
      if(m.type==='attributes'){
        const e=m.target as Element;
        if(m.attributeName==='style'&&this.authoredMutations.has(e)&&this.authoredMutations.get(e)===e.getAttribute('style')){styleWrites.add(e);continue;}
        if(this.declarative&&m.attributeName===attribute)this.discover(e);
        this.refresh(e);
      }else{
        if(this.declarative)for(const n of m.addedNodes)if(n.nodeType===1)this.scan(n as Element);
        for(const t of this.targets.values()){
          if(!rootContains(this.root,t.element)){if(!t.manual)this.remove(t);else this.mark(t);}
          else if(m.target===t.element|| (m.target as Node).contains(t.element))this.mark(t);
        }
      }
    }
    for(const e of styleWrites)this.authoredMutations.delete(e);
  }
  private track(t:Target,next:Set<Element>) {
    for(const e of t.observed)if(!next.has(e)){
      const set=this.subscriptions.get(e);set?.delete(t);
      if(!set?.size){this.subscriptions.delete(e);this.resize?.unobserve(e);}
    }
    for(const e of next)if(!t.observed.has(e)){
      let set=this.subscriptions.get(e);
      if(!set){set=new Set();this.subscriptions.set(e,set);this.resize?.observe(e,{box:'border-box'});}
      set.add(t);
    }
    t.observed=next;
  }
  private flush() {
    if(!this.active)return;
    const cache=new Map<Element,Read>();
    const get=(e:Element)=>{let r=cache.get(e);if(!r){r=read(e);cache.set(e,r);}return r;};
    const results=new Map<HTMLElement,Radii>();
    const disabled:Target[]=[];
    const depths=(e:Element)=>{let n=0;for(let p=parent(e);p;p=parent(p))n++;return n;};
    const batch=[...this.dirty].sort((a,b)=>depths(a.element)-depths(b.element));this.dirty.clear();
    for(const t of batch) {
      const e=t.element;
      if(!this.targets.has(e))continue;
      if(e.getAttribute(attribute)==='off'){disabled.push(t);report(t,'disabled');continue;}
      if(t.written && !inline(e).every((v,i)=>equal(v,t.written![i]))){t.blocked=true;}
      else if(!t.written)t.authored=inline(e);
      if(t.blocked){report(t,'external inline radius edit; ownership relinquished until detach');continue;}
      if(!rootContains(this.root,e)){this.track(t,new Set());report(t,'detached');continue;}
      const chain:Element[]=[];for(let p=parent(e);p;p=parent(p))chain.push(p);
      this.track(t,new Set([e,...chain]));
      const target=get(e);
      if(!target.box){report(t,'target has no single measurable box');continue;}
      if(!t.written && target.radius)t.baseline=target.radius;
      const strategy=e.getAttribute(strategyAttribute) ?? t.options.strategy ?? 'auto';
      if(strategy==='preserve'){disabled.push(t);continue;}
      if(strategy!=='auto' && strategy!=='strict'){report(t,'invalid radius strategy');continue;}
      if(target.cascade || t.authored.some(v=>v.priority==='important')){report(t,'radius cascade conflict');continue;}
      if(t.written&&t.expected&&target.radius&&corners.some(k=>Math.abs(target.radius![k].x-t.expected![k].x)>0.05||Math.abs(target.radius![k].y-t.expected![k].y)>0.05)){report(t,'computed radius differs from owned inline value (cascade conflict)');continue;}
      const configured=t.options.source ?? 'nearest-rounded';
      const sourceRadius=(p:Element)=>results.get(p as HTMLElement)??get(p).radius;
      let source:Element|undefined;
      if(configured==='parent')source=chain[0];
      else if(configured!=='nearest-rounded')source=chain.includes(configured)?configured:undefined;
      else for(const p of chain){
        const r=get(p);if(!r.box)continue;
        if(p.hasAttribute('data-radius-root')){source=p;break;}
        const radius=sourceRadius(p);
        if(!radius){report(t,'unsupported ancestor radius');break;}
        if(hasRadius(normalizeRadii(radius,r.size))){source=p;break;}
      }
      if(!source||!html(source)){report(t,'no supported rounded ancestor');continue;}
      const s=get(source),r=sourceRadius(source);
      if(!s.box||!r){report(t,'unsupported source box or radius');continue;}
      let inset=s.inset;
      if(this.mode(t)==='geometry'){
        if(!target.shape||!s.shape||[e,...chain].some(p=>get(p).transformed)){report(t,'transformed or non-round geometry');continue;}
        inset={left:target.rect.left-s.rect.left,right:s.rect.right-target.rect.right,top:target.rect.top-s.rect.top,bottom:s.rect.bottom-target.rect.bottom};
      }
      try {
        const rawMinimum=e.getAttribute(minimumAttribute);
        const minimum=rawMinimum===null ? t.options.minRadius ?? 0 : /^\s*(?:\d+(?:\.\d*)?|\.\d+)(?:px)?\s*$/.test(rawMinimum) ? Number(rawMinimum.trim().replace(/px$/,'')) : NaN;
        if(!Number.isFinite(minimum)){report(t,'invalid data-radius-min; expected nonnegative CSS pixels');continue;}
        const output=deriveRadii(r,s.size,target.size,inset,minimum);
        if(strategy==='auto' && t.baseline){
          const strict=deriveRadii(r,s.size,target.size,inset);
          for(const k of corners){
            if(strict[k].x===0 || strict[k].y===0){
              const original=t.baseline[k];
              output[k]={x:Math.max(minimum,original.x),y:Math.max(minimum,original.y)};
            }
          }
        }
        results.set(e,normalizeRadii(output,target.size));report(t);
      } catch {report(t,'invalid radius or inset geometry');}
    }
    // All layout reads above; writes occur only here.
    for(const t of disabled)this.restore(t);
    for(const [e,r] of results){
      const t=this.targets.get(e)!;
      const epsilon=t.options.epsilon ?? 0.01;
      if(t.written&&t.expected&&corners.every(k=>Math.abs(t.expected![k].x-r[k].x)<epsilon&&Math.abs(t.expected![k].y-r[k].y)<epsilon))continue;
      corners.forEach((k,i)=>e.style.setProperty(properties[i],r[k].x+'px '+r[k].y+'px'));
      t.written=inline(e);t.expected=r;
      this.authoredMutations.set(e,e.getAttribute('style'));
      // Verify the effective cascade on the following frame, not during writes.
      this.mark(t);
    }
  }
  private restore(t:Target){
    if(t.written){
      const current=inline(t.element);
      properties.forEach((p,i)=>{
        if(equal(current[i],t.written![i])){
          const v=t.authored[i];if(v.value)t.element.style.setProperty(p,v.value,v.priority);else t.element.style.removeProperty(p);
        }
      });
      this.authoredMutations.set(t.element,t.element.getAttribute('style'));
      t.written=undefined;t.expected=undefined;t.blocked=false;
      for(const dependent of this.subscriptions.get(t.element) ?? []) if(dependent!==t)this.mark(dependent);
    }
  }
  remove(t:Target){
    this.restore(t);
    this.targets.delete(t.element);this.dirty.delete(t);this.track(t,new Set());owners.delete(t.element);
  }
  release(t:Target){this.remove(t);if(!this.declarative&&!this.targets.size)this.disconnect();}
  disconnect(){
    if(!this.active)return;this.active=false;
    if(this.frame!==null)this.view.cancelAnimationFrame(this.frame);
    this.resize?.disconnect();this.mutation?.disconnect();
    this.view.removeEventListener('resize',this.invalidate);this.doc.fonts?.removeEventListener('loadingdone',this.invalidate);
    for(const event of ['scroll','transitionend','animationend','animationcancel','transitioncancel'])this.root.removeEventListener(event,this.onEvent,true);
    for(const t of this.targets.values())this.remove(t);
    this.dirty.clear();this.subscriptions.clear();registries.delete(this.root);
  }
}
function registry(root:Root,options:AutoRadiusOptions){
  let r=registries.get(root);
  if(!r){r=new Registry(root,options.observe!==false);registries.set(root,r);}
  return r;
}
export function startAutoRadius(root?:Root,options:AutoRadiusOptions={}):RadiusController {
  const actual=root??(typeof document==='undefined'?undefined:document);
  if(!actual)return {refresh(){},disconnect(){}};
  const r=registry(actual,options);r.enable(options);
  return {refresh:e=>r.refresh(e),disconnect:()=>r.disconnect()};
}
export function attachAutoRadius(element:HTMLElement,options:AutoRadiusOptions={}):()=>void {
  if(owners.has(element)){if(options.debug)console.warn("[Concentric] target already owned",element);return ()=>{};}
  const root=element.getRootNode();
  if(root.nodeType!==9&&root.nodeType!==11)return ()=>{};
  const r=registry(root as Document|ShadowRoot,options);
  const t=r.add(element,options,true);
  return t?()=>r.release(t):()=>{};
}
