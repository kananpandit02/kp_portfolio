import {types,states,tools,destinations,languages,externalKinds,httpsURL,extras,targetOK,localize} from './notice-model.mjs';

const pretty=name=>name.replace('tools/','').replace('.html','').split('-').map(word=>
  ['pdf','ats','id','gst','emi','qr','ssc'].includes(word)?word.toUpperCase():word[0].toUpperCase()+word.slice(1)).join(' ');
const node=(tag,text='',cls='')=>{
  const el=document.createElement(tag);el.textContent=text;el.className=cls;return el;
};
const ist=iso=>iso?new Date(Date.parse(iso)+19800000).toISOString().slice(0,16):'';
export function enhance({card,head,btns,grid,field,hrefSel,ctaInp,item,counts,duplicate,changed}){
  const options=new Map([...Object.entries(destinations),...tools.filter(t=>!destinations[t]).map(t=>[t,pretty(t)])]);
  for(const opt of hrefSel.options)if(!options.has(opt.value))options.set(opt.value,opt.text);
  hrefSel.replaceChildren();
  for(const [value,label] of options)hrefSel.add(new Option(label,value,false,value===item.href));
  const button=node('button','Duplicate','ka-mini-btn');
  button.type='button';button.onclick=duplicate;btns.prepend(button);
  function select(key,choices,fallback){
    const s=node('select');
    for(const [value,text] of Object.entries(choices))s.add(new Option(text,value,false,value===(item[key]??fallback)));
    s.onchange=()=>{item[key]=s.value;update();};
    return s;
  }
  function input(key,kind='url'){
    const c=node('input');c.type=kind;
    if(kind==='url'){c.placeholder='https://…';c.maxLength=1024;c.value=item[key]||'';}
    else c.value=ist(item[key]);
    c.oninput=()=>{
      item[key]=kind==='url'?c.value.trim():(c.value?new Date(c.value+'+05:30').toISOString():null);
      update();
    };
    return c;
  }
  function toggle(label,key){
    const l=node('label'),c=node('input');c.type='checkbox';c.checked=!!item[key];
    c.onchange=()=>{item[key]=c.checked;update();};l.append(c,label);return l;
  }
  const state=select('state',states,'live');
  state.setAttribute('aria-label','Publication status');
  head.firstElementChild.append(state);
  const kind=select('kind',Object.fromEntries(Object.entries(types).map(([k,v])=>[k,v[0]+' '+v[1]])),'General');
  const url=input('url');
  const address=field('Destination URL (HTTPS)',url,true);
  hrefSel.closest('label').after(address);
  const popup=node('select');
  for(const [value,text] of [['*','All pages'],['index','Portfolio home'],['daily-tools','ToolVerse & tools']])
    popup.add(new Option(text,value,false,item.popupPages?.[0]===value));
  if(item.popupPages?.length!==1||!['*','index','daily-tools'].includes(item.popupPages[0]))
    popup.add(new Option('Existing page selection','existing',false,true));
  const original=item.popupPages;
  popup.onchange=()=>item.popupPages=popup.value==='existing'?original:[popup.value];
  const flags=node('div','','ka-ann-checks full');
  flags.append(toggle('Pin to top','pinned'),toggle('Show popup only once','once'));
  const schedule=node('details','','notice-schedule full');
  const when=node('summary');
  const timing=node('div','','ka-ann-grid');
  const repeat=select('repeat',{once:'Once',daily:'Daily',weekly:'Weekly'},'once');
  repeat.addEventListener('change',()=>{if(repeat.value==='once'){item.until=null;until.querySelector('input').value='';}});
  const until=field('Stop repeating (IST)',input('until','datetime-local'));
  timing.append(field('Start (IST)',input('start','datetime-local')),field('Expiry (IST)',input('end','datetime-local')),
    field('Repeat',repeat),until);
  schedule.append(when,node('small','Leave dates empty to publish immediately without expiry. For repeats, set the first time window.'),timing);
  grid.append(field('Notice type',kind),field('Content language',select('lang',languages,'auto')),
    field('Popup location',popup),field('Banner image URL (optional)',input('image')),flags,schedule);
  const translations=node('details','','full');
  translations.append(node('summary','Translations · optional'),node('small','Enter a title and message for each extra language. The main text is the fallback.'));
  for(const code of ['bn','hi','en']){
    const fields=node('div','','ka-ann-grid');
    for(const [key,max] of [['title',120],['message',450],['cta',60]]){
      const control=node(key==='message'?'textarea':'input');
      if(key!=='message')control.type='text';
      control.value=item.translations?.[code]?.[key]||'';
      control.maxLength=max;
      control.oninput=()=>{
        item.translations??={};item.translations[code]??={};
        item.translations[code][key]=control.value;
      };
      fields.append(field(languages[code]+' '+(key==='cta'?'button label':key),control,key==='message'));
    }
    translations.append(fields);
  }
  grid.append(translations);
  const preview=node('details','','notice-preview');
  const previewLang=node('select');
  previewLang.setAttribute('aria-label','Preview language');
  for(const [code,name] of Object.entries(languages))previewLang.add(new Option(code==='auto'?'Original':name,code));
  previewLang.onchange=update;
  const box=node('div','','notice-phone');
  const tag=node('strong'),image=node('img'),title=node('h3'),message=node('p'),action=node('span');
  image.alt='';image.referrerPolicy='no-referrer';image.onerror=()=>image.hidden=true;
  box.append(tag,image,title,message,action);
  preview.append(node('summary','Mobile preview'),previewLang,box);
  const {views=0,clicks=0,dismissals=0}=counts||{};
  card.append(preview,node('small',views+' views   ·   '+clicks+' clicks   ·   '+dismissals+' dismissals   ·   '+(views?(100*clicks/views).toFixed(1)+'%':'—')+' CTR','ka-record-meta'));
  function update(){
    const ext=externalKinds.includes(item.href);
    address.hidden=!ext;
    url.disabled=!ext;
    ctaInp.disabled=item.href==='none';
    until.hidden=repeat.value==='once';
    const times=[ist(item.start),ist(item.end)].map(t=>t.replace('T',' '));
    when.textContent='Schedule · '+(times[0]||'Now')+' → '+(times[1]||'No expiry')+' · '+repeat.value;
    const [icon,label,color]=types[item.kind||'General'];
    tag.textContent=(item.pinned?'📌 ':'')+icon+' '+label;
    box.style.setProperty('--notice-color',color);
    const copy=localize(item,previewLang.value);
    title.textContent=copy.title;message.textContent=copy.message;
    action.textContent=copy.cta;action.hidden=ctaInp.disabled;
    if(preview.open && httpsURL(item.image)){
      if(image.getAttribute('src')!==item.image){image.hidden=false;image.src=item.image;}
    }else{image.hidden=true;image.removeAttribute('src');}
    card.dataset.status=item.state||'live';
  }
  preview.ontoggle=update;
  for(const event of ['change','input'])card.addEventListener(event,e=>{if(e.target!==previewLang)changed();update();});
  update();
}
export function checkNotice(item){
  extras(item);
  if(externalKinds.includes(item.href)&&!targetOK(item))throw Error('Check the HTTPS destination for '+item.title);
}
