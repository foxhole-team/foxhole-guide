'use strict';

(() => {
  const normalize = text => text.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '');
  const key = ([brand, model, revision, , target]) => [brand,model,revision,target].join(' ');
  const ordered = new Intl.Collator(undefined, {numeric:true, sensitivity:'base'});
  const catalog = window.FH_ROUTER_CATALOG;
  const rows = catalog.devices.map((row, index) => ({
    row, index, name:normalize(row[1]), brand:normalize(row[0]), terms:normalize(key(row)),
    label:[row[1],row[2]].filter(Boolean).join(' · '),
  }));
  const vendors = new Map();
  for (const item of rows) {
    const vendor=item.row[0];
    if (!vendors.has(vendor)) vendors.set(vendor, []);
    vendors.get(vendor).push(item);
  }
  const duplicates = new Map();
  for (const item of rows) {
    const k=item.row[0]+' '+item.label;
    duplicates.set(k,(duplicates.get(k)||0)+1);
  }
  for (const item of rows) {
    if (duplicates.get(item.row[0]+' '+item.label)>1) item.label+=' · '+item.row[4]+' · '+item.row[9].split(':').pop();
  }
  const policies = {
    'cudy:cudy_wr3000_v1': ['WR3000',16,'ram','25.12.5'],
    'cudy:cudy_wr3000s_v1': ['WR3000S',128,'flash','25.12.6'],
  };

  function plan(row) {
    const [brand,model,rev,,target,arch,ram,flash,storage,id]=row;
    const policy=Object.hasOwn(policies,id) && policies[id];
    if (policy && brand==='Cudy' && model===policy[0] && rev==='v1' &&
        target==='mediatek/filogic' && arch==='aarch64_cortex-a53' &&
        ram===256 && flash===policy[1] && storage===(policy[2]==='flash'?'NAND':'')) {
      return {mode:policy[2], versions:[policy[3]]};
    }
    if (target==='x86/64' && arch==='x86_64') return {mode:'x86',versions:['25.12.6','25.12.5']};
    return {mode:target==='mediatek/filogic'?'otherBoard':'otherTarget',versions:[]};
  }
  const option=(label,value)=>new Option(label,value);
  function el(tag,cls,text) {
    const node=document.createElement(tag);
    if (cls)node.className=cls;
    if (text)node.textContent=text;
    return node;
  }

  let outsideListener;
  function mount(root, s, lang, unit, useBoard) {
    outsideListener?.abort();
    outsideListener=new AbortController();
    const number=new Intl.NumberFormat(lang);
    const size=n=>n?number.format(n)+' '+unit:'—';
    const stamp=new Intl.DateTimeFormat(lang,{dateStyle:'medium',timeZone:'UTC'}).format(new Date(catalog.captured+'T00:00:00Z'));
    root.innerHTML='<div class="rc-title"><svg aria-hidden="true"><use href="#icon-router"/></svg><h3></h3></div>'+
      '<p class="rc-hint"></p><div class="rc-search"><svg aria-hidden="true"><use href="#icon-search"/></svg>'+
      '<input type="text" role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="rc-results" autocomplete="off" spellcheck="false" maxlength="120">'+
      '<button class="rc-reset" type="button" hidden><svg aria-hidden="true"><use href="#icon-close"/></svg></button>'+
      '<div class="rc-flyout" hidden><div id="rc-results" role="listbox"></div><small></small></div></div>'+
      '<div class="rc-fields"><label><span></span><select data-rc-brand></select></label>'+
      '<label><span></span><select data-rc-model></select></label></div>'+
      '<div class="rc-match" hidden></div><div class="rc-foot"><span></span><a href="https://toh.openwrt.org/" target="_blank" rel="noopener noreferrer"></a></div>'+
      '<span role="status" class="fh-visually-hidden"></span>';
    const q=sel=>root.querySelector(sel);
    const search=q('input'),brand=q('[data-rc-brand]'),model=q('[data-rc-model]'),clear=q('.rc-reset');
    const fly=q('.rc-flyout'),list=q('[role=listbox]'),live=q('[role=status]'),result=q('.rc-match');
    root.setAttribute('aria-label',s.check);
    q('h3').textContent=s.title;
    q('.rc-hint').textContent=s.hint;
    search.placeholder=s.shortSearch;
    search.setAttribute('aria-label',s.search);
    list.setAttribute('aria-label',s.found);
    clear.title=s.reset;
    clear.setAttribute('aria-label',s.reset);
    brand.previousElementSibling.textContent=s.brand;
    model.previousElementSibling.textContent=s.model;
    brand.add(option(s.brandAll,''));
    for(const name of Array.from(vendors.keys()).sort(ordered.compare))brand.add(option(name,name));
    const count=number.format(rows.length)+' '+s.deviceCount;
    q('.rc-foot span').textContent=count+' · '+s.updated+' '+stamp;
    q('.rc-foot a').textContent=s.catalog;
    let selected=null, suggestions=[], current=-1;
    function populate() {
      model.replaceChildren(option(s.modelPick,''));
      model.disabled=!brand.value;
      model.title=brand.value?s.model:s.pickFirst;
      if(!brand.value)return;
      const items=[...vendors.get(brand.value)].sort((a,b)=>ordered.compare(a.label,b.label));
      for(const item of items)model.add(option(item.label,String(item.index)));
    }
    function closeList() {
      current=-1;
      fly.hidden=true;
      search.setAttribute('aria-expanded','false');
      search.removeAttribute('aria-activedescendant');
    }
    function updateList() {
      const value=normalize(search.value);
      const parts=search.value.trim().split(/\s+/).map(normalize).filter(Boolean);
      clear.hidden=!search.value && !brand.value;
      if(!value){closeList();return;}
      const pool=brand.value?vendors.get(brand.value):rows;
      const score=x=> x.name===value || x.brand+x.name===value ? 0 :
        x.name.startsWith(value) || x.terms.startsWith(value)?1:x.name.includes(value)?2:3;
      const found=pool.filter(x=>parts.every(term=>x.terms.includes(term)));
      suggestions=found.sort((a,b)=>score(a)-score(b)||ordered.compare(a.label,b.label)).slice(0,12);
      current=-1;
      search.removeAttribute('aria-activedescendant');
      list.replaceChildren();
      for(const item of suggestions) {
        const [vendor,,,release,, ,ram,flash]=item.row;
        const line=el('div','rc-option');
        line.id='rc-opt-'+item.index;
        line.setAttribute('role','option');
        line.setAttribute('aria-selected','false');
        line.append(el('bdi','',vendor+' '+item.label));
        const spec=ram||flash?'RAM '+size(ram)+' · Flash '+size(flash):item.row[4];
        line.append(el('bdi','rc-sub',[spec,release && release!=='-'?'OpenWrt '+release:''].filter(Boolean).join(' · ')));
        line.addEventListener('mousedown',event=>event.preventDefault());
        line.addEventListener('click',()=>choose(item));
        list.append(line);
      }
      fly.hidden=false;
      search.setAttribute('aria-expanded','true');
      const message=found.length?s.found+' · '+number.format(found.length):s.none;
      q('.rc-flyout small').textContent=message+(found.length>12?' · '+s.more:'');
      live.textContent=message;
    }

    function features(row,rule,version,box) {
      const mode=rule.mode, ram=row[6], flash=row[7];
      const mismatch=version && !rule.versions.includes(version);
      const low=rule.versions.length && ram && ram<144;
      const allowed=rule.versions.length>0 && !mismatch && !low;
      const ready=allowed && mode!=='ram';
      const heading=low?s.lowMemory:mismatch?s.wrongVersion:s[mode];
      box.dataset.state=ready && version?'match':allowed?'check':'blocked';
      const tag=el('div','rc-verdict');
      tag.append(el('i'),el('strong','',heading));
      const detail=el('div','rc-details');
      if(rule.versions.length) {
        detail.append(el('div','rc-required',s.requires+' '+rule.versions.join(' / ')));
        if(allowed)detail.append(el('p','',s[mode+'Info']));
        if(!version)detail.append(el('p','',s.chooseVersion));
      }
      const grid=el('div','rc-features');
      function feature(name,status,explanation) {
        const entry=el('div','rc-feature');
        entry.append(el('span','',name),el('strong','',status));
        if(explanation)entry.append(el('small','',explanation));
        grid.append(entry);
      }
      const status=ready?s.conditional:s.blocked;
      feature(s.base,allowed && mode==='ram'?s.ramOnly:status);
      feature(s.client+' · Hysteria2',status,ready && mode==='flash'?s.initial:'');
      feature('VLESS · WireGuard',ready?(mode==='flash'?s.later:s.conditional):s.blocked,ready?s.slots:'');
      const hasServer=ready && (!ram||ram>=256) && (!flash||flash>32) && (mode!=='x86'||!version||version==='25.12.5');
      feature(s.server,hasServer?s.conditional:s.blocked,ready?(mode==='x86'?s.noteX86:s.serverNote):'');
      feature(s.sites,status,ready?s.rules:'');
      feature('ANTI DPI · FoxHole AI',s.blocked,ready?s.addons:'');
      box.replaceChildren(tag,detail,el('h4','',s.features),grid,el('p','rc-disclaimer',s.limits));
      live.textContent=row[0]+' '+selected.label+'. '+heading;
    }

    function choose(item) {
      selected=item;
      const row=item.row, [vendor,,,release,target,,ram,flash,storage,id]=row;
      const rule=plan(row);
      closeList();
      clear.hidden=false;
      search.value=vendor+' '+item.label;
      brand.value=vendor;
      populate();
      model.value=String(item.index);
      const head=el('div','rc-model');
      head.append(el('bdi','',search.value));
      const link=el('a','',s.hardwareDetails);
      link.href=id.startsWith('fw:') ?
        'https://firmware-selector.openwrt.org/?version='+encodeURIComponent(release)+'&target='+encodeURIComponent(target)+'&id='+encodeURIComponent(id.slice(3)) :
        'https://openwrt.org/toh/hwdata/'+id.split(':').map(encodeURIComponent).join('/');
      link.target='_blank';link.rel='noopener noreferrer';
      head.append(link);
      const specs=el('dl','rc-specs');
      const support=({EOL:s.legacyLabel,snapshot:s.snapshot,'external image':s.notListed})[release]||release||s.unspecified;
      for(const [label,value] of [['RAM',size(ram)],['Flash',size(flash)+(storage?' '+storage:'')],[s.board,target||s.unspecified],[s.firmware,support]]){
        const pair=el('div');
        pair.append(el('dt','',label),el('dd','',value));specs.append(pair);
      }
      const box=el('div','rc-outcome');
      result.replaceChildren(head,specs);
      if(rule.versions.length) {
        const field=el('label','rc-release',s.version);
        const picker=el('select');
        picker.add(option(s.unknownVersion,''));
        for(const ver of [...new Set([...rule.versions,'25.12.6','25.12.5',release].filter(v=>/^\d+\.\d+\.\d+$/.test(v)))])picker.add(option(ver,ver));
        picker.add(option('24.10.x','24.10.x'));
        picker.addEventListener('change',()=>features(row,rule,picker.value,box));
        field.append(picker);result.append(field);
      }
      result.append(box);
      features(row,rule,'',box);
      if(!ram||!flash)result.append(el('p','rc-disclaimer',s.manualHint));
      const jump=el('a','rc-calculator',s.calculator+' ↓');
      jump.href='#router-memory';
      result.append(jump);
      result.hidden=false;
      useBoard({ram,flash,mode:rule.mode,target,label:search.value});
    }

    function reset(all) {
      if(selected)useBoard(null);
      selected=null;
      result.hidden=true;
      result.replaceChildren();
      if(all)brand.value='';
      search.value='';
      populate();closeList();
      clear.hidden=!brand.value;
      live.textContent='';
    }
    clear.addEventListener('click',()=>{reset(true);search.focus()});
    brand.addEventListener('change',()=>reset(false));
    model.addEventListener('change',()=>model.value?choose(rows[Number(model.value)]):reset(false));
    search.addEventListener('input',()=>{
      if(selected){
        const value=search.value;
        reset(true);search.value=value;
      }
      updateList();
    });
    search.addEventListener('focus',()=>{if(selected)search.select();else if(search.value)updateList()});
    search.addEventListener('keydown',event=>{
      if(event.isComposing||fly.hidden)return;
      if(event.key==='Escape'){event.preventDefault();event.stopPropagation();closeList();return;}
      if(!suggestions.length)return;
      if(event.key==='Enter'){event.preventDefault();choose(suggestions[Math.max(0,current)]);return;}
      if(!['ArrowDown','ArrowUp'].includes(event.key))return;
      event.preventDefault();
      const delta=event.key==='ArrowDown'?1:-1;
      current=current<0?(delta>0?0:suggestions.length-1):(current+delta+suggestions.length)%suggestions.length;
      const target=list.children[current];
      for(const entry of list.children)entry.setAttribute('aria-selected',String(entry===target));
      search.setAttribute('aria-activedescendant',target.id);
      target.scrollIntoView({block:'nearest'});
    });
    // A touch may blur the input before a suggestion receives its click.
    root.addEventListener('focusout',event=>{
      if(event.relatedTarget && event.relatedTarget!==search)closeList();
    });
    const field=q('.rc-search');
    document.addEventListener('pointerdown',event=>{
      if(!field.contains(event.target))closeList();
    },{capture:true,signal:outsideListener.signal});
    populate();
  }
  window.FHRouterCheck={mount};
})();
