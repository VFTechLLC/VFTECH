(function(){
  'use strict';
  var settings=window.VFTechServices||{},catalog=window.VFTechPrices||{builds:[],plans:[]};
  var contact=document.getElementById('book-form'),signin=document.getElementById('vf-account-form');
  function element(tag,cls,text){var node=document.createElement(tag);if(cls)node.className=cls;if(text)node.textContent=text;return node;}
  function plan(id){return catalog.builds.concat(catalog.plans).find(function(p){return p.id===id;});}
  // Annual plans (Accounts spec, phase 4): ten times the monthly price, two months free.
  function monthlyCents(p){var m=/^\$([\d,]+)/.exec(p&&p.price||'');return m?Number(m[1].replace(/,/g,''))*100:0;}
  function usd(c){return '$'+(c/100).toLocaleString('en-US');}
  function priceText(p,interval){return interval==='year'?usd(monthlyCents(p)*10)+' a year':String(p&&p.price||'').replace('/mo',' a month');}
  function savingText(p){return usd(monthlyCents(p)*2);}
  var cardInterval='month';
  var api;
  try{api=settings.apiBase?new URL(settings.apiBase.replace(/\/$/,'')+'/',location.origin):null;if(api&&api.origin!==location.origin)api=null;}catch{api=null;}
  async function call(path,data,csrf){var headers={'Accept':'application/json'};if(data!==undefined)headers['Content-Type']='application/json';if(csrf)headers['X-CSRF-Token']=csrf;var response=await fetch(new URL(path,api),{method:data===undefined?'GET':'POST',credentials:'same-origin',headers:headers,body:data===undefined?undefined:JSON.stringify(data),signal:AbortSignal.timeout(15000)});var result;try{result=await response.json();}catch{throw Error('The service could not respond. Please try again.');}if(!response.ok)throw Error(result.error||'The request could not be completed.');return result;}
  // Subscribe buttons on the plan cards (features page) only show when the Worker has billing switched on.
  // In test mode (sandbox key) they show only for signed-in testers, once /api/billing says billing is on for them.
  function showSubscribe(){document.querySelectorAll('[data-vf-subscribe]').forEach(function(link){link.hidden=false;});}
  if(settings.billingEnabled)showSubscribe();
  else if(settings.billingTest&&api&&document.querySelector('[data-vf-subscribe]'))call('billing').then(function(d){if(d&&d.enabled)showSubscribe();}).catch(function(){});
  // Plan states across the site (Accounts spec, phase 1b): the header shows Sign in, or the customer's initials and
  // plan chip with an account menu; the plan cards say Choose / Upgrade / Your plan / Manage subscription.
  // Whether a Choose/Upgrade button shows at all is still decided by the billing gate above.
  // One /api/session call per page, only where accounts are switched on.
  var TIERS=['free','essentials','standard','priority'];
  function tierLabel(tier){return tier==='free'?'Free':(plan(tier)||{name:tier}).name;}
  function planCards(session){
    var tier=session?((session.plan&&session.plan.tier)||'free'):null;
    document.querySelectorAll('[data-vf-plan-card]').forEach(function(card){
      var id=card.getAttribute('data-vf-plan-card'),link=card.querySelector('[data-vf-subscribe]');if(!link)return;
      var name=tierLabel(id);card.classList.remove('vfs-current');link.removeAttribute('aria-current');link.classList.remove('vfs-secondary');
      if(!tier||tier==='free'){link.textContent=(tier?'Upgrade to ':'Choose ')+name;link.href='account.html?subscribe='+id+(cardInterval==='year'?'&interval=year':'');return;}
      link.hidden=false;link.href='account.html#vf-billing';
      if(id===tier){link.textContent='Your plan';link.setAttribute('aria-current','true');card.classList.add('vfs-current');}
      else{link.textContent='Manage subscription';link.classList.add('vfs-secondary');}
    });
  }
  document.querySelectorAll('[data-vf-interval]').forEach(function(button){button.addEventListener('click',function(){
    cardInterval=button.getAttribute('data-vf-interval');
    document.querySelectorAll('[data-vf-interval]').forEach(function(b){b.setAttribute('aria-pressed',String(b===button));});
    document.querySelectorAll('[data-vf-plan-card]').forEach(function(card){
      var value=card.querySelector('[data-vf-monthly]'),save=card.querySelector('[data-vf-saving]'),link=card.querySelector('[data-vf-subscribe]');
      if(value)value.textContent=value.getAttribute(cardInterval==='year'?'data-vf-yearly':'data-vf-monthly');
      if(save)save.hidden=cardInterval!=='year';
      if(link&&/subscribe=/.test(link.getAttribute('href')||''))link.href='account.html?subscribe='+card.getAttribute('data-vf-plan-card')+(cardInterval==='year'?'&interval=year':'');
    });
  });});
  // Payment rules (spec phase 2): one banner on every page while a payment is owed, a dispute or missing payment
  // method locks the account, or the card on file expires soon. The account page shows the payment screen instead.
  function shortDate(seconds){return new Date(seconds*1000).toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric',timeZone:'UTC'});}
  var LOCKED={payment_required:true,suspended:true};
  function paymentNotice(p){
    if(!p||p.tier==='free'&&!p.standing)return null;
    if(p.reason==='staff')return {text:'Your account is on hold. Contact us and we’ll sort it out.',action:'Contact us',href:'contact.html'};
    if(p.standing==='past_due')return {text:'Your last payment didn’t go through. Update your payment method so your plan keeps running.',action:'Fix payment',portal:true};
    if(p.standing==='payment_required'&&p.reason==='dispute')return {text:'A payment on your account is disputed, so your plan is paused until it’s resolved.',action:'Contact us',href:'contact.html'};
    if(p.standing==='payment_required'&&p.reason==='no_payment_method')return {text:'Your plan needs a payment method. Add one to keep your plan running.',action:'Add payment method',portal:true};
    if(p.standing==='payment_required')return {text:'Payment needed: work on your plan is paused until what’s owed is paid'+(p.suspendsOn?'. It’s suspended on '+shortDate(p.suspendsOn):'')+'.',action:'Pay now',href:'account.html'};
    if(p.standing==='suspended')return {text:'Your plan is suspended. Pay what’s owed'+(p.closesOn?' by '+shortDate(p.closesOn):'')+' to restore it straight away.',action:'Pay now',href:'account.html'};
    if(p.card&&p.tier!=='free'&&(p.card.expiring||p.card.expired))return {text:'Your card ending '+p.card.last4+(p.card.expired?' has expired':' expires '+p.card.expires)+'. Update it to avoid a failed payment.',action:'Update card',portal:true};
    return null;
  }
  async function openPortal(csrf,button){if(button)button.disabled=true;try{location.href=(await call('billing/portal',{},csrf)).url;}catch(error){if(button){button.disabled=false;button.textContent=error.message;}}}
  function paymentBanner(session){
    var old=document.getElementById('vfs-pay-banner');if(old)old.remove();
    var p=session&&session.plan,notice=paymentNotice(p),main=document.querySelector('main');
    if(!notice&&session&&session.customer&&session.customer.closingAt)notice={text:'Your account closes on '+shortDate(session.customer.closingAt)+'. Until then you can change your mind.',action:'Keep my account',run:async function(button){button.disabled=true;try{await call('account/keep',{},session.csrfToken);location.reload();}catch(error){button.disabled=false;button.textContent=error.message;}}};
    if(!notice||!main)return;
    if(p&&LOCKED[p.standing]&&document.getElementById('vf-account-home'))return; // the payment screen says it already
    var bar=element('div','vfs-pay-banner'+(LOCKED[p.standing]?' vfs-pay-banner-urgent':''));bar.id='vfs-pay-banner';bar.setAttribute('role','status');
    var inner=element('div','vfs-pay-banner-inner');inner.append(element('p','',notice.text));
    var go;if(notice.portal||notice.run){go=element('button','vfs-button',notice.action);go.type='button';go.addEventListener('click',function(){if(notice.run)notice.run(go);else openPortal(session.csrfToken,go);});}
    else{go=element('a','vfs-button',notice.action);go.href=notice.href;}
    inner.append(go);bar.append(inner);main.prepend(bar);
  }
  var header={session:null};
  function accountHeader(session){
    header.session=session;
    var nav=document.getElementById('site-nav'),list=nav&&nav.querySelector('ul');if(!list)return false;
    var item=list.querySelector('li.vfs-acct')||(list.querySelector('a[href="account.html"]')||{}).parentElement;
    if(!item||item.parentElement!==list){item=element('li');var contact=list.querySelector('a.tab');list.insertBefore(item,contact?contact.closest('li'):null);}
    item.className='';item.textContent='';
    if(!session){var link=element('a','','Sign in');link.href='account.html';if(/\/account\.html$/.test(location.pathname))link.setAttribute('aria-current','page');item.append(link);return false;}
    var tier=(session.plan&&session.plan.tier)||'free',who=session.customer||{};
    var words=String(who.name||'').trim().split(/\s+/).filter(Boolean);
    var initials=(words.length?words.slice(0,2).map(function(w){return w[0];}).join(''):String(who.email||'?')[0]).toUpperCase();
    item.className='vfs-acct';
    var button=element('button','vfs-acct-btn');button.type='button';button.setAttribute('aria-expanded','false');button.setAttribute('aria-controls','vfs-acct-menu');
    button.setAttribute('aria-label','Account menu for '+(who.name||who.email||'you')+', '+tierLabel(tier)+' plan');
    var avatar=element('span','vfs-acct-initials',initials);avatar.setAttribute('aria-hidden','true');
    var chip=element('span','vfs-chip vfs-chip-'+tier);chip.setAttribute('aria-hidden','true');
    if(tier==='priority'){chip.append(element('span','vfs-star','★'),document.createTextNode(' Priority'));}else chip.textContent=tierLabel(tier);
    button.append(avatar,chip);
    var menu=element('ul','vfs-acct-menu');menu.id='vfs-acct-menu';menu.hidden=true;
    function entry(label,href,run){var li=element('li'),node;if(href){node=element('a','',label);node.href=href;}else{node=element('button','',label);node.type='button';node.addEventListener('click',run);}li.append(node);menu.append(li);return node;}
    entry('Account','account.html');
    entry('Manage subscription','account.html#vf-billing');
    if(tier!=='free')entry('Payment methods',null,async function(){this.disabled=true;try{location.href=(await call('billing/portal',{},session.csrfToken)).url;}catch(error){this.disabled=false;this.textContent=error.message;}});
    entry('Sign out',null,async function(){this.disabled=true;try{await call('auth/logout',{},session.csrfToken);}catch{}location.href=/\/account\.html$/.test(location.pathname)?location.pathname:location.href;});
    function open(state){button.setAttribute('aria-expanded',String(state));menu.hidden=!state;}
    button.addEventListener('click',function(){open(menu.hidden);});
    item.addEventListener('keydown',function(event){if(event.key==='Escape'&&!menu.hidden){open(false);button.focus();}});
    document.addEventListener('click',function(event){if(!item.contains(event.target))open(false);});
    item.append(button,menu);
    var logout=document.getElementById('vf-logout');if(logout)logout.hidden=true;
    return true;
  }
  if(api&&settings.accountsEnabled){
    call('session').then(function(s){var session=s&&s.authenticated?s:null;accountHeader(session);paymentBanner(session);
      if(session&&document.querySelector('[data-vf-plan-card]'))planCards(session);
    }).catch(function(){});
    document.addEventListener('vf-session',function(event){accountHeader(event.detail);paymentBanner(event.detail);});
  }
  var loader;
  function loadCaptcha(){if(window.turnstile)return Promise.resolve();if(loader)return loader;loader=new Promise(function(resolve,reject){window.vfTechTurnstileReady=resolve;var script=element('script');script.src='https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit&onload=vfTechTurnstileReady';script.async=true;script.onerror=function(){reject(Error('Verification could not load. Please try again.'));};document.head.append(script);});return loader;}
  function verification(container,action,submit,status){var token='',widget=null;submit.disabled=true;loadCaptcha().then(function(){widget=turnstile.render(container,{sitekey:settings.turnstileSiteKey,action:action,size:'flexible',callback:function(value){token=value;submit.disabled=false;},'expired-callback':function(){token='';submit.disabled=true;status.textContent='Verification expired. Please verify again.';},'error-callback':function(){token='';submit.disabled=true;status.textContent='Verification could not complete. Please try again.';}});}).catch(function(error){status.textContent=error.message;});return {get:function(){return token;},reset:function(){token='';submit.disabled=true;if(widget!==null)turnstile.reset(widget);}};}
  function trap(form){var box=element('div','vfs-trap'),label=element('label','','Leave this field empty'),input=element('input');input.name='website';input.autocomplete='off';input.tabIndex=-1;input.setAttribute('aria-hidden','true');label.append(input);box.append(label);box.setAttribute('aria-hidden','true');form.append(box);return input;}
  if(contact){
    Object.entries({name:80,email:254,business:160,phone:40,times:300,message:4000}).forEach(function(pair){var input=contact.elements.namedItem(pair[0]);if(input)input.maxLength=pair[1];});
    var selected=plan(new URLSearchParams(location.search).get('plan')),selection=element('input');selection.type='hidden';selection.name='planId';selection.value=selected?selected.id:'';contact.append(selection);
    if(selected){var note=element('p','vfs-contact-status','Selected: '+selected.name+' · '+selected.price+'. This requests a discussion; it does not purchase or activate a plan.');contact.prepend(note);}
    var honey=trap(contact),submit=contact.querySelector('button[type=submit]'),hint=document.getElementById('submit-hint');
    if(api&&settings.contactEnabled&&settings.turnstileSiteKey){
      submit.firstChild.textContent='Send my request ';hint.textContent='Complete verification, then send your request to VFTech. Avoid passwords, payment details and sensitive documents. Requests are retained for up to 31 days in the portal.';
      var container=element('div');container.id='vf-contact-captcha';contact.querySelector('.submit-row').before(container);
      var status=element('p','vfs-contact-status');status.id='vf-contact-status';status.setAttribute('role','status');container.after(status);
      var captcha=verification(container,'contact',submit,status),key=crypto.randomUUID(),lastBody='';
      contact.addEventListener('submit',async function(event){
        event.preventDefault();event.stopImmediatePropagation();if(!contact.reportValidity())return;if(!captcha.get()){status.textContent='Complete verification before sending.';return;}
        var fd=new FormData(contact),payload={name:fd.get('name'),email:fd.get('email'),business:fd.get('business'),phone:fd.get('phone'),times:fd.get('times'),topics:fd.getAll('topic'),message:fd.get('message'),planId:selection.value,website:honey.value};
        var fingerprint=JSON.stringify(payload);if(lastBody&&lastBody!==fingerprint)key=crypto.randomUUID();lastBody=fingerprint;payload.idempotencyKey=key;payload.turnstileToken=captcha.get();submit.disabled=true;status.textContent='Sending your request…';
        try{var result=await call('contact',payload);status.textContent='Thanks, your request was sent. We will reply by email soon.';contact.reset();selection.value=selected?selected.id:'';key=crypto.randomUUID();lastBody='';document.getElementById('form-out').hidden=true;}catch(error){status.textContent=error.message||'The request could not be sent. Please try again.';}finally{captcha.reset();}
      },true);
    }else{submit.firstChild.textContent='Prepare my request ';hint.textContent='Email delivery is not enabled. This form prepares a request for you to copy; nothing is sent.';var output=document.querySelector('#form-out>p');if(output)output.textContent='Nothing has been sent. Copy this request for your records. A business inbox still needs to be configured.';}
  }
  if(signin&&api&&settings.accountsEnabled&&settings.turnstileSiteKey){
    var accountStatus=document.getElementById('vf-service-status'),codeForm=document.getElementById('vf-code-form'),home=document.getElementById('vf-account-home'),signSubmit=signin.querySelector('button[type=submit]'),state={email:'',challengeId:'',csrf:''};
    accountStatus.textContent='Enter your email and complete verification to receive a sign-in code.';
    var accountCaptcha=verification(document.getElementById('vf-account-captcha'),'account',signSubmit,accountStatus),accountHoney=trap(signin);
    var social=null,providers=[['google','Continue with Google',settings.googleEnabled],['microsoft','Continue with Microsoft',settings.microsoftEnabled]].filter(function(p){return p[2];});
    if(providers.length){social=element('div','vfs-social');providers.forEach(function(p){var link=element('a','vfs-button vfs-secondary',p[1]);link.href=new URL('auth/'+p[0]+'/start',api).href;social.append(link);});social.append(element('p','vfs-small','Or get a one-time code by email:'));signin.before(social);}
    var signinError=new URLSearchParams(location.search).get('signin_error');if(signinError){accountStatus.textContent=signinError;history.replaceState(null,'',location.pathname);}
    function showLoggedOut(){document.dispatchEvent(new CustomEvent('vf-session',{detail:null}));home.hidden=true;signin.hidden=false;if(social)social.hidden=false;codeForm.hidden=true;document.getElementById('vf-account-title').textContent='Create an account or sign in';state.csrf='';state.challengeId='';codeForm.reset();}
    async function showAccount(result){state.csrf=result.csrfToken;document.dispatchEvent(new CustomEvent('vf-session',{detail:{authenticated:true,customer:result.customer,plan:result.plan,csrfToken:result.csrfToken}}));signin.hidden=true;if(social)social.hidden=true;codeForm.hidden=true;home.hidden=false;document.getElementById('vf-account-title').textContent='Your customer account';state.customer=result.customer;state.plan=result.plan||{tier:'free',name:'Free',status:'none'};renderTier();renderPaywall();loadProfile();loadFeatures();accountStatus.textContent='You are signed in.';var list=document.getElementById('vf-requests');list.textContent='Loading your requests…';try{var data=await call('account/requests');list.textContent='';if(!data.requests.length)list.append(element('p','vfs-small','No requests yet. Send a project request using this verified email address.'));data.requests.forEach(function(request){var item=element('article','vfs-request'),selectedPlan=plan(request.planId);item.append(element('strong','',request.business||'Project request'),element('p','',new Date(request.createdAt*1000).toLocaleDateString()+' · '+(request.status==='sent'?'Accepted for email delivery':request.status==='failed'?'Delivery failed':'Processing')),element('p','',request.message));if(selectedPlan)item.append(element('p','',selectedPlan.name+' · '+selectedPlan.price));list.append(item);});}catch(error){list.textContent=error.message;}}
    signin.addEventListener('submit',async function(event){event.preventDefault();if(!signin.reportValidity())return;if(!accountCaptcha.get()){accountStatus.textContent='Complete verification to receive a code.';return;}signSubmit.disabled=true;var fd=new FormData(signin);state.email=String(fd.get('email')).trim().toLowerCase();accountStatus.textContent='Requesting your verification code…';try{var result=await call('auth/request-code',{name:fd.get('name'),email:state.email,website:accountHoney.value,turnstileToken:accountCaptcha.get()});state.challengeId=result.challengeId;signin.hidden=true;codeForm.hidden=false;accountStatus.textContent='A code was accepted for delivery to '+state.email+'. Check your email.';document.getElementById('vf-code').focus();}catch(error){accountStatus.textContent=error.message;}finally{accountCaptcha.reset();}});
    // Two-factor sign-in (Accounts spec, phase 4): the code step after any sign-in method, when the customer turned it on.
    function twoFactorStep(){
      var old=document.getElementById('vf-2fa-step');if(old)old.remove();
      signin.hidden=true;if(social)social.hidden=true;codeForm.hidden=true;
      var form=element('form','vfs-form'),label=element('label','','Code from your authenticator app'),input=element('input'),recovery=false;form.id='vf-2fa-step';
      input.id='vf-2fa-code';label.htmlFor='vf-2fa-code';input.inputMode='numeric';input.autocomplete='one-time-code';input.required=true;input.maxLength=6;input.pattern='[0-9]{6}';
      var swap=element('button','vfs-link','Use a recovery code instead');swap.type='button';
      swap.addEventListener('click',function(){recovery=!recovery;label.textContent=recovery?'Recovery code':'Code from your authenticator app';input.value='';input.inputMode=recovery?'text':'numeric';input.autocomplete=recovery?'off':'one-time-code';input.maxLength=recovery?9:6;input.pattern=recovery?'[A-Za-z2-7]{4}[- ]?[A-Za-z2-7]{4}':'[0-9]{6}';swap.textContent=recovery?'Use the app code instead':'Use a recovery code instead';input.focus();});
      var go=element('button','vfs-button','Verify');go.type='submit';
      var cancel=element('button','vfs-button vfs-secondary','Cancel');cancel.type='button';
      cancel.addEventListener('click',async function(){try{await call('auth/2fa/cancel',{});}catch{}form.remove();signin.hidden=false;if(social)social.hidden=false;accountStatus.textContent='Sign-in cancelled.';});
      var help=element('a','vfs-small','Lost your phone and your recovery codes?');help.href='signin-help.html#two-factor';
      form.append(element('p','','Two-factor sign-in is on for this account. Enter the 6-digit code from your authenticator app.'),label,input,swap,go,cancel,help);
      form.addEventListener('submit',async function(event){event.preventDefault();if(!form.reportValidity())return;go.disabled=true;accountStatus.textContent='Checking your code…';
        try{var result=await call('auth/2fa',recovery?{recoveryCode:input.value}:{code:input.value});form.remove();await showAccount(result);}
        catch(error){accountStatus.textContent=error.message;go.disabled=false;input.select();}});
      codeForm.after(form);input.focus();accountStatus.textContent='Enter your two-factor code to finish signing in.';
    }
    codeForm.addEventListener('submit',async function(event){event.preventDefault();if(!codeForm.reportValidity())return;var submit=codeForm.querySelector('button[type=submit]');submit.disabled=true;accountStatus.textContent='Verifying your code…';try{var result=await call('auth/verify-code',{email:state.email,challengeId:state.challengeId,code:document.getElementById('vf-code').value});codeForm.reset();if(result.twoFactor){twoFactorStep();return;}await showAccount(result);}catch(error){accountStatus.textContent=error.message;}finally{submit.disabled=false;}});
    document.getElementById('vf-change-email').addEventListener('click',function(){showLoggedOut();accountCaptcha.reset();accountStatus.textContent='Enter your email and complete verification for a new code.';document.getElementById('vf-email').focus();});
    document.getElementById('vf-logout').addEventListener('click',async function(){this.disabled=true;try{await call('auth/logout',{},state.csrf);showLoggedOut();accountCaptcha.reset();accountStatus.textContent='You are signed out.';}catch(error){accountStatus.textContent=error.message;}finally{this.disabled=false;}});
    // Billing (backend/billing.js): the customer's plan, Manage billing (Stripe's portal: card, invoices, cancel) and
    // invoices with tax. Subscribing goes through Stripe Checkout after the Terms are accepted. Only when the Worker
    // says billing is on.
    var billingBox=document.getElementById('vf-billing'),billingBody=document.getElementById('vf-billing-body');
    var query=new URLSearchParams(location.search),wantedPlan=query.get('subscribe')||query.get('buy'),billingResult=query.get('billing'),wantedInterval=query.get('interval')==='year'?'year':'month';
    try{if(query.get('subscribe'))sessionStorage.setItem('vf-subscribe-interval',wantedInterval);else wantedInterval=sessionStorage.getItem('vf-subscribe-interval')==='year'?'year':'month';}catch{}
    try{if(wantedPlan&&plan(wantedPlan))sessionStorage.setItem('vf-subscribe',wantedPlan);else wantedPlan=sessionStorage.getItem('vf-subscribe');}catch{}
    if(wantedPlan&&!plan(wantedPlan))wantedPlan=null;
    function monthly(id){return catalog.plans.some(function(p){return p.id===id;});}
    if(billingResult||query.get('subscribe')||query.get('buy')||query.get('interval'))history.replaceState(null,'',location.pathname);
    if(wantedPlan&&settings.billingEnabled)accountStatus.textContent='Sign in to '+(monthly(wantedPlan)?'subscribe to ':'pay for ')+plan(wantedPlan).name+'.';
    function money(cents,currency){return (cents/100).toLocaleString('en-US',{style:'currency',currency:(currency||'usd').toUpperCase()});}
    function day(seconds){return new Date(seconds*1000).toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'});}
    async function goTo(path,data,button){button.disabled=true;try{var result=await call(path,data,state.csrf);location.href=result.url;}catch(error){accountStatus.textContent=error.message;button.disabled=false;}}
    function subscribeForm(id){
      var chosen=plan(id),recurring=monthly(id),form=element('form','vfs-form vfs-subscribe');
      var interval=wantedInterval,summary=element('p','');
      function describe(){summary.textContent='Subscribe to '+chosen.name+' for '+priceText(chosen,interval)+', plus tax where it applies. '+(interval==='year'?'Billed yearly, two months free ('+savingText(chosen)+' less than monthly); we remind you 30 days before it renews. Switch to monthly or cancel from this page; either takes effect at the end of the year.':'Billed monthly; cancel any time from this page.');}
      if(recurring){var toggle=element('div','vfs-range vfs-interval');toggle.setAttribute('role','group');toggle.setAttribute('aria-label','Billing period');
        [['month','Monthly · '+priceText(chosen,'month')],['year','Annual · '+priceText(chosen,'year')]].forEach(function(o){var b=element('button','',o[1]);b.type='button';b.setAttribute('data-vf-choose-interval',o[0]);b.setAttribute('aria-pressed',String(o[0]===interval));b.addEventListener('click',function(){interval=o[0];toggle.querySelectorAll('button').forEach(function(x){x.setAttribute('aria-pressed',String(x===b));});describe();});toggle.append(b);});
        describe();form.append(toggle,summary);}
      else form.append(element('p','',recurring?'':'Pay for '+chosen.name+': '+chosen.price.replace(' Fixed','')+' one-time, plus tax where it applies. The receipt will appear in your billing history.'));
      var label=element('label','vfs-check'),box=element('input');box.type='checkbox';box.required=true;box.id='vf-accept-terms';label.append(box,document.createTextNode(' I have read and agree to the '));var link=element('a','','Terms of Service');link.href='terms.html';link.target='_blank';label.append(link,document.createTextNode(' (version '+(catalog.termsVersion||'1.0')+')'+(recurring?', including section 5 for '+chosen.name+'. Renews automatically; no refunds for partial periods.':'.')));
      var go=element('button','vfs-button','Continue to secure payment');go.type='submit';
      var other=element('button','vfs-button vfs-secondary',recurring?'Choose another plan':'Not now');other.type='button';other.addEventListener('click',function(){try{sessionStorage.removeItem('vf-subscribe');}catch{}renderBilling({enabled:true,subscription:null,invoices:[]});});
      form.append(element('p','vfs-small','Pay by card (Visa, Mastercard, Amex, Discover), Google Pay, or US bank account (ACH).'),label,go,other);
      form.addEventListener('submit',function(event){event.preventDefault();if(!form.reportValidity())return;try{sessionStorage.removeItem('vf-subscribe');sessionStorage.removeItem('vf-subscribe-interval');}catch{}accountStatus.textContent='Opening secure payment…';goTo('billing/checkout',recurring?{itemId:id,interval:interval,acceptTerms:true}:{itemId:id,acceptTerms:true},go);});
      return form;
    }
    // Accounts & Subscriptions spec, phase 1: plan header with badge and tier theme, profile editing, the plan
    // features hub and Manage subscription (upgrade now, switch at renewal, cancel to Free, undo).
    var TIERS=['free','essentials','standard','priority'];
    function tierName(id){return id==='free'?'Free':(plan(id)||{name:id}).name;}
    function renderTier(){
      var p=state.plan||{tier:'free',status:'none'},c=state.customer||{},tier=TIERS.indexOf(p.tier)>=0?p.tier:'free',nm=String(c.name||'').trim();
      document.getElementById('vf-tier-card').className='vfs-tier vfs-tier-'+tier;
      document.getElementById('vf-avatar').textContent=(nm?nm.split(/\s+/).slice(0,2).map(function(w){return w.charAt(0);}).join(''):String(c.email||'?').charAt(0)).toUpperCase();
      document.getElementById('vf-profile').textContent=nm||'Customer';
      document.getElementById('vf-profile-sub').textContent=[state.business,c.email].filter(Boolean).join(' · ');
      document.getElementById('vf-plan-badge').textContent=tier==='priority'?'★ Priority':tierName(tier);
      var line='No plan yet · Free account, no service plan';
      if(p.status==='past_due'||p.status==='unpaid'||p.status==='incomplete')line=(p.name||'Your plan')+' · payment failed: update your payment method below';
      else if(p.status!=='none'&&p.cancelAtPeriodEnd&&p.periodEnd)line='Ends '+day(p.periodEnd)+', then Free';
      else if(p.status!=='none'&&p.pendingPlanName&&p.periodEnd)line='Changes to '+p.pendingPlanName+(p.pendingInterval&&p.pendingInterval!==p.interval?(p.pendingInterval==='year'?' annual':' monthly'):'')+' on '+day(p.periodEnd);
      else if(p.status!=='none'&&p.periodEnd)line='Renews '+day(p.periodEnd)+' · '+priceText(plan(p.planId),p.interval)+(p.interval==='year'?' (annual)':'');
      document.getElementById('vf-plan-line').textContent=line;
    }
    async function loadProfile(){try{var pr=(await call('account/profile')).profile;state.business=pr.business||'';document.getElementById('vf-p-name').value=pr.name||'';document.getElementById('vf-p-business').value=pr.business||'';document.getElementById('vf-p-phone').value=pr.phone||'';renderTier();}catch{}}
    var profileForm=document.getElementById('vf-profile-form');
    if(profileForm)profileForm.addEventListener('submit',async function(event){event.preventDefault();var save=profileForm.querySelector('button[type=submit]');save.disabled=true;var fd=new FormData(profileForm);try{var pr=(await call('account/profile',{name:fd.get('name'),business:fd.get('business'),phone:fd.get('phone')},state.csrf)).profile;state.customer.name=pr.name;state.business=pr.business;renderTier();document.getElementById('vf-profile-edit').open=false;accountStatus.textContent='Profile saved.';}catch(error){accountStatus.textContent=error.message;}finally{save.disabled=false;}});
    function renderPaywall(){
      var p=state.plan||{},locked=!!LOCKED[p.standing],old=document.getElementById('vf-paywall');if(old)old.remove();
      home.classList.toggle('vfs-account-locked',locked);if(!locked)return;
      var wall=element('section','vfs-paywall');wall.id='vf-paywall';wall.setAttribute('aria-labelledby','vf-paywall-title');
      var title=p.reason==='staff'?'Your account is on hold':p.standing==='suspended'?'Your plan is suspended':p.reason==='dispute'?'A payment is disputed':p.reason==='no_payment_method'?'Add a payment method':'Payment needed';
      var h=element('h3','',title);h.id='vf-paywall-title';wall.append(h);
      var text=p.reason==='staff'?'Your account is on hold, so your plan’s features are off for now. Contact us and we’ll sort it out together.':p.reason==='dispute'?'A charge on your account is being disputed with your bank, so work on your plan is paused until it’s resolved. Contact us and we’ll sort it out together.'
        :p.reason==='no_payment_method'?'Your '+(p.name||'')+' plan needs a payment method on file. Add a card or bank account to keep it running.'
        :p.standing==='suspended'?'Your '+(p.name||'')+' plan is suspended because of an unpaid balance, so its features are off. Paying everything owed restores it straight away.'+(p.closesOn?' If it’s still unpaid on '+shortDate(p.closesOn)+', the plan closes.':'')
        :'We couldn’t collect payment for your '+(p.name||'')+' plan, so work on it is paused until what’s owed is paid.'+(p.suspendsOn?' If it’s still unpaid on '+shortDate(p.suspendsOn)+', the plan is suspended.':'');
      wall.append(element('p','',text));
      var actions=element('div','vfs-paywall-actions');
      if(p.reason!=='dispute'&&p.reason!=='no_payment_method'&&p.reason!=='staff'){var pay=element('a','vfs-button','Pay what’s owed');pay.hidden=true;actions.append(pay);
        call('billing').then(function(d){var open=(d.invoices||[]).filter(function(i){return i.status==='open'&&i.url;});if(open.length){pay.href=open[0].url;pay.target='_blank';pay.rel='noopener';var owed=open.reduce(function(sum,i){return sum+(i.total||0);},0);pay.textContent='Pay what’s owed ($'+(owed/100).toLocaleString('en-US',{minimumFractionDigits:2})+')';pay.hidden=false;}}).catch(function(){});}
      var method=element('button','vfs-button'+(p.reason==='no_payment_method'?'':' vfs-secondary'),p.reason==='no_payment_method'?'Add payment method':'Update payment method');method.type='button';method.addEventListener('click',function(){openPortal(state.csrf,method);});
      if(p.reason!=='dispute'&&p.reason!=='staff')actions.append(method);
      var talk=element('a','vfs-button vfs-secondary','Contact us');talk.href='contact.html';actions.append(talk);
      wall.append(actions,element('p','vfs-small',p.reason==='staff'?'Until then, only contact, billing and sign out are available.':'Until then, only billing, contact and sign out are available.'));
      document.getElementById('vf-tier-card').after(wall);
    }
    // Your data and account (Accounts spec, phase 3): download everything as JSON, or close the account.
    var exportButton=document.getElementById('vf-export'),closeStart=document.getElementById('vf-close-start'),closeBody=document.getElementById('vf-close-body');
    if(exportButton)exportButton.addEventListener('click',async function(){exportButton.disabled=true;try{var response=await fetch(new URL('account/export',api),{credentials:'same-origin'});if(!response.ok)throw Error((await response.json().catch(function(){return {};})).error||'The download could not start.');var link=element('a');link.href=URL.createObjectURL(await response.blob());link.download='vftech-account-data.json';document.body.append(link);link.click();link.remove();setTimeout(function(){URL.revokeObjectURL(link.href);},10000);}catch(error){closeBody.textContent=error.message;}finally{exportButton.disabled=false;}});
    if(closeStart)closeStart.addEventListener('click',function(){
      closeBody.textContent='';closeStart.hidden=true;
      var p=state.plan||{},paid=p.tier&&p.tier!=='free'&&p.periodEnd&&!p.cancelAtPeriodEnd,when=paid?shortDate(p.periodEnd):shortDate(Math.floor(Date.now()/1000)+14*86400);
      var box=element('div','vfs-close-box');
      box.append(element('p','',paid?'Your '+p.name+' plan stops renewing and your account stays open until '+when+', then closes. You can change your mind until then. Or close now: the plan and the account end straight away, with no refund for the rest of the period.':'Your account closes in 14 days, on '+when+'. You can change your mind until then, or close it now.'),
        element('p','vfs-small','Closing deletes your profile, sign-ins and requests. Invoices stay with our payment provider as tax records. Download your data first if you want a copy.'));
      var send=element('button','vfs-button','Email me a code');send.type='button';
      var cancel=element('button','vfs-button vfs-secondary','Never mind');cancel.type='button';cancel.addEventListener('click',function(){closeBody.textContent='';closeStart.hidden=false;});
      var note=element('p','vfs-small vfs-form-note');note.setAttribute('role','alert');
      box.append(send,cancel,note);closeBody.append(box);send.focus();
      send.addEventListener('click',async function(){send.disabled=true;note.textContent='';
        try{var challenge=await call('account/close/code',{},state.csrf);}catch(error){note.textContent=error.message;send.disabled=false;return;}
        send.remove();
        var form=element('form','vfs-form'),emailLabel=element('label','','Type your email to confirm'),emailInput=element('input'),codeLabel=element('label','','The six-digit code we just emailed you'),codeInput=element('input');
        emailInput.type='email';emailInput.id='vf-close-email';emailInput.required=true;emailInput.autocomplete='off';emailLabel.htmlFor='vf-close-email';
        codeInput.id='vf-close-code';codeInput.required=true;codeInput.inputMode='numeric';codeInput.pattern='[0-9]{6}';codeInput.maxLength=6;codeInput.autocomplete='one-time-code';codeLabel.htmlFor='vf-close-code';
        var later=element('button','vfs-button',paid?'Close my account on '+when:'Close my account in 14 days');later.type='submit';later.value='period_end';
        var now=element('button','vfs-button vfs-danger','Close now');now.type='submit';now.value='now';
        form.append(emailLabel,emailInput,codeLabel,codeInput,later,now);box.insertBefore(form,cancel);emailInput.focus();
        form.addEventListener('submit',async function(event){event.preventDefault();if(!form.reportValidity())return;var choice=event.submitter&&event.submitter.value==='now'?'now':'period_end';
          if(choice==='now'&&!confirm('Close your account now? This can’t be undone.'))return;
          later.disabled=now.disabled=true;note.textContent='';
          try{var result=await call('account/close',{email:emailInput.value,challengeId:challenge.challengeId,code:codeInput.value,when:choice},state.csrf);
            if(result.closed){closeBody.textContent='';closeBody.append(element('p','','Your account is closed. Thank you for working with us.'));setTimeout(function(){location.href='index.html';},2500);}
            else location.reload();}
          catch(error){note.textContent=error.message;later.disabled=now.disabled=false;}});
      });
    });
    var tfaBox=document.getElementById('vf-2fa');
    function codeInput(id,text){var label=element('label','',text),input=element('input');input.id=id;label.htmlFor=id;input.required=true;input.autocomplete='one-time-code';input.maxLength=9;return [label,input];}
    function showRecoveryCodes(body,codes,intro){
      body.textContent='';body.append(element('p','',intro),element('p','vfs-small','Each code works once if you lose your phone. Keep them somewhere safe, like a password manager. We can’t show them again.'));
      var list=element('ul','vfs-codes');codes.forEach(function(c){list.append(element('li','',c));});body.append(list);
      var row=element('div','vfs-actions'),save=element('button','vfs-button vfs-secondary','Download codes'),copy=element('button','vfs-button vfs-secondary','Copy'),done=element('button','vfs-button','I’ve saved them');[save,copy,done].forEach(function(b){b.type='button';});
      var text='VFTech recovery codes for '+(state.customer&&state.customer.email||'your account')+'\nEach code works once.\n\n'+codes.join('\n')+'\n';
      save.addEventListener('click',function(){var a=element('a');a.href=URL.createObjectURL(new Blob([text],{type:'text/plain'}));a.download='vftech-recovery-codes.txt';document.body.append(a);a.click();a.remove();});
      copy.addEventListener('click',async function(){try{await navigator.clipboard.writeText(text);copy.textContent='Copied';}catch{copy.textContent='Copy failed';}});
      done.addEventListener('click',renderTwoFactor);row.append(save,copy,done);body.append(row);
    }
    async function startTwoFactorSetup(body){
      body.textContent='Preparing…';
      try{var made=await call('account/2fa/setup',{},state.csrf);body.textContent='';
        var qr=element('img','vfs-2fa-qr');qr.alt='QR code for your authenticator app';qr.width=180;qr.height=180;qr.src='data:image/svg+xml;base64,'+btoa(made.qrSvg);
        var open=element('a','vfs-small','On this phone? Open it in your authenticator app');open.href=made.uri;
        var key=element('p','vfs-small');key.append(document.createTextNode('Can’t scan? Enter this key: '),element('code','vfs-2fa-key',made.key));
        var form=element('form','vfs-form'),parts=codeInput('vf-2fa-enable','Then enter the 6-digit code it shows'),go=element('button','vfs-button','Turn on'),back=element('button','vfs-button vfs-secondary','Cancel');go.type='submit';back.type='button';parts[1].inputMode='numeric';parts[1].maxLength=6;parts[1].pattern='[0-9]{6}';
        back.addEventListener('click',renderTwoFactor);form.append(parts[0],parts[1],go,back);
        form.addEventListener('submit',async function(event){event.preventDefault();if(!form.reportValidity())return;go.disabled=true;
          try{var on=await call('account/2fa/enable',{code:parts[1].value},state.csrf);accountStatus.textContent='Two-factor sign-in is on.';showRecoveryCodes(body,on.recoveryCodes,'Two-factor sign-in is on. Here are your ten recovery codes.');}
          catch(error){accountStatus.textContent=error.message;go.disabled=false;parts[1].select();}});
        body.append(element('p','','Scan this with an authenticator app such as Google Authenticator, Microsoft Authenticator or 1Password.'),qr,open,key,form);parts[1].focus();
      }catch(error){body.textContent=error.message;}
    }
    async function renderTwoFactor(){
      var body=document.getElementById('vf-2fa-body');if(!body)return;body.textContent='Loading…';
      try{var st=await call('account/2fa');body.textContent='';
        if(!st.available){body.append(element('p','vfs-small','Two-factor sign-in is coming soon.'));return;}
        if(!st.enabled){body.append(element('p','vfs-small','Optional. After you sign in, we also ask for a code from an authenticator app on your phone, so a stolen email or password isn’t enough to get in.'));var on=element('button','vfs-button','Turn on two-factor');on.type='button';on.addEventListener('click',function(){startTwoFactorSetup(body);});body.append(on);return;}
        body.append(element('p','vfs-small','On since '+shortDate(st.enabledAt)+'. '+st.recoveryCodesLeft+' of 10 recovery codes left.'));
        var form=element('form','vfs-form'),parts=codeInput('vf-2fa-confirm','To make changes, enter a code from your app or a recovery code'),fresh=element('button','vfs-button vfs-secondary','Make new recovery codes'),off=element('button','vfs-button vfs-secondary','Turn off two-factor');fresh.type='submit';off.type='submit';
        form.append(parts[0],parts[1],fresh,off);
        var which=null;fresh.addEventListener('click',function(){which='regenerate';});off.addEventListener('click',function(){which='disable';});
        form.addEventListener('submit',async function(event){event.preventDefault();if(!form.reportValidity())return;var value=parts[1].value.trim(),payload=/^\d{6}$/.test(value)?{code:value}:{recoveryCode:value};fresh.disabled=off.disabled=true;
          try{if(which==='disable'){await call('account/2fa/disable',payload,state.csrf);accountStatus.textContent='Two-factor sign-in is off.';renderTwoFactor();}
            else{var made=await call('account/2fa/recovery-codes',payload,state.csrf);accountStatus.textContent='New recovery codes made. The old ones no longer work.';showRecoveryCodes(body,made.recoveryCodes,'Here are your new recovery codes. The old ones no longer work.');}}
          catch(error){accountStatus.textContent=error.message;fresh.disabled=off.disabled=false;parts[1].select();}});
        body.append(form);
      }catch(error){body.textContent=error.message;}
    }
    if(tfaBox)tfaBox.addEventListener('toggle',function(){if(tfaBox.open)renderTwoFactor();});
    var historyBox=document.getElementById('vf-history');
    if(historyBox)historyBox.addEventListener('toggle',async function(){
      if(!historyBox.open)return;var body=document.getElementById('vf-history-body');body.textContent='Loading…';
      try{var events=(await call('account/history')).events||[];body.textContent='';
        if(!events.length){body.append(element('p','vfs-small','No plan changes yet.'));return;}
        var list=element('ul','vfs-history');
        events.forEach(function(e){var a=e.fromName,b=e.toName;var text={subscribed:'Started '+b,upgraded:'Upgraded from '+a+' to '+b,downgrade_scheduled:'Scheduled a switch from '+a+' to '+b,switch_scheduled:'Scheduled a switch from '+a+' to '+b,switched_annual:'Switched '+a+' to annual billing',net30_requested:'Asked to pay by invoice (net 30)',suspended_by_staff:'Account put on hold',reactivated_by_staff:'Account hold lifted',change_undone:'Kept '+a+' (scheduled switch cancelled)',cancel_scheduled:'Cancelled '+a+(e.reason?' ('+e.reason+')':''),resumed:'Kept '+a+' (cancellation undone)',closed_unpaid:a+' closed after 90 days unpaid',account_close_scheduled:'Asked to close the account',account_close_cancelled:'Kept the account'}[e.type]||e.type;
          var li=element('li');li.append(element('span','vfs-small',shortDate(e.at)),document.createTextNode(' '+text));list.append(li);});
        body.append(list);}
      catch(error){body.textContent=error.message;}
    });
    // Hours meter (Accounts spec, phase 4): this month's plan hours, logged by our team, with a warning at 80%.
    async function loadHours(body){
      try{var h=await call('account/hours');if(!h.included)return;
        var box=element('div','vfs-hours'+(h.over?' vfs-hours-over':h.warn?' vfs-hours-warn':''));box.id='vf-hours';
        var pct=Math.min(100,Math.round(h.used/h.included*100)),bar=element('div','vfs-hours-bar'),fill=element('span');fill.style.width=pct+'%';bar.append(fill);
        bar.setAttribute('role','meter');bar.setAttribute('aria-valuemin','0');bar.setAttribute('aria-valuemax',String(h.included));bar.setAttribute('aria-valuenow',String(Math.min(h.used,h.included)));bar.setAttribute('aria-label','Plan hours used this month');
        var resets=shortDate(h.periodEnd);
        box.append(element('strong','',h.used+' of '+h.included+' hour'+(h.included===1?'':'s')+' used this month'),bar,element('span','vfs-small','Resets '+resets+'.'));
        if(h.over)box.append(element('p','vfs-small','You’ve used this month’s plan hours. Extra work is $'+h.extraRate+' an hour, and we quote it before we start.'));
        else if(h.warn)box.append(element('p','vfs-small','You’ve used 80% of this month’s hours. Extra work beyond your plan is $'+h.extraRate+' an hour, quoted first.'));
        if(h.entries.length){var more=element('details'),sum=element('summary','vfs-small','What we worked on');more.append(sum);var ul=element('ul','vfs-history');h.entries.forEach(function(e){var li=element('li');li.append(element('span','vfs-small',e.date),document.createTextNode(' '+e.hours+' h'+(e.note?' · '+e.note:'')));ul.append(li);});more.append(ul);box.append(more);}
        var old=document.getElementById('vf-hours');if(old)old.remove();body.prepend(box);
      }catch{}
    }
    async function loadFeatures(){
      var body=document.getElementById('vf-features-body');if(!body)return;body.textContent='Loading…';
      try{
        var d=await call('account/features');body.textContent='';if(d.paused){body.append(element('p','vfs-small',state.plan&&state.plan.reason==='staff'?'Paused while your account is on hold.':'Paused until your payment is settled.'));return;}
        if(d.tier&&d.tier!=='free')loadHours(body);
        var list=element('ul','vfs-feature-list');
        d.included.forEach(function(f){var li=element('li','vfs-feature'),text=element('div');text.append(element('strong','',f.label));if(f.detail)text.append(element('span','vfs-small',f.detail));li.append(text);
          if(f.href){var a=element('a','vfs-button vfs-secondary',f.id==='phone'?'Call':f.id==='email'?'Email':'Open');a.href=f.href;if(f.type==='portal'){a.target='_blank';a.rel='noopener';}li.append(a);}list.append(li);});
        body.append(list);
        if(d.locked.length){body.append(element('h4','','Available on higher plans'));var locked=element('ul','vfs-feature-list vfs-locked');
          d.locked.forEach(function(f){var li=element('li','vfs-feature'),text=element('div');text.append(element('strong','',f.label),element('span','vfs-small','Included in '+f.unlockPlanName));li.append(text);locked.append(li);});
          body.append(locked);var compare=element('button','vfs-button vfs-secondary','Compare plans');compare.type='button';compare.addEventListener('click',function(){if(billingBox&&!billingBox.hidden)billingBox.scrollIntoView({behavior:'smooth',block:'start'});else location.href='features.html';});body.append(compare);}
      }catch(error){body.textContent=error.message;}
    }
    async function refreshAccount(){billingResult=null;try{var s=await call('session');if(s.authenticated){state.plan=s.plan;renderTier();}}catch{}loadFeatures();loadBilling();}
    function planPicker(sub,interval){
      var box=element('div'),grid=element('div','vfs-plan-grid'),rank=function(id){return TIERS.indexOf(id);},until=sub.currentPeriodEnd?day(sub.currentPeriodEnd):'',current=sub.interval==='year'?'year':'month';
      interval=interval||current;
      var toggle=element('div','vfs-range vfs-interval');toggle.setAttribute('role','group');toggle.setAttribute('aria-label','Billing period');
      [['month','Monthly'],['year','Annual · 2 months free']].forEach(function(o){var b=element('button','',o[1]);b.type='button';b.setAttribute('data-vf-choose-interval',o[0]);b.setAttribute('aria-pressed',String(o[0]===interval));b.addEventListener('click',function(){var previous=document.getElementById('vf-change-form');if(previous)previous.remove();box.replaceWith(planPicker(sub,o[0]));});toggle.append(b);});
      box.append(toggle,grid);
      TIERS.forEach(function(id){
        var card=element('div','vfs-plan-card vfs-tier-'+id),p=plan(id),label,kind=null,same=interval===current,pending=id===sub.pendingPlanId&&(sub.pendingInterval||current)===interval;
        card.append(element('strong','',id==='priority'?'★ Priority':tierName(id)),element('span','vfs-small',id==='free'?'$0 · no service plan':priceText(p,interval)));
        if(id!=='free'&&interval==='year')card.append(element('span','vfs-small','Save '+savingText(p)+' a year'));
        if(id===sub.planId&&same){if(sub.cancelAtPeriodEnd){label='Keep '+tierName(id);kind='resume';}else if(sub.pendingPlanId){label='Keep '+tierName(id);kind='undo';}else label='Your plan';}
        else if(id==='free'){if(sub.cancelAtPeriodEnd)label='From '+until;else{label='Cancel plan';kind='free';}}
        else if(pending)label='Starts '+until;
        else if(id===sub.planId){if(interval==='year'){label='Switch to annual now';kind='up';}else{label='Switch to monthly at renewal';kind='down';}}
        else if(rank(id)>rank(sub.planId)&&!(current==='year'&&interval==='month')){label='Upgrade now';kind='up';}
        else{label='Switch at renewal';kind='down';}
        var button=element('button','vfs-button'+(kind==='up'?'':' vfs-secondary'),label);button.type='button';
        if(kind)button.addEventListener('click',function(){confirmChange(id,kind,sub,box,interval);});else button.disabled=true;
        card.append(button);grid.append(card);
      });
      return box;
    }
    function confirmChange(id,kind,sub,anchor,interval){
      interval=interval||sub.interval||'month';var annualSwitch=id===sub.planId&&interval!==(sub.interval||'month');
      var previous=document.getElementById('vf-change-form');if(previous)previous.remove();
      var form=element('form','vfs-form vfs-subscribe'),name=tierName(id),until=sub.currentPeriodEnd?day(sub.currentPeriodEnd):'the end of your billing period',needTerms=kind==='up'||kind==='down';form.id='vf-change-form';
      form.append(element('p','',{up:annualSwitch?'Switch '+name+' to annual billing now: '+priceText(plan(id),'year')+', two months free. The unused part of this month is credited against the first year, and the year is charged today. We remind you 30 days before it renews.':'Upgrade to '+name+(interval==='year'?' annual':'')+' now. Today you pay the prorated difference for the rest of this billing period; after that, '+priceText(plan(id),interval)+' plus tax where it applies.',down:annualSwitch?'Switch '+name+' to monthly billing on '+until+', when your annual term ends: '+priceText(plan(id),'month')+'. Nothing changes or is charged today.':'Switch to '+name+(interval!==(sub.interval||'month')?(interval==='year'?' annual':' monthly'):'')+' on '+until+', at '+priceText(plan(id),interval)+'. You keep '+tierName(sub.planId)+' until then, and nothing is charged today.',free:'Cancel your plan. It stays active until '+until+', then your account continues as Free, with no service plan. No refund for the current period.',resume:'Keep '+name+'. It will renew as usual on '+until+'.',undo:'Keep '+name+' and cancel the scheduled change.'}[kind]));
      if(needTerms){var label=element('label','vfs-check'),box=element('input');box.type='checkbox';box.required=true;label.append(box,document.createTextNode(' I have read and agree to the '));var link=element('a','','Terms of Service');link.href='terms.html';link.target='_blank';label.append(link,document.createTextNode(' (version '+(catalog.termsVersion||'1.0')+'), including section 5 for '+name+'.'));form.append(label);}
      var why=null;
      if(kind==='free'){
        var cheapest=catalog.plans[0];
        if(cheapest&&cheapest.id!==sub.planId){var offer=element('p','vfs-small'),swap=element('button','vfs-link','Switch to '+cheapest.name+' at renewal instead ('+priceText(cheapest,sub.interval)+')');swap.type='button';swap.addEventListener('click',function(){confirmChange(cheapest.id,'down',sub,anchor,sub.interval);});offer.append(document.createTextNode('Prefer to keep going for less? '),swap);form.append(offer);}
        var whyLabel=element('label','','Why are you cancelling? (optional)');why=element('select');why.id='vf-cancel-why';whyLabel.htmlFor='vf-cancel-why';
        ['','Too expensive','Not using it enough','The work is finished','Moving to another provider','Something else'].forEach(function(text){var option=element('option','',text||'Choose a reason');option.value=text;why.append(option);});
        form.append(whyLabel,why);
      }
      var go=element('button','vfs-button',{up:annualSwitch?'Switch to annual and pay for the year':'Upgrade and pay the difference',down:'Schedule the switch',free:'Cancel plan',resume:'Keep my plan',undo:'Keep my plan'}[kind]);go.type='submit';
      var back=element('button','vfs-button vfs-secondary','Never mind');back.type='button';back.addEventListener('click',function(){form.remove();});
      var note=element('p','vfs-small vfs-form-note');note.setAttribute('role','alert');
      form.append(note,go,back);
      form.addEventListener('submit',async function(event){event.preventDefault();if(!form.reportValidity())return;go.disabled=true;note.textContent='';accountStatus.textContent='Updating your plan…';
        try{await call('billing/change-plan',{planId:kind==='resume'||kind==='undo'?sub.planId:id,interval:kind==='free'?undefined:kind==='resume'||kind==='undo'?(sub.interval||'month'):interval,acceptTerms:needTerms,reason:why?why.value:undefined},state.csrf);
          accountStatus.textContent={up:annualSwitch?'You’re on '+name+' annual now.':'You’re on '+name+' now.',down:'Switch to '+name+' scheduled for '+until+'.',free:'Plan cancelled. It stays active until '+until+'.',resume:'Your plan will renew as usual.',undo:'Scheduled change cancelled.'}[kind];await refreshAccount();}
        catch(error){accountStatus.textContent=error.message;note.textContent=error.message;go.disabled=false;}});
      anchor.after(form);box?box.focus():go.focus();
    }
    // Net-30 invoices (Accounts spec, phase 4): Priority and annual customers can ask to pay each invoice within 30 days.
    function net30Box(n){
      var box=element('div','vfs-net30');box.id='vf-net30';
      if(n.active){box.append(element('p','vfs-small','Billed by invoice: each invoice is emailed to you and is due 30 days after it’s sent.'));return box;}
      if(n.requestedAt){box.append(element('p','vfs-small','You asked to pay by invoice on '+day(n.requestedAt)+'. We’ll confirm by email.'));return box;}
      var text=element('p','vfs-small','Prefer to pay by invoice? Priority and annual plans can pay each invoice within 30 days instead of an automatic charge.'),ask=element('button','vfs-button vfs-secondary','Ask for invoice billing');ask.type='button';
      ask.addEventListener('click',async function(){ask.disabled=true;try{var r=await call('billing/net30',{},state.csrf);box.replaceWith(net30Box({requestedAt:r.requestedAt}));accountStatus.textContent='Request sent. We’ll confirm invoice billing by email.';}catch(error){accountStatus.textContent=error.message;ask.disabled=false;}});
      box.append(text,ask);return box;
    }
    function renderBilling(data){
      billingBody.textContent='';
      var sub=data.subscription;
      if(sub){
        var states={active:'Active',trialing:'Active',past_due:'Payment failed',unpaid:'Payment failed',incomplete:'Waiting for payment'};
        var line=element('p','vfs-plan-line');line.append(element('strong','',sub.planName+' plan'),document.createTextNode(' · '+(states[sub.status]||sub.status)));billingBody.append(line);
        if(sub.currentPeriodEnd)billingBody.append(element('p','vfs-small',sub.cancelAtPeriodEnd?'Cancelled: active until '+day(sub.currentPeriodEnd)+', then it stops. No further charges.':'Renews on '+day(sub.currentPeriodEnd)+(sub.interval==='year'?' · billed yearly, '+priceText(plan(sub.planId),'year'):' · billed monthly')+'.'));
        if(sub.status==='past_due'||sub.status==='unpaid')billingBody.append(element('p','vfs-status','Your last payment didn’t go through. Update your payment method below to keep the plan.'));
        if(sub.pendingPlanName&&sub.currentPeriodEnd)billingBody.append(element('p','vfs-small','Switching to '+sub.pendingPlanName+(sub.pendingInterval&&sub.pendingInterval!==sub.interval?(sub.pendingInterval==='year'?' annual':' monthly'):'')+' on '+day(sub.currentPeriodEnd)+'.'));
        if(sub.status==='active'||sub.status==='trialing')billingBody.append(planPicker(sub));
        if(data.net30&&data.net30.eligible)billingBody.append(net30Box(data.net30));
      }
      if(wantedPlan&&!(sub&&monthly(wantedPlan))){billingBody.append(subscribeForm(wantedPlan));}
      else if(sub){if(wantedPlan)accountStatus.textContent='You already have a plan. Use Manage billing to change or cancel it.';}
      else{
        billingBody.append(element('p','vfs-small','You don’t have a monthly plan yet.'));
        var choices=element('div','vfs-plan-choices');catalog.plans.forEach(function(p){var b=element('button','vfs-button vfs-secondary','Choose '+p.name+' · '+p.price);b.type='button';b.addEventListener('click',function(){wantedPlan=p.id;renderBilling(data);});choices.append(b);});billingBody.append(choices);
      }
      if(sub||data.invoices.length){var manage=element('button','vfs-button vfs-secondary','Payment methods and invoices');manage.type='button';manage.addEventListener('click',function(){accountStatus.textContent='Opening billing…';goTo('billing/portal',{},manage);});billingBody.append(manage);}
      if(data.invoices.length){
        billingBody.append(element('h4','','Billing history'));
        var table=element('table','vfs-invoices'),head=element('tr');['Date','Invoice','Amount','Tax','Status',''].forEach(function(h){head.append(element('th','',h));});var thead=element('thead');thead.append(head);table.append(thead);var tbody=element('tbody');
        data.invoices.forEach(function(inv){var row=element('tr');[day(inv.date),inv.number||'—',money(inv.total,inv.currency),money(inv.tax||0,inv.currency),inv.status==='paid'?'Paid':inv.status==='open'?'Due':inv.status].forEach(function(v){row.append(element('td','',v));});var cell=element('td');if(inv.url){var a=element('a','','View');a.href=inv.url;a.target='_blank';a.rel='noopener';cell.append(a);}if(inv.pdf){var p=element('a','',' PDF');p.href=inv.pdf;p.target='_blank';p.rel='noopener';cell.append(p);}row.append(cell);tbody.append(row);});
        table.append(tbody);billingBody.append(table);
      }
    }
    async function loadBilling(){
      if(!(settings.billingEnabled||settings.billingTest)||!billingBox)return;
      billingBox.hidden=false;billingBody.textContent='Loading your plan…';
      if(billingResult==='success')accountStatus.textContent='Thank you. Your plan is set up; it may take a moment to show here.';
      if(billingResult==='paid')accountStatus.textContent='Thank you, your payment went through. The receipt is in your billing history.';
      if(billingResult==='cancelled')accountStatus.textContent='Payment cancelled. Nothing was charged.';
      try{var data=await call('billing');if(!data.enabled){billingBox.hidden=true;return;}if(!settings.billingEnabled)showSubscribe();renderBilling(data);}catch(error){billingBody.textContent=error.message;}
    }
    var baseShowAccount=showAccount;showAccount=async function(result){await baseShowAccount(result);loadBilling();};
    call('session').then(function(result){if(result.authenticated)showAccount(result);else if(result.twoFactor)twoFactorStep();}).catch(function(){accountStatus.textContent='The account service could not be reached. Please try again later.';signSubmit.disabled=true;});
  }
  // "Can't sign in?" page (Accounts spec, phase 2): a code only for existing accounts (same answer either way), and a
  // recovery request for customers who lost access to their email.
  var helpForm=document.getElementById('vf-help-form');
  if(helpForm){
    var helpStatus=document.getElementById('vf-help-status'),helpCode=document.getElementById('vf-help-code'),recoverForm=document.getElementById('vf-recover-form'),recoverStatus=document.getElementById('vf-recover-status');
    if(api&&settings.accountsEnabled&&settings.turnstileSiteKey){
      helpStatus.textContent='';helpStatus.hidden=true;
      var helpSubmit=helpForm.querySelector('button[type=submit]'),helpCaptcha=verification(document.getElementById('vf-help-captcha'),'account',helpSubmit,helpStatus),helpHoney=trap(helpForm),help={};
      helpForm.addEventListener('submit',async function(event){event.preventDefault();if(!helpForm.reportValidity())return;helpSubmit.disabled=true;help.email=String(new FormData(helpForm).get('email')).trim().toLowerCase();helpStatus.hidden=false;helpStatus.textContent='Sending…';
        try{var result=await call('auth/request-code',{email:help.email,existingOnly:true,website:helpHoney.value,turnstileToken:helpCaptcha.get()});help.challengeId=result.challengeId;helpForm.hidden=true;helpCode.hidden=false;helpStatus.textContent='If there’s an account for '+help.email+', a code is on its way. Check your email.';document.getElementById('vf-help-code-input').focus();}
        catch(error){helpStatus.textContent=error.message;}finally{helpCaptcha.reset();}});
      helpCode.addEventListener('submit',async function(event){event.preventDefault();if(!helpCode.reportValidity())return;var button=helpCode.querySelector('button[type=submit]');button.disabled=true;helpStatus.textContent='Checking the code…';
        try{await call('auth/verify-code',{email:help.email,challengeId:help.challengeId,code:document.getElementById('vf-help-code-input').value});helpStatus.textContent='Code accepted. Opening your account…';location.href='account.html';}
        catch(error){helpStatus.textContent=error.message;button.disabled=false;}});
      var recoverSubmit=recoverForm.querySelector('button[type=submit]'),recoverCaptcha=verification(document.getElementById('vf-recover-captcha'),'account',recoverSubmit,recoverStatus),recoverHoney=trap(recoverForm);
      recoverForm.addEventListener('submit',async function(event){event.preventDefault();if(!recoverForm.reportValidity())return;var fd=new FormData(recoverForm);recoverSubmit.disabled=true;recoverStatus.hidden=false;recoverStatus.textContent='Sending your request…';
        try{await call('auth/recovery',{name:fd.get('name'),oldEmail:fd.get('oldEmail'),newEmail:fd.get('newEmail'),invoice:fd.get('invoice'),cardLast4:fd.get('cardLast4'),phone:fd.get('phone'),message:fd.get('message'),website:recoverHoney.value,turnstileToken:recoverCaptcha.get()});recoverForm.hidden=true;recoverStatus.textContent='Thanks. We’ll check the details against our records and reply to your new email address.';}
        catch(error){recoverStatus.textContent=error.message;}finally{recoverCaptcha.reset();}});
    }
  }
})();
