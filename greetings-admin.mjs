import {themes, channels, presetText, isPreset, istDate, validateGreetings, activeGreetings} from './greetings-core.mjs';
import {greetingCard} from './greeting-card.mjs';

function node(tag, text='', cls='') {
  const n=document.createElement(tag);
  n.textContent=text;
  n.className=cls;
  return n;
}
function toggle(label, checked, update) {
  const wrap=node('label','','ka-switch');
  const box=node('input');
  box.type='checkbox';
  box.checked=checked;
  box.onchange=()=>update(box.checked);
  wrap.append(box,label);
  return wrap;
}
function field(label, input) {
  const wrap=node('label',label,'ka-lbl');
  wrap.append(input);
  return wrap;
}
export function createGreetingEditor(apiFetch,toast) {
  const root=document.getElementById('kg-editor');
  const save=document.getElementById('kg-save'), add=document.getElementById('kg-add');
  let config, dirty=false, generation=0;
  const status=node('p');
  status.setAttribute('role','status');
  async function request(action, config) {
    const response=await apiFetch('/api/admin/records',{method:'POST',body:JSON.stringify({action,config})});
    const data=await response.json();
    if(!response.ok || !data.ok) throw Error(data.error || 'Could not access greetings.');
    return validateGreetings(data.config);
  }
  function changed(){
    dirty=true;
    status.textContent='Unsaved changes';
    save.textContent=config.enabled?'Save & activate schedule':'Save with greetings off';
  }
  function render(openId) {
    const controls=node('div','','ka-ann-globals');
    controls.append(toggle('Enable greetings',config.enabled,v=>{config.enabled=v;changed();}),
      toggle('Automatic festivals',config.automatic,v=>{config.automatic=v;changed();render();}));
    const note=node('p','Fixed holidays repeat yearly. Other dates are for 2027 only. Confirm Eid locally before enabling it. Select a language for each festival or write your own text. Android alerts require v2.2.1 or later and may be delayed. Allow at least an hour.');
    root.replaceChildren(controls,status,note);
    save.textContent=config.enabled?'Save & activate schedule':'Save with greetings off';
    for(const preset of [false,true]){
      const group=config.events.filter(e=>isPreset(e.id)===preset);
      if(!group.length)continue;
      root.append(node('h3',preset?'Automatic festivals'+(config.automatic?'':' · Paused'):'Custom greetings'));
      for(const e of group) {
        const row=node('details');
        row.style.cssText='margin:10px 0;border:1px solid var(--ka-border);border-radius:14px';
        row.open=e.id===openId;
        const summary=node('summary');
        summary.style.cssText='padding:14px;cursor:pointer;overflow-wrap:anywhere;font-weight:650';
        const refresh=()=>{
          const day=e.start ? new Date(e.start+'Z').toLocaleDateString('en-GB',{day:'numeric',month:'short',year:e.yearly?undefined:'numeric',timeZone:'UTC'}) : 'Set a date';
          summary.textContent=(e.enabled?'':'Off · ')+(e.title||'New greeting')+' · '+day+(e.yearly?' yearly':'');
        };
        refresh();
        row.append(summary);
        root.append(row);
        function mount(){
          if(!row.open || row.children.length>1)return;
          const box=node('div','','ka-ann-card');
          const head=node('div','','ka-ann-card-head');
          head.append(toggle('Enabled',e.enabled,v=>{e.enabled=v;changed();refresh();}),
            toggle('Repeat every year',e.yearly,v=>{e.yearly=v;changed();refresh();}));
          if(!preset){
            const remove=node('button','Remove','ka-mini-btn');
            remove.type='button';
            remove.onclick=()=>{
              config.events=config.events.filter(x=>x!==e);
              changed();render();
            };
            head.append(remove);
          }
          const grid=node('div','','ka-ann-grid');
          const preview=node('div');
          const redraw=(animate=false)=>preview.replaceChildren(greetingCard(e,animate));
          const fields={};
          for(const [key,label,options] of [
            ['lang','Language',{bn:'বাংলা',en:'English',hi:'हिन्दी'}],
            ['theme','Theme',Object.fromEntries(themes.map(t=>[t,t[0].toUpperCase()+t.slice(1)]))],
            ['start','Start (IST)'],['end','End (IST)'],['title','Title (100)'],['message','Message (320)']
          ]){
            const input=node(options?'select':key==='message'?'textarea':'input');
            fields[key]=input;
            if(options)for(const [value,text] of Object.entries(options))input.add(new Option(text,value));
            else if(key==='start'||key==='end'){
              input.type='datetime-local';
              input.style.cssText='box-sizing:border-box;min-width:0;width:100%;padding:10px;border:1px solid var(--ka-border);border-radius:10px;background:var(--ka-surface);color:inherit;font:inherit';
            }else{
              if(key==='title')input.type='text';
              input.maxLength=key==='title'?100:320;
            }
            input.value=e[key];
            input.oninput=()=>{
              if(key==='lang' && preset){
                const old=presetText(e.id,e.lang);
                const next=presetText(e.id,input.value);
                for(const k of ['title','message'])if(e[k]===old[k])fields[k].value=e[k]=next[k];
              }
              e[key]=input.value;
              changed();refresh();redraw();
            };
            const wrap=field(label,input);
            if(key==='title'||key==='message')wrap.classList.add('full');
            grid.append(wrap);
          }
          const dest=node('div','','ka-ann-checks');
          for(const c of channels){
            const label={center:'Bell',popup:'Popup',banner:'Banner',android:'Android'}[c];
            dest.append(toggle(label,e.channels.includes(c),v=>{
              e.channels=v?[...e.channels,c]:e.channels.filter(x=>x!==c);
              changed();
            }));
          }
          const play=node('button','Preview animation','ka-btn-subtle');
          play.type='button';
          play.onclick=()=>redraw(true);
          box.append(head,grid,dest,play,preview);
          row.append(box);
          redraw();
        }
        row.ontoggle=mount;
        mount();
      }
    }
  }
  add.onclick=()=>{
    if(config.events.length>=33)return toast('You can save up to 33 greetings.',true);
    const id='custom-'+Date.now().toString(36);
    const date=istDate(Date.now()+86400000);
    config.events.unshift({id,enabled:true,yearly:false,lang:'bn',title:'',message:'',theme:'lotus',
      start:date+'T08:00',end:date+'T22:00',channels:[...channels]});
    changed();render(id);
    root.querySelector('details input[type=text]')?.focus();
  };
  save.onclick=async()=>{
    const version=generation;
    try{
      const clean=validateGreetings(config);
      const live=activeGreetings(clean);
      if(live.length && !confirm('This will show '+live.length+' greeting(s) now and may notify Android users. Continue?'))return;
      save.disabled=add.disabled=root.inert=true;
      const result=await request('saveGreetings',clean);
      if(version!==generation)return;
      config=result;dirty=false;
      status.textContent=config.enabled?'Schedule active · '+live.length+' live now':'Saved · Greetings are off';
      render();toast('Greeting schedule saved.');
    }catch(error){toast(error.message,true);}
    finally{if(version===generation)save.disabled=add.disabled=root.inert=false;}
  };
  return {
    reset(){ generation++;config=null;dirty=false;root.replaceChildren();add.disabled=save.disabled=true;root.inert=false; },
    async load(){
      if(dirty)return;
      const version=++generation;
      save.disabled=add.disabled=true;
      root.textContent='Loading greetings…';
      try{
        const result=await request('getGreetings');
        if(generation!==version)return;
        config=result;
        status.textContent=config.enabled?'Schedule active':'Greetings are off';
        render();add.disabled=save.disabled=false;
      }catch(error){if(generation===version)root.textContent=error.message;}
    }
  };
}
