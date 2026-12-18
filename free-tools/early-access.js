import {inbox, plans, registration} from './plans.js';

function mount(root) {
  const slug = root.dataset.plan;
  const plan = plans[slug];
  if (!plan) return;

  // The sample panel is separate from each tool's form, reports and downloads.
  const view = document.createElement('div');
  view.innerHTML = `
    <div class="ea-free">
      <strong>Free plan · £0</strong>
      <span></span>
    </div>
    <div class="ea-offer">
      <div class="ea-info">
        <span class="ea-kicker">Planned upgrade</span>
        <h2 id="ea-title"></h2>
        <p class="ea-price"><strong></strong> <span></span></p>
        <p class="ea-benefit"></p>
        <button type="button" class="ea-button" aria-expanded="false" aria-controls="ea-request">Join early access ↓</button>
        <p class="ea-note">Free to join. Pricing is proposed and may change. No payment or commitment.</p>
      </div>
      <div class="ea-preview">
        <h3>Feature preview</h3>
        <div class="ea-choices" role="group" aria-label="Preview a planned feature"></div>
        <div aria-live="polite" aria-atomic="true">
          <p class="ea-caption"></p>
          <div class="ea-card">
            <div><strong></strong><span>Example</span></div>
            <p></p><p></p><b></b>
          </div>
        </div>
      </div>
    </div>
    <div id="ea-request" hidden>
      <div>
        <h3 tabindex="-1"></h3>
        <p>Send the prepared email from the address you want to register. We’ll contact you when this upgrade is ready to try.</p>
        <p class="ea-note">The draft includes only the product and your optional feature choice. Reply to opt out at any time. <a href="../../legal/site-privacy.html#early-access">Email privacy</a></p>
      </div>
      <div>
        <label for="ea-interest">Most useful feature <span>(optional)</span></label>
        <select id="ea-interest"><option value="">No preference</option></select>
        <a class="ea-button" id="ea-compose">Open email draft ↗</a>
        <p class="ea-note">Press Send in your email app to finish registering.</p>
        <button type="button" class="ea-link" aria-expanded="false" aria-controls="ea-manual">Use webmail or copy the request</button>
      </div>
      <div id="ea-manual" hidden>
        <p>Compose a new email in your preferred service and send it to <strong></strong>.</p>
        <div class="ea-field">
          <label for="ea-subject">Subject</label>
          <button class="ea-link" type="button" id="ea-copy-subject">Copy subject</button>
        </div>
        <textarea readonly id="ea-subject" rows="2"></textarea>
        <div class="ea-field">
          <label for="ea-body">Message</label>
          <button class="ea-link" type="button" id="ea-copy">Copy message</button>
        </div>
        <textarea readonly id="ea-body" rows="7"></textarea>
        <span class="ea-note" role="status"></span>
      </div>
    </div>`;

  const find = selector => view.querySelector(selector);
  const write = (selector,text) => { find(selector).textContent = text; };
  write('.ea-free span',plan.free);
  write('#ea-title',plan.name);
  write('.ea-price strong',plan.price);
  write('.ea-price span',plan.period);
  write('.ea-benefit',plan.benefit);
  write('#ea-request h3','Early access to ' + plan.name);
  write('#ea-manual strong',inbox);

  const choices = find('.ea-choices');
  const interest = find('#ea-interest');
  function preview(index) {
    const [,caption,title,first,second,result] = plan.previews[index];
    [...choices.children].forEach((button,i)=>button.setAttribute('aria-pressed',String(i===index)));
    write('.ea-caption',caption);
    write('.ea-card strong',title);
    write('.ea-card p',first);
    write('.ea-card p + p',second);
    write('.ea-card b',result);
  }
  plan.previews.forEach(([name],index)=>{
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = name;
    button.onclick = ()=>preview(index);
    choices.append(button);
    interest.add(new Option(name,name));
  });
  preview(0);

  function updateDraft() {
    const message = registration(slug,interest.value);
    find('#ea-compose').href = message.href;
    find('#ea-subject').value = message.subject;
    find('#ea-body').value = message.body;
    write('[role="status"]','');
  }
  interest.onchange = updateDraft;
  updateDraft();
  async function copy(field,label) {
    try {
      await navigator.clipboard.writeText(field.value);
      write('[role="status"]',label+' copied. Paste it into your email.');
    } catch {
      field.select();
      write('[role="status"]','Copy the selected text and paste it into your email.');
    }
  }
  find('#ea-copy-subject').onclick = ()=>copy(find('#ea-subject'),'Subject');
  find('#ea-copy').onclick = ()=>copy(find('#ea-body'),'Message');
  function disclosure(id,focus) {
    const control = find('[aria-controls="'+id+'"]');
    const panel = find('#'+id);
    control.onclick = ()=>{
      panel.hidden = !panel.hidden;
      control.setAttribute('aria-expanded',String(!panel.hidden));
      if (!panel.hidden) {
        find(focus).focus({preventScroll:true});
        panel.scrollIntoView({block:'nearest'});
      }
    };
  }
  disclosure('ea-request','#ea-request h3');
  disclosure('ea-manual','#ea-subject');
  root.replaceChildren(view);
  root.setAttribute('aria-labelledby','ea-title');
}

const root = document.getElementById('early-access');
if (root) mount(root);
