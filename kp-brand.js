(()=>{
const brand=document.querySelector('.topbar .nav .brand');
if(brand&&!brand.querySelector('.kp-brand-atom')){
 for(const node of [...brand.childNodes]){
  if(node.nodeType===3&&node.textContent.trim()==='KP'){
   const kp=document.createElement('b');kp.className='kp-brand-kp';kp.textContent='KP';
   node.replaceWith(kp,document.createTextNode(' '));
   break;
  }
 }
 brand.insertAdjacentHTML('afterbegin','<svg class="kp-brand-atom" viewBox="0 0 36 36" width="30" height="30" aria-hidden="true" focusable="false"><g class="r1"><ellipse cx="18" cy="18" rx="15" ry="6.5" fill="none" stroke="currentColor" stroke-width="1.6" transform="rotate(-30 18 18)"/><circle class="e1" cx="31" cy="10.5" r="2.5"/></g><g class="r2"><ellipse cx="18" cy="18" rx="15" ry="6.5" fill="none" stroke="currentColor" stroke-width="1.6" transform="rotate(35 18 18)"/><circle class="e2" cx="5.5" cy="10" r="2.5"/></g><circle class="core" cx="18" cy="18" r="3.6"/></svg>');
}
})();
