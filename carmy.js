(() => {
  'use strict';

  const widget = document.createElement('aside');
  widget.className = 'carmy-widget';
  widget.setAttribute('aria-label', 'Carmy, the ARMS guide');
  widget.innerHTML = `
    <div class="carmy-greeting" aria-hidden="true">
      <strong>Hi! I’m Carmy</strong>
      <span>How can I help?</span>
    </div>
    <section class="carmy-panel" id="carmy-panel" role="dialog" aria-modal="false" aria-labelledby="carmy-title" hidden>
      <header class="carmy-panel-header">
        <span class="carmy-mini-avatar" aria-hidden="true"><img src="assets/carmy-transparent.png" alt=""></span>
        <span class="carmy-identity">
          <strong id="carmy-title">Carmy</strong>
          <small><i aria-hidden="true"></i> ARMS guide</small>
        </span>
        <button class="carmy-close" type="button" aria-label="Close Carmy chat">
          <svg class="icon" aria-hidden="true"><use href="#icon-close"></use></svg>
        </button>
      </header>
      <div class="carmy-messages" id="carmy-messages" role="log" aria-live="polite" aria-relevant="additions">
        <div class="carmy-message carmy-message-bot">
          <span class="carmy-message-avatar carmy-message-avatar-bot" aria-hidden="true"><img src="assets/carmy-transparent.png" alt=""></span>
          <span class="carmy-message-content">
            <span class="carmy-message-name">Carmy</span>
            <p>Hello! I’m Carmy, your friendly ARMS guide. Ask me about the organization, activities, membership, archives, or contact details.</p>
          </span>
        </div>
      </div>
      <div class="carmy-quick-prompts" aria-label="Suggested questions">
        <button type="button" data-carmy-prompt="What is ARMS?">About ARMS</button>
        <button type="button" data-carmy-prompt="How can I join ARMS?">How to join</button>
        <button type="button" data-carmy-prompt="What events are planned?">Upcoming events</button>
        <button type="button" data-carmy-prompt="How do I request marshals?">Request marshals</button>
        <button type="button" data-carmy-prompt="Show me the archives.">Browse archives</button>
        <button type="button" data-carmy-prompt="How can I contact ARMS?">Contact ARMS</button>
      </div>
      <form class="carmy-form">
        <input id="carmy-input" name="message" type="text" maxlength="240" autocomplete="off" aria-label="Message Carmy" placeholder="Ask Carmy anything…">
        <button type="submit" aria-label="Send message">
          <svg class="icon" aria-hidden="true"><use href="#icon-arrow"></use></svg>
        </button>
      </form>
      <p class="carmy-note">Carmy answers from information published on this website.</p>
    </section>
    <button class="carmy-launcher" type="button" aria-label="Chat with Carmy" aria-controls="carmy-panel" aria-expanded="false">
      <span class="carmy-avatar-shell" aria-hidden="true"><img class="carmy-mascot" src="assets/carmy-transparent.png" alt=""></span>
      <span class="carmy-online-dot" aria-hidden="true"></span>
    </button>`;
  document.body.append(widget);

  const panel = widget.querySelector('#carmy-panel');
  const launcher = widget.querySelector('.carmy-launcher');
  const closeButton = widget.querySelector('.carmy-close');
  const form = widget.querySelector('.carmy-form');
  const input = widget.querySelector('#carmy-input');
  const messages = widget.querySelector('#carmy-messages');
  const quickPrompts = widget.querySelector('.carmy-quick-prompts');
  let isOpen = false;

  const replies = [
    {
      match: /\b(hello|hi|hey|kumusta|good morning|good afternoon|good evening)\b/,
      html: 'Hello! It’s nice to meet you. I can help you learn about ARMS, find activities and photos, or reach the organization.'
    },
    {
      match: /\b(request|need|book|invite)\b.*\b(marshal|marshals|assistance|help|event)\b|\bmarshal request\b/,
      html: 'To request marshals for an activity, prepare a letter addressed to ARMS with the event details. Sending it 2–3 days ahead gives the team time to coordinate. See the <a href="faq.html">request guide</a> or email <a href="mailto:pupspc.arms@gmail.com">pupspc.arms@gmail.com</a>.'
    },
    {
      match: /\b(join|apply|member|membership|recruit|recruitment|volunteer)\b/,
      html: 'Membership and recruitment details are announced by ARMS. Start with the <a href="faq.html">FAQ</a>, then contact the organization through <a href="mailto:pupspc.arms@gmail.com">email</a> for the current process.'
    },
    {
      match: /\b(event|events|activity|activities|schedule|upcoming|training|first aid|gift giving|fire|eco)\b/,
      html: 'ARMS lists first-aid training, gift-giving, fire-safety, and environmental activities in its plan. The source gives planned months without confirmed dates, so please check the <a href="events.html">Events page</a> and contact ARMS before attending.'
    },
    {
      match: /\b(archive|archives|photo|photos|picture|pictures|gallery|memory|memories)\b/,
      html: 'You can explore ARMS memories by year in the <a href="archives.html">Archives</a>. Open a year folder to view the Pinterest-style gallery, heart favorites, and enlarge each photo.'
    },
    {
      match: /\b(contact|email|phone|telephone|number|facebook|reach|message)\b/,
      html: 'You can email <a href="mailto:pupspc.arms@gmail.com">pupspc.arms@gmail.com</a>, call <a href="tel:+639667942820">0966 794 2820</a>, or visit the <a href="https://www.facebook.com/PUPSPCARMS/" target="_blank" rel="noopener noreferrer">official Facebook page</a>.'
    },
    {
      match: /\b(what is arms|who are you|who is arms|about arms|organization|mission|purpose)\b/,
      html: 'ARMS means Authorized Regiments of Marshals at Service. It is a student service organization shaped by preparedness, discipline, unity, and care for the campus community. Read more on the <a href="about.html">About page</a>.'
    },
    {
      match: /\b(faq|question|questions|answer|answers)\b/,
      html: 'The <a href="faq.html">FAQ page</a> covers joining, marshal requests, training, schedules, and official contact details.'
    },
    {
      match: /\b(thank|thanks|salamat)\b/,
      html: 'You’re welcome! I’m here whenever you need help finding something on the ARMS website.'
    }
  ];

  function replyFor(message) {
    const normalized = message.toLocaleLowerCase().replace(/[^a-z0-9\s-]/g, ' ').replace(/\s+/g, ' ').trim();
    const response = replies.find((item) => item.match.test(normalized));
    return response?.html || 'I can help with ARMS information, joining, activities, archives, marshal requests, and contact details. Try one of the suggestions above or visit the <a href="faq.html">FAQ page</a>.';
  }

  function addMessage(content, sender) {
    const message = document.createElement('div');
    message.className = `carmy-message carmy-message-${sender}`;
    const avatar = document.createElement('span');
    avatar.className = `carmy-message-avatar carmy-message-avatar-${sender}`;
    avatar.setAttribute('aria-hidden', 'true');
    if (sender === 'bot') {
      const image = document.createElement('img');
      image.src = 'assets/carmy-transparent.png';
      image.alt = '';
      avatar.append(image);
    } else {
      avatar.innerHTML = '<svg viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="11" r="6"></circle><path d="M5 29c.8-7.2 4.5-10.7 11-10.7S26.2 21.8 27 29"></path></svg>';
    }
    const body = document.createElement('span');
    body.className = 'carmy-message-content';
    const name = document.createElement('span');
    name.className = 'carmy-message-name';
    name.textContent = sender === 'bot' ? 'Carmy' : 'You';
    const text = document.createElement('p');
    if (sender === 'bot') text.innerHTML = content;
    else text.textContent = content;
    body.append(name, text);
    message.append(avatar, body);
    messages.append(message);
    messages.scrollTop = messages.scrollHeight;
  }

  function sendMessage(rawMessage) {
    const message = rawMessage.trim();
    if (!message) return;
    addMessage(message, 'user');
    addMessage(replyFor(message), 'bot');
    input.value = '';
    input.focus();
  }

  function openChat() {
    panel.hidden = false;
    launcher.setAttribute('aria-expanded', 'true');
    widget.classList.add('is-open', 'is-greeting-hidden');
    isOpen = true;
    requestAnimationFrame(() => input.focus());
  }

  function closeChat({ restoreFocus = true } = {}) {
    panel.hidden = true;
    launcher.setAttribute('aria-expanded', 'false');
    widget.classList.remove('is-open');
    isOpen = false;
    if (restoreFocus) launcher.focus();
  }

  launcher.addEventListener('click', () => isOpen ? closeChat() : openChat());
  closeButton.addEventListener('click', () => closeChat());
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    sendMessage(input.value);
  });
  quickPrompts.addEventListener('click', (event) => {
    const button = event.target.closest('[data-carmy-prompt]');
    if (button) sendMessage(button.dataset.carmyPrompt);
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && isOpen) {
      event.preventDefault();
      closeChat();
    }
  });
  document.addEventListener('pointerdown', (event) => {
    if (isOpen && !widget.contains(event.target)) closeChat({ restoreFocus: false });
  });
  window.setTimeout(() => widget.classList.add('is-greeting-hidden'), 8500);
})();
