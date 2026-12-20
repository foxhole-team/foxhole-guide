// The page owns vertical scrolling. The camera follows only the first downward pass.
(() => {
  'use strict';
  const svgNS='http://www.w3.org/2000/svg';
  const clamp=n=>Math.min(1,Math.max(0,n));
  function node(type, cls, parent) {
    const child=document.createElement(type);
    child.className=cls;
    parent.append(child);
    return child;
  }
  function button(parent,icon,cls='') {
    const b=node('button','fh-router-control '+cls,parent);
    b.type='button';
    const svg=document.createElementNS(svgNS,'svg');
    const use=document.createElementNS(svgNS,'use');
    use.setAttribute('href','#icon-'+icon);
    svg.setAttribute('aria-hidden','true');
    svg.append(use);b.append(svg);
    return b;
  }
  function label(control,text) {
    control.setAttribute('aria-label',text);
    control.title=text;
  }
  class RouterIntro extends HTMLElement {
    connectedCallback() {
      if(this.life)return;
      this.life=new AbortController();
      const opts={signal:this.life.signal};
      this.replaceChildren();
      this.dataset.view='poster';
      this.motion=matchMedia('(prefers-reduced-motion: reduce)');
      this.last=window.scrollY;
      this.near=false;
      this.played=false;
      this.progress=0;
      this.frame=0;
      this.card=node('div','fh-router-card',this);
      this.screen=node('div','fh-router-screen',this.card);
      this.screen.id=this.id+'-stage';
      this.poster=node('div','fh-router-poster',this.screen);
      this.poster.setAttribute('role','img');
      const header=node('div','fh-router-label',this.screen);
      node('b','',header).textContent='FoxHole';
      this.badge=node('span','',header);
      this.skip=button(this.screen,'chevron','fh-router-skip');
      this.skip.hidden=true;
      this.skip.addEventListener('click',()=>{
        this.release(true);
        this.show(1);
        this.nextElementSibling?.scrollIntoView({block:'start',behavior:'instant'});
      },opts);
      const track=node('div','fh-router-meter',this.card);
      this.meter=node('div','',track);
      const controls=node('div','fh-router-controls',this.card);
      this.replay=button(controls,'refresh','fh-router-replay');
      this.replay.addEventListener('click',()=>this.rewind(),opts);
      this.counter=node('span','fh-tour-count',controls);
      this.counter.setAttribute('aria-live','off');
      this.counter.dir='ltr';
      this.status=node('span','fh-router-status',controls);
      this.status.setAttribute('role','status');
      this.poster.addEventListener('click',()=>this.load(true),opts);
      this.poster.addEventListener('keydown',e=>{
        if(e.key==='Enter'||e.key===' '){e.preventDefault();this.load(true);}
      },opts);
      this.views=node('div','fh-router-views',controls);
      this.previous=button(this.views,'chevron');
      this.next=button(this.views,'chevron');
      this.previous.addEventListener('click',()=>this.navigate(-1),opts);
      this.next.addEventListener('click',()=>this.navigate(1),opts);
      this.readout=node('div','fh-router-readout',this.card);
      this.readout.setAttribute('aria-live','polite');
      this.addEventListener('keydown',event=>{
        if(event.key==='Escape'&&this.inspecting){
          event.preventDefault();this.setInspect(false);
          this.viewer?.stage.focus({preventScroll:true});
        }
      },opts);
      this.update();
      const canObserve='IntersectionObserver'in window && 'ResizeObserver'in window;
      if(!canObserve){controls.hidden=true;this.dataset.near='';return;}
      this.observer=new IntersectionObserver(entries=>{
        this.near=entries.at(-1).isIntersecting;
        if(this.near){
          this.dataset.near='';
          this.last=window.scrollY;
          if(!navigator.connection?.saveData)this.load();
        }else if(this.room)this.release(true);
      },{rootMargin:'700px 0px'});
      this.observer.observe(this);
      this.visible=new IntersectionObserver(rows=>{
        this.onScreen=rows.at(-1).isIntersecting;
        this.toggleAttribute('data-interactive',Boolean(this.inspecting&&this.onScreen));
      });
      this.visible.observe(this.card);
      const queue=()=>{
        if(this.frame||!this.near||!this.viewer)return;
        this.frame=requestAnimationFrame(()=>this.track());
      };
      window.addEventListener('scroll',queue,{...opts,passive:true});
      window.addEventListener('resize',queue,opts);
      this.motion.addEventListener('change',()=>{if(this.motion.matches)this.release(true);},opts);
      this.changed=new MutationObserver(()=>this.update());
      this.changed.observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
    }
    update(){
      const copy=window.FH_CONTENT?.[document.documentElement.lang]?.routerTour||window.FH_CONTENT.en.routerTour;
      this.badge.textContent=copy.demo;
      this.poster.setAttribute('aria-label',copy.front);
      this.poster.tabIndex=this.ready?-1:0;
      this.poster.setAttribute('role',this.ready?'img':'button');
      this.status.textContent=this.failed?copy.unavailable:'';
      this.views.hidden=this.replay.hidden=!this.ready;
      label(this.previous,copy.previous);label(this.next,copy.next);
      label(this.skip,copy.skip);label(this.replay,copy.replay);
    }
    async load(explicit=false){
      if(this.viewer||this.loading||(this.failed&&!explicit))return;
      this.loading=true;
      const signal=this.life.signal;
      try{
        await window.FHLoadRouterViewer();
        if(signal.aborted)return;
        const viewer=this.viewer=document.createElement('fh-router-interactive');
        viewer.readout=this.readout;
        viewer.addEventListener('router-ready',()=>{
          this.ready=true;
          this.failed=false;
          this.dataset.view=this.inspecting?'inspect':'show';
          this.update();
          this.track();
        },{signal});
        viewer.addEventListener('router-step',event=>{
          const {position,count}=event.detail;
          const fmt=n=>String(n).padStart(2,'0');
          this.counter.textContent=fmt(position+1)+' / '+fmt(count);
          if(this.inspecting)this.meter.style.transform='scaleX('+((position+1)/count)+')';
        },{signal});
        viewer.addEventListener('router-manual',()=>this.setInspect(true),{signal});
        viewer.addEventListener('router-error',()=>this.fallback(),{signal});
        this.screen.append(viewer);
        viewer.seek(this.progress);
      }catch{if(!signal.aborted)this.fallback();}
      finally{this.loading=false;}
    }
    fallback(){
      this.release(true);
      this.viewer?.remove();this.viewer=null;
      this.ready=this.inspecting=false;this.failed=true;
      this.dataset.view='poster';
      this.update();
    }
    pinTop(){return parseFloat(getComputedStyle(this.card).top)||0;}
    track(){
      this.frame=0;
      if(!this.isConnected||!this.ready||this.inspecting||this.played||this.motion.matches||navigator.connection?.saveData)return;
      const y=window.scrollY;
      const dy=y-this.last;
      this.last=y;
      const top=this.getBoundingClientRect().top;
      const pin=this.pinTop();
      // Ignore the few pixels of layout settling as fonts or the mobile bar change.
      if(this.room && y<this.peak-14){
        this.show(0);
        this.release(true);
        return;
      }
      if(this.room && innerHeight<this.card.offsetHeight+pin+8){
        this.release(true);
        return;
      }
      if(!this.room){
        if(top<pin-60){this.played=true;return;}
        if(top>innerHeight || dy<0 || innerHeight < this.card.offsetHeight+pin+8)return;
        this.room=Math.round(Math.min(1100,innerHeight*1.23));
        this.peak=y;
        this.style.setProperty('--tour-run',this.room+'px');
        this.setAttribute('data-driving','');
        this.skip.hidden=false;
      }
      this.peak=Math.max(this.peak,y);
      if(dy<0)return;
      const entry=Math.min(85,innerHeight*.09);
      const progress=clamp((pin+entry-top)/(this.room+entry));
      this.show(progress);
      if(progress>=1)this.release(true);
    }
    show(p){
      this.progress=p;
      this.meter.style.transform='scaleX('+(0.04+.96*p)+')';
      this.viewer?.seek(p);
    }
    release(done){
      this.played=done;
      if(!this.room)return;
      // Remove only the consumed sticky distance. Keep the visible content at the same screen position.
      const top=this.getBoundingClientRect().top;
      const offset=Math.max(0,Math.min(this.room,this.pinTop()-top));
      this.style.removeProperty('--tour-run');
      this.removeAttribute('data-driving');
      this.room=0;
      this.peak=0;
      this.skip.hidden=true;
      const correction=this.getBoundingClientRect().top-top-offset;
      if(Math.abs(correction)>.5)window.scrollBy({top:correction,behavior:'instant'});
      this.last=window.scrollY;
    }
    rewind(){
      this.release(false);
      this.inspecting=false;
      this.removeAttribute('data-interactive');
      this.dataset.view='show';
      this.viewer?.overview();
      this.show(0);
      this.update();
      if(!this.motion.matches){
        const top=window.scrollY+this.getBoundingClientRect().top-this.pinTop()-Math.min(85,innerHeight*.09);
        window.scrollTo({top,behavior:'instant'});
        this.last=window.scrollY;
        this.track();
      }
    }
    navigate(direction){
      if(this.inspecting){this.viewer.navigate(direction);return;}
      this.release(true);
      const stops=this.viewer.tourLength;
      const i=Math.round(this.progress*(stops-1));
      const p=((i+direction+stops)%stops)/(stops-1);
      this.progress=p;
      this.meter.style.transform='scaleX('+(0.04+.96*p)+')';
      this.viewer.seek(p,true);
    }
    setInspect(open){
      if(this.inspecting===open)return;
      this.release(true);
      this.inspecting=open;
      this.dataset.view=open?'inspect':'show';
      this.toggleAttribute('data-interactive',open&&this.onScreen);
      if(!open){
        this.viewer.overview();
        this.show(this.progress);
      }
      this.update();
    }
    disconnectedCallback(){
      this.life?.abort();this.observer?.disconnect();this.changed?.disconnect();this.visible?.disconnect();
      if(this.frame)cancelAnimationFrame(this.frame);
      this.life=null;this.viewer=null;this.ready=this.inspecting=this.failed=false;this.room=0;
      this.style.removeProperty('--tour-run');
      this.removeAttribute('data-driving');
      this.removeAttribute('data-interactive');
    }
  }
  customElements.define('fh-router-tour',RouterIntro);
})();
