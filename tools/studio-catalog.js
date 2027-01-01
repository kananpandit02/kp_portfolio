// Tool cards use existing page routes. Row fields: route, title, EN, BN, HI, Lucide icon.
(() => {
  'use strict';
  const studios = {
    'image-resizer': [
      ['Edit & resize', 'ছবি সম্পাদনা', 'फ़ोटो एडिट करें', [
        ["resize","Resize & KB","Change size or format","মাপ বা সাইজ বদলান","आकार बदलें","scaling"],
        ["crop","Crop & Edit","Trim, rotate or flip","কাটুন বা ঘোরান","काटें या घुमाएँ","crop"],
        ["draw","Draw & Text","Mark, highlight or label","আঁকুন বা নাম লিখুন","चित्र पर लिखें","file-pen-line"],
        ["blur","Privacy Blur","Hide sensitive details","তথ্য ঢেকে দিন","जानकारी छिपाएँ","blend"],
        ["batch","Batch ZIP","Resize multiple photos","একসঙ্গে অনেক ছবি","कई फ़ोटो बदलें","folder-archive"]
      ]],
      ['Documents & print', 'নথি ও প্রিন্ট', 'दस्तावेज़ और प्रिंट', [
        ["passport","Passport Photo","Make a photo sheet","ছবি সাজিয়ে প্রিন্ট","फ़ोटो शीट बनाएँ","contact-round"],
        ["sign","Signature","Clean the background","সই পরিষ্কার করুন","बैकग्राउंड हटाएँ","signature"],
        ["join","Photo + Sign","Join into one image","ছবি ও সই জুড়ুন","फ़ोटो और साइन जोड़ें","combine"],
        ["idcard","ID Card","Print both sides","দুই পিঠ প্রিন্ট করুন","दोनों तरफ़ प्रिंट करें","id-card"],
        ["scan","Scan","Use your camera","ক্যামেরায় স্ক্যান","कैमरे से स्कैन करें","scan-line"],
        ["ssc-photo-resizer.html","Exam Photo","Check photo sizes","পরীক্ষার ছবির মাপ","फ़ोटो का आकार देखें","user-round-check"]
      ]]
    ],
    'form-pad': [
      ['Prepare documents', 'নথি তৈরি', 'दस्तावेज़ बनाएँ', [
        ["check","Checklists","Find required documents","কী কী নথি লাগবে","ज़रूरी दस्तावेज़","list-checks"],
        ["stamp","Self-Attest","Stamp a document","নথিতে সই দিন","दस्तावेज़ पर मुहर","stamp"],
        ["letter","Letters","Write an application","আবেদন লিখুন","आवेदन लिखें","mail-open"],
        ["prep","File Prep","Prepare files for upload","ফাইল প্রস্তুত করুন","फ़ाइल तैयार करें","file-up"]
      ]],
      ['Form helpers', 'ফর্ম সহায়তা', 'फ़ॉर्म सहायक', [
        ["pad","Scratchpad","Keep details handy","তথ্য লিখে রাখুন","विवरण लिखें","notebook-pen"],
        ["format","Formatter","Format form entries","তথ্য সাজান","विवरण सुधारें","text-cursor-input"]
      ]]
    ],
    'bengali-calendar': [
      ['বাংলা পঞ্জিকা ও তারিখ', 'বাংলা পঞ্জিকা ও তারিখ', 'कैलेंडर और तारीख', [
        ["month","বাংলা পঞ্জিকা","বাংলা মাস ও দিন দেখুন","মাস ও দিন দেখুন","महीना और दिन","calendar-days"],
        ["dates","তারিখ রূপান্তর","ইংরেজি থেকে বাংলা তারিখ","ইংরেজি থেকে বাংলা","अंग्रेज़ी से बंगाली","calendar-sync"]
      ]],
      ['উৎসব ও শুভ দিন', 'উৎসব ও শুভ দিন', 'त्योहार और शुभ दिन', [
        ["hol","বাংলা ছুটি ও উৎসব","সরকারি ছুটি ও উৎসব","ছুটি ও উৎসব","छुट्टियाँ और त्योहार","party-popper"],
        ["mar","বিয়ের তারিখ","শুভ বিবাহের দিন","বিয়ের তারিখ","विवाह की तारीखें","heart-handshake"],
        ["sub","শুভ দিন ও মুহূৰ্ত","অন্নপ্রাশন ও শুভ দিন","অন্নপ্রাশন ও শুভ দিন","शुभ मुहूर्त","sunrise"],
        ["tit","তিথি ও পূর্ণিমা","পূর্ণিমা, অমাবস্যা ও তিথি","পূর্ণিমা ও তিথি","चंद्रमा और तिथि","moon"]
      ]]
    ],
    'age-calculator': [
      ['Personal calculators', 'ব্যক্তিগত হিসাব', 'व्यक्तिगत गणना', [
        ["age-calc","Age","Age on any date","বয়স হিসাব করুন","उम्र निकालें","cake"],
        ["rashi-calc","Rashi","Birth sign","জন্মরাশি দেখুন","जन्म राशि","orbit"],
        ["numbers-calc","Numerology","Name and birth numbers","সংখ্যাতত্ত্ব দেখুন","अंक ज्योतिष","hash"]
      ]],
      ['Everyday math', 'দৈনন্দিন হিসাব', 'रोज़ की गणना', [
        ["area-calc","Land & Area","Measure land","জমির মাপ","ज़मीन का माप","land-plot"],
        ["daily-calc","Daily Calculator","Everyday calculations","রোজকার হিসাব","दैनिक गणना","calculator"]
      ]]
    ],
    'qr-generator': [
      ['QR codes', 'কিউআর কোড', 'QR कोड', [
        ["generate","QR Maker","Create a QR code","QR কোড বানান","QR बनाएँ","qr-code"],
        ["scan","QR Scanner","Read a QR code","QR কোড পড়ুন","QR पढ़ें","scan-qr-code"]
      ]],
      ['Messages', 'মেসেজ', 'संदेश', [
        ["whatsapp","WhatsApp","Start a direct chat","সরাসরি চ্যাট","सीधी चैट","message-circle"],
        ["mail","Bulk Mail","Prepare group emails","একসঙ্গে ইমেল","समूह ईमेल","mails"]
      ]]
    ],
    'greetings': [
      ['Cards & invitations', 'শুভেচ্ছা ও নিমন্ত্রণ', 'शुभकामनाएँ और निमंत्रण', [
        ["wish","Greetings","Birthdays, festivals & more","জন্মদিন ও উৎসব","जन्मदिन और त्योहार","gift"],
        ["wed","Wedding Invite","Design an invitation","বিয়ের নিমন্ত্রণপত্র","शादी का निमंत्रण","heart"]
      ]]
    ],
    'gst-invoice': [
      ['Business tools', 'ব্যবসার কাজ', 'व्यापार के टूल', [
        ["invoice","GST Invoice","Create a tax invoice","জিএসটি বিল বানান","GST बिल बनाएँ","receipt-indian-rupee"],
        ["receipt","Receipt & Cash","Record a payment","টাকার রসিদ","भुगतान की रसीद","wallet"],
        ["cheque","Cheque Helper","Fill in a cheque","চেক লিখুন","चेक भरें","banknote"],
        ["notice","Notice Poster","Create a shop notice","দোকানের নোটিশ","दुकान की सूचना","megaphone"]
      ]]
    ],
    'biodata-maker': [
      ['Career documents', 'চাকরির নথি', 'नौकरी के दस्तावेज़', [
        ["biodata","Biodata & CV","Build your résumé","বায়োডাটা বানান","रिज़्यूमे बनाएँ","file-user"],
        ["ats","ATS Checker","Review your CV","সিভি যাচাই করুন","CV जाँचें","file-search"]
      ]]
    ],
    'math-studio': [
      ['Functions & equations', 'ফাংশন ও সমীকরণ', 'फलन और समीकरण', [
        ["graph","Graph","Plot a function","গ্রাফ আঁকুন","ग्राफ़ बनाएँ","chart-spline"],
        ["sci","Scientific","Advanced calculations","বৈজ্ঞানিক হিসাব","वैज्ञानिक गणना","square-radical"],
        ["solver","Solver","Solve equations","সমীকরণ সমাধান","समीकरण हल करें","equal"]
      ]],
      ['Data & measures', 'তথ্য ও পরিমাপ', 'डेटा और माप', [
        ["matrix","Matrix","Matrix calculations","ম্যাট্রিক্সের হিসাব","मैट्रिक्स गणना","grid-3x3"],
        ["stats","Statistics","Analyze numbers","পরিসংখ্যান","आँकड़े","chart-column"],
        ["convert","Units","Convert measurements","একক বদলান","इकाई बदलें","ruler"]
      ]]
    ],
    'investment-calc': [
      ['Savings & investments', 'সঞ্চয় ও বিনিয়োগ', 'बचत और निवेश', [
        ["fd","Fixed Deposit","One-time deposit","এককালীন জমা","एकमुश्त जमा","landmark"],
        ["rd","Recurring Deposit","Monthly deposits","মাসিক জমা","मासिक जमा","calendar-plus"],
        ["sip","SIP","Monthly investing","মাসিক বিনিয়োগ","मासिक निवेश","chart-line"],
        ["ppf","PPF","Yearly contributions","বার্ষিক জমা","सालाना जमा","shield-check"]
      ]]
    ],
    'percentage-emi': [
      ['Money calculators', 'টাকার হিসাব', 'पैसों की गणना', [
        ["percent","Percentage","Discount and GST","ছাড় ও জিএসটি","छूट और GST","badge-percent"],
        ["emi","Loan EMI","Monthly repayment","মাসিক কিস্তি","मासिक किस्त","calendar-clock"]
      ]]
    ],
    'word-counter': [
      ['Text tools', 'লেখার কাজ', 'टेक्स्ट टूल', [
        ["count","Word Count","Words and reading time","শব্দ ও পড়ার সময়","शब्द और पढ़ने का समय","list-ordered"],
        ["case","Change Case","Upper, lower or title","বড় ও ছোট হাতের অক্ষর","बड़े और छोटे अक्षर","case-sensitive"],
        ["clean","Clean Text","Trim extra spaces","বাড়তি ফাঁক সরান","अतिरिक्त स्पेस हटाएँ","eraser"]
      ]]
    ],
    'hardware-tester': [
      ['Check your device', 'ডিভাইস যাচাই', 'डिवाइस जाँचें', [
        ["keys","Keyboard","Check key presses","কী পরীক্ষা করুন","कुंजियाँ जाँचें","keyboard"],
        ["media","Mic & Camera","Check sound and video","শব্দ ও ভিডিও পরীক্ষা","आवाज़ और वीडियो","video"],
        ["screen","Display","Find dead pixels","স্ক্রিন পরীক্ষা","स्क्रीन जाँचें","monitor"]
      ]]
    ]
  };
  const colors = ['#db454b','#4e66bb','#128377','#b56820','#3272ae','#8153aa','#44637c'];
  function badge(icon, index) {
    const color = colors[index % colors.length];
    return `<span class="ks-icon" style="--ks-color:${color}" aria-hidden="true">
      <svg viewBox="0 0 24 24" width="25" height="25" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${window.kpStudioIcons[icon]}</svg>
    </span>`;
  }

  function catalog(container, groups) {
    let index = 0;
    const labels = [];
    function label(node, translations) {
      labels.push([node, translations]);
    }
    for (const [en,bn,hi,items] of groups) {
      const section = document.createElement('section');
      section.className = 'ks-group';
      const heading = document.createElement('h2');
      label(heading, [en,bn,hi]);
      section.append(heading);
      for (const [route,title,english,bengali,hindi,icon] of items) {
        const link = document.createElement('a');
        link.className = 'ks-card';
        link.href = route.endsWith('.html') ? './'+route : '#'+route;
        link.innerHTML = badge(icon,index++)+'<span><strong></strong><small></small></span>';
        link.querySelector('strong').textContent = title;
        label(link.querySelector('small'),[english,bengali,hindi]);
        section.append(link);
      }
      container.append(section);
    }
    function translate() {
      const i = {bn:1,hi:2}[document.documentElement.lang] || 0;
      for (const [node,translations] of labels) node.textContent = translations[i];
    }
    translate();
    new MutationObserver(translate).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
  }

  const page = location.pathname.split('/').pop().replace(/\.html$/, '');
  // Keep chat in the navigation row so it cannot cover workspace controls.
  function workspaceNav(link) {
    const row = document.createElement('div');
    row.className = 'ks-work-nav';
    link.before(row);
    row.append(link);
    return row;
  }
  if (page === 'pdf-merge') {
    workspaceNav(document.querySelector('.pdf-return'));
    window.kpRenderCatalog = catalog;
    return;
  }
  if (page === 'biodata-maker' && location.hash === '#letter') {
    location.replace('./form-pad.html'+location.search+'#letter');
    return;
  }
  const main = document.querySelector('#tool-main');
  if (!main || !studios[page]) return;
  const groups = studios[page];
  const title = window.kpIdentity.name(page);
  const rows = groups.flatMap(group=>group[3]);
  const home = document.createElement('div');
  home.className = 'ks-home';
  home.innerHTML = '<header class="ks-heading"><h1><span class="tv-studio-mark" aria-hidden="true">'+window.kpIdentity.icon(page)+'</span>'+title+'</h1></header><div class="ks-catalog"></div>';
  catalog(home.querySelector('.ks-catalog'),groups);
  const back = document.createElement('a');
  back.className = 'ks-return';
  back.href = '#tools';
  back.textContent = '← '+title;
  const heading = document.createElement('h1');
  heading.className = 'ks-tool-title';
  main.querySelector('.hub-back-nav').after(home,back,heading);
  const workNav = workspaceNav(back);
  main.classList.add('ks-main');
  document.body.classList.add('ks-page');

  const chat = document.querySelector('.ai-chatbot-btn');
  const compact = matchMedia('(max-width: 960px)');
  function placeChat() {
    if (!chat) return;
    if (!home.hidden && compact.matches) home.querySelector('header').append(chat);
    else if (compact.matches) workNav.append(chat);
    else if (main.contains(chat)) document.querySelector('#ai-chatbot-root').after(chat);
  }
  compact.addEventListener('change',placeChat);

  // Existing hash-driven studios keep their own mode handlers and data.
  // The pages below previously switched only via local controls.
  function selectTool(key) {
    if (page === 'investment-calc') document.querySelector('[data-imode="'+key+'"]:not(.active)')?.click();
    if (page === 'greetings') document.querySelector('.gr-mode-tabs [data-mode="'+key+'"]')?.click();
    if (page === 'bengali-calendar') {
      const events = ['hol','mar','sub','tit'].includes(key);
      document.querySelector('#bc-tabs [data-f="'+(events?key:'all')+'"]').click();
      if (events) document.getElementById('bc-tabs').scrollIntoView({block:'start'});
    }
    for (const el of main.querySelectorAll('[data-ks-for]')) {
      el.classList.toggle('ks-off',!el.dataset.ksFor.split(' ').includes(key));
    }
  }

  let previous;
  function sync() {
    const hash = page === 'math-studio' && location.hash === '#units' ? 'convert' : location.hash.slice(1);
    const params = new URLSearchParams(location.search);
    const preset = page === 'image-resizer' && !hash && (params.has('kb') || params.has('preset'));
    const selected = rows.find(row=>row[0]===hash);
    const key = selected?.[0];
    // Preserve shared greeting URLs, bookmarks and in-page anchors.
    const showHome = hash === 'tools' || (!preset && (!hash || hash === 'tool-main' || hash === 'top'));
    heading.textContent = selected?.[1] || title;
    const sectionTitle = main.querySelector('#ic-ws-title,#wc-ws-title');
    if (sectionTitle && selected) sectionTitle.textContent = selected[1];
    home.hidden = !showHome;
    back.hidden = showHome;
    main.classList.toggle('ks-browse',showHome);
    main.dataset.ksTool = key || '';
    placeChat();
    if (page === 'hardware-tester') {
      if (key !== 'media') document.getElementById('ht-stop-btn').click();
      document.getElementById('ht-last').textContent = key === 'media'
        ? 'Choose a device to start the test.' : 'Press any key to verify it registers…';
    }
    if (!showHome) {
      if (key) {
        if (previous !== undefined) window.scrollTo({top:0,behavior:'instant'});
        selectTool(key);
        if (previous !== undefined) back.focus({preventScroll:true});
      }
    } else if (previous) {
      const last = [...home.querySelectorAll('a')].find(a=>a.hash==='#'+previous);
      last?.focus({preventScroll:true});
      last?.scrollIntoView({block:'nearest'});
    }
    previous = key || '';
  }
  // Run before the studio hash handlers measure canvas and preview dimensions.
  window.addEventListener('hashchange',sync,true);
  window.addEventListener('pageshow',e=>{ if(e.persisted) sync(); });
  sync();
})();
