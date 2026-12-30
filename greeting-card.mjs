const palette = {
  gold:['#7b2d0a','#be5212','✦'], lotus:['#8b174e','#7336ac','✿'],
  sky:['#163978','#1263a3','✧'], forest:['#064b40','#0d7257','❈']
};
export function greetingCard(item, animate = true) {
  const [from,to,symbol]=palette[item.theme] || palette.gold;
  const card=document.createElement('section');
  card.lang=item.lang;
  card.className='kp-festival';
  card.style.cssText='position:relative;isolation:isolate;overflow:hidden;text-align:center;width:100%;box-sizing:border-box;padding:20px;border-radius:18px;color:white;overflow-wrap:anywhere;background:radial-gradient(circle at 95% 5%,#ffffff26,transparent 42%),linear-gradient(130deg,'+from+','+to+')';
  for(const [tag,content,style] of [
    ['div',symbol+'   KP TOOLVERSE   '+symbol,'font:700 11px/1.6 system-ui;letter-spacing:.15em;color:#ffedbd'],
    ['h3',item.title,'font-size:clamp(1.15rem,3vw,1.55rem);line-height:1.35;margin:12px 0 6px'],
    ['p',item.message,'margin:0;white-space:pre-line;font-size:.95rem;line-height:1.6']
  ]){
    const child=document.createElement(tag);
    child.textContent=content;
    child.style.cssText='color:white;'+style;
    card.append(child);
  }
  if(animate && !matchMedia('(prefers-reduced-motion: reduce)').matches && card.animate){
    card.animate([{opacity:0,transform:'translateY(6px)'},{opacity:1,transform:'none'}],{duration:300});
    for(let i=0;i<18;i++){
      const dot=document.createElement('i');
      dot.setAttribute('aria-hidden','true');
      dot.style.cssText='position:absolute;top:-12px;width:5px;height:9px;z-index:-1;left:'+((i*37)%100)+'%;background:'+['#ffc96b','#fff','#ffa0bf'][i%3];
      card.append(dot);
      dot.animate([{transform:'translateY(0)'},{transform:'translate(18px,320px) rotate(360deg)',opacity:0}],{duration:1700+i*45,delay:i*55}).onfinish=()=>dot.remove();
    }
  }
  return card;
}
