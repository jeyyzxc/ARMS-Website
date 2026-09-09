(() => {
  'use strict';
  const { events, archiveExtras, archiveCollections, moments, faqs } = window.ARMS_DATA;
  const allEvents = [...events, ...archiveExtras];
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
  const escapeHTML = (value) => String(value).replace(/[&<>"']/g, (character) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character]);
  const icon = (name) => `<svg class="icon" aria-hidden="true"><use href="#icon-${name}"/></svg>`;
  const menu = $('#main-nav');
  const menuToggle = $('.menu-toggle');
  const contentDialog = $('#content-dialog');
  const searchInput = $('#site-search');
  const searchPanel = $('#search-panel');
  const galleryDialog = $('#gallery-dialog');
  let galleryIndex = 0;
  let lastTrigger = null;

  function initializeHeroSlideshow() {
    const slideshow = $('.hero-slideshow');
    if (!slideshow) return;
    const originalOrder = $$('.hero-slide',slideshow);
    const slides = [...originalOrder];
    for (let index = slides.length - 1; index > 0; index -= 1) {
      const randomIndex = Math.floor(Math.random() * (index + 1));
      [slides[index],slides[randomIndex]] = [slides[randomIndex],slides[index]];
    }
    if (slides.every((slide,index) => slide === originalOrder[index])) slides.push(slides.shift());
    slides.forEach((slide) => {
      slide.classList.remove('is-active','is-exiting');
      slideshow.append(slide);
    });
    let currentIndex = 0;
    slides[currentIndex].classList.add('is-active');
    slideshow.dataset.currentSlide = String(currentIndex);
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    window.setInterval(() => {
      if (document.hidden) return;
      const outgoing = slides[currentIndex];
      currentIndex = (currentIndex + 1) % slides.length;
      const incoming = slides[currentIndex];
      incoming.classList.add('is-active');
      outgoing.classList.remove('is-active');
      outgoing.classList.add('is-exiting');
      slideshow.dataset.currentSlide = String(currentIndex);
      window.setTimeout(() => outgoing.classList.remove('is-exiting'),1050);
    },5500);
  }

  function setMenu(open, restoreFocus = false) {
    menu.hidden = !open;
    menuToggle.setAttribute('aria-expanded', String(open));
    menuToggle.setAttribute('aria-label', open ? 'Close navigation menu' : 'Open navigation menu');
    $('.icon use', menuToggle).setAttribute('href', open ? '#icon-close' : '#icon-menu');
    if (restoreFocus) menuToggle.focus();
  }

  function openDialog(dialog, trigger = document.activeElement) {
    const previousTrigger = lastTrigger;
    $$('dialog[open]').forEach((open) => { open.close(); });
    lastTrigger = trigger?.isConnected && !trigger.closest('dialog') ? trigger : previousTrigger;
    setMenu(false);
    // A menu item becomes hidden when the menu closes; restore focus to its toggle.
    if (lastTrigger && menu.contains(lastTrigger)) lastTrigger = menuToggle;
    dialog.showModal();
  }

  function closeDialog(dialog) {
    dialog.close();
  }

  function renderEvents() {
    $('#event-grid').innerHTML = events.map((event) => `
      <button class="event-card" type="button" data-event="${escapeHTML(event.id)}" aria-label="View ${escapeHTML(event.title)} details">
        <div class="event-art"><img src="${escapeHTML(event.image)}" alt="${escapeHTML(event.alt)}" width="640" height="460" loading="lazy"><span class="event-tag">Planned activity</span><span class="event-art-title">${escapeHTML(event.poster[0])}<br><em>${escapeHTML(event.poster[1])}</em></span></div>
        <div class="event-card-meta"><span>${escapeHTML(event.category)}</span><span>${escapeHTML(event.timing.split(' · ')[0])}</span></div>
        <div class="event-card-bottom"><h3>${escapeHTML(event.title)}</h3>${icon('up-right')}</div>
      </button>`).join('');
  }

  function renderMoments() {
    $('#moment-grid').innerHTML = moments.map((moment, index) => `
      <button class="moment-card" type="button" data-photo="${index}" aria-label="Open photo: ${escapeHTML(moment.title)}">
        <img src="${escapeHTML(moment.image)}" alt="${escapeHTML(moment.alt)}" width="640" height="500" loading="lazy"><div class="moment-overlay"><span>${escapeHTML(moment.title)}</span>${icon('expand')}</div>
      </button>`).join('');
  }

  function showEvent(id, trigger) {
    const event = allEvents.find((entry) => entry.id === id);
    if (!event) return;
    $('#dialog-content').innerHTML = `
      <p class="detail-meta">${escapeHTML(event.category)} · ${escapeHTML(event.timing)}</p>
      <h2 class="dialog-title" id="dialog-title">${escapeHTML(event.title)}</h2>
      <figure class="event-detail-figure"><img class="detail-image" src="${escapeHTML(event.image)}" alt="${escapeHTML(event.alt)}" width="1200" height="675"><figcaption>From the ARMS community video. This photo is not specific to the event.</figcaption></figure>
      <div class="detail-body"><p>${escapeHTML(event.description)}</p>${event.note ? `<p>${escapeHTML(event.note)}</p>` : ''}</div>
      ${event.source ? `<a class="text-link detail-source" href="${escapeHTML(event.source)}" target="_blank" rel="noopener noreferrer">${escapeHTML(event.sourceLabel)} ${icon('up-right')}</a>` : '<div class="detail-contact">For activity updates, email <a href="mailto:pupspc.arms@gmail.com">pupspc.arms@gmail.com</a> or visit <a href="https://www.facebook.com/PUPSPCARMS/" target="_blank" rel="noopener noreferrer">ARMS on Facebook</a>.</div>'}`;
    openDialog(contentDialog, trigger);
    contentDialog.scrollTop = 0;
  }

  function showFAQ(trigger) {
    $('#dialog-content').innerHTML = `
      <h2 class="dialog-title" id="dialog-title">A few things to know.</h2><p class="dialog-description">Your questions about our community, answered.</p>
      <div class="faq-list">${faqs.map((faq, index) => `<details ${index === 0 ? 'open' : ''}><summary>${escapeHTML(faq.question)}</summary><p>${escapeHTML(faq.answer)}</p></details>`).join('')}</div>
      <div class="detail-contact">Still have a question? <a href="mailto:pupspc.arms@gmail.com">Get in touch with ARMS.</a></div>`;
    openDialog(contentDialog, trigger);
    contentDialog.scrollTop = 0;
  }

  function filterArchives(filter) {
    const records = [...archiveExtras.filter((event) => event.year !== 'planned'), ...events, ...archiveExtras.filter((event) => event.year === 'planned')].filter((event) => filter === 'all' || event.year === filter);
    $$('.filter-button').forEach((button) => button.setAttribute('aria-pressed', String(button.dataset.filter === filter)));
    $('#archive-status').textContent = `${records.length} ${records.length === 1 ? 'activity' : 'activities'}`;
    $('#archive-list').innerHTML = records.map((event) => `<button class="archive-item" type="button" data-event="${escapeHTML(event.id)}"><img src="${escapeHTML(event.image)}" alt="" width="94" height="74" loading="lazy"><span><h3>${escapeHTML(event.title)}</h3><p>${escapeHTML(event.timing)} · ${escapeHTML(event.category)}</p></span>${icon('up-right')}</button>`).join('');
  }

  function showArchives(trigger) {
    $('#dialog-content').innerHTML = `<h2 class="dialog-title" id="dialog-title">The ARMS archive.</h2><p class="dialog-description">Revisit community activities and explore the activity plan. Planned activities are awaiting confirmed dates.</p><div class="archive-filters" role="group" aria-label="Filter archived activities">${[['all','All activities'],['2026','2026'],['2025','2025'],['planned','Planned']].map(([value,label])=>`<button type="button" class="filter-button" data-filter="${value}" aria-pressed="${value === 'all'}">${label}</button>`).join('')}</div><p class="archive-status" id="archive-status" role="status" aria-live="polite"></p><div id="archive-list"></div>`;
    filterArchives('all');
    openDialog(contentDialog, trigger);
    contentDialog.scrollTop = 0;
  }

  function renderGallery() {
    const moment = moments[galleryIndex];
    $('#gallery-image').src = moment.image;
    $('#gallery-image').alt = moment.alt;
    $('#gallery-title').textContent = moment.title;
    $('#gallery-caption').textContent = moment.caption;
    $('#gallery-counter').textContent = `${galleryIndex + 1} / ${moments.length}`;
  }

  function showGallery(index, trigger) {
    if (!Number.isInteger(index) || !moments[index]) return;
    galleryIndex = index;
    renderGallery();
    openDialog(galleryDialog, trigger);
  }

  function stepGallery(step) {
    galleryIndex = (galleryIndex + step + moments.length) % moments.length;
    renderGallery();
  }

  const searchIndex = [
    { title: 'Who we are', category: 'About ARMS', keywords: 'about mission family community service marshals organization', type: 'page', target: 'about.html' },
    { title: 'Featured events', category: 'Activities', keywords: 'events training outreach activities calendar', type: 'page', target: 'events.html' },
    { title: 'ARMS moments', category: 'Photo gallery', keywords: 'photo gallery pictures images memories', type: 'section', target: 'moments' },
    { title: 'Contact ARMS', category: 'Get in touch', keywords: 'contact email phone telephone facebook social join membership recruitment assistance', type: 'section', target: 'contact' },
    { title: 'Frequently asked questions', category: 'FAQ', keywords: 'faq help join recruitment assistance requirements urgent', type: 'page', target: 'faq.html' },
    { title: 'The ARMS archive', category: 'Past and planned activities', keywords: 'archives past history plans schedule', type: 'page', target: 'archives.html' },
    ...allEvents.map((event) => ({ title: event.title, category: `${event.category} · ${event.timing}`, keywords: `${event.description} ${event.note || ''}`, type: 'event', target: event.id })),
    ...moments.map((moment, index) => ({ title: moment.title, category: 'Photo · ARMS moments', keywords: `${moment.alt} ${moment.caption}`, type: 'photo', target: index })),
    ...archiveCollections.map((collection) => ({ title: `${collection.year} · ${collection.title}`, category: 'Archive photo collection', keywords: `${collection.description} ${collection.photos.map((photo) => `${photo.title} ${photo.caption}`).join(' ')}`, type: 'page', target: `archives.html#collection-${collection.year}` }))
  ];

  function updateSearch() {
    const typedQuery = searchInput.value.trim();
    const query = typedQuery.toLocaleLowerCase();
    if (!query) {
      searchPanel.hidden = true;
      $('#search-status').textContent = '';
      $('#search-results').innerHTML = '';
      return;
    }
    const terms = query.split(/\s+/).filter(Boolean);
    const matches = searchIndex.map((entry,index) => ({...entry,index})).filter((entry) => terms.every((term) => `${entry.title} ${entry.category} ${entry.keywords}`.toLocaleLowerCase().includes(term)));
    $('#search-status').textContent = `${matches.length} ${matches.length === 1 ? 'result' : 'results'} for “${typedQuery}”`;
    $('#search-results').innerHTML = matches.length ? matches.map((entry) => `<button class="search-result" type="button" data-result="${entry.index}"><div><strong>${escapeHTML(entry.title)}</strong><span>${escapeHTML(entry.category)}</span></div>${icon('arrow')}</button>`).join('') : '<div class="empty-state"><strong>No matching content.</strong><p>Try another word or phrase.</p></div>';
    searchPanel.hidden = false;
  }

  function closeSearch() {
    searchPanel.hidden = true;
  }

  function openSearchResult(index, trigger) {
    const result = searchIndex[index];
    if (!result) return;
    closeSearch();
    if (result.type === 'page') {
      window.location.href = result.target;
    } else if (result.type === 'section') {
      const section = document.getElementById(result.target);
      section.setAttribute('tabindex','-1');
      lastTrigger = section;
      section.focus({preventScroll:true});
      section.scrollIntoView({behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth'});
      history.replaceState(null,'',`#${result.target}`);
    } else if (result.type === 'event') showEvent(result.target, searchInput);
    else if (result.type === 'photo') showGallery(result.target, searchInput);
    else if (result.type === 'faq') showFAQ(searchInput);
    else showArchives(searchInput);
  }

  menuToggle.addEventListener('click', () => setMenu(menu.hidden));
  document.addEventListener('click', (event) => {
    const trigger = event.target.closest('button, a');
    if (trigger?.dataset.open === 'faq') showFAQ(trigger);
    else if (trigger?.dataset.open === 'archives') showArchives(trigger);
    else if (trigger?.hasAttribute('data-close')) closeDialog(trigger.closest('dialog'));
    else if (trigger?.dataset.event) showEvent(trigger.dataset.event, trigger);
    else if (trigger?.hasAttribute('data-photo')) showGallery(Number(trigger.dataset.photo), trigger);
    else if (trigger?.dataset.filter) filterArchives(trigger.dataset.filter);
    else if (trigger?.hasAttribute('data-result')) openSearchResult(Number(trigger.dataset.result), trigger);
    if (!event.target.closest('.header-search')) closeSearch();
    if (!menu.hidden && !menu.contains(event.target) && !menuToggle.contains(event.target)) setMenu(false);
    if (trigger?.matches('#main-nav a')) setMenu(false);
  });

  $$('dialog').forEach((dialog) => {
    dialog.addEventListener('click', (event) => {
      if (event.target !== dialog) return;
      const rect = dialog.getBoundingClientRect();
      if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) closeDialog(dialog);
    });
    dialog.addEventListener('close', () => {
      if (!$('dialog[open]') && lastTrigger?.isConnected && !lastTrigger.closest('[hidden]')) lastTrigger.focus({preventScroll:true});
    });
  });

  document.addEventListener('keydown', (event) => {
    const activeDialog = $('dialog[open]');
    if (event.key === 'Tab' && activeDialog) {
      const focusable = $$('button:not([disabled]), a[href], input:not([disabled]), summary, [tabindex="0"]', activeDialog).filter((element) => element.getClientRects().length > 0);
      const first = focusable[0];
      const last = focusable.at(-1);
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
    }
    if (event.key === 'Escape' && !menu.hidden) setMenu(false,true);
    if (event.key === 'Escape' && !searchPanel.hidden) {
      event.preventDefault();
      closeSearch();
      searchInput.focus();
    }
    if (event.target.matches('.search-result') && ['ArrowDown','ArrowUp'].includes(event.key)) {
      event.preventDefault();
      const results = $$('.search-result',searchPanel);
      const index = results.indexOf(event.target);
      if (event.key === 'ArrowDown') results[index + 1]?.focus();
      else if (index > 0) results[index - 1].focus();
      else searchInput.focus();
    }
    if (event.key === '/' && !event.ctrlKey && !event.metaKey && !event.altKey && !event.target.closest('input, textarea, [contenteditable="true"]') && !$('dialog[open]')) {
      event.preventDefault();
      setMenu(false);
      searchInput.focus();
    }
    if (galleryDialog.open && ['ArrowRight','ArrowLeft'].includes(event.key)) {
      event.preventDefault();
      stepGallery(event.key === 'ArrowRight' ? 1 : -1);
    }
  });
  searchInput.addEventListener('input', updateSearch);
  searchInput.addEventListener('focus', () => { if (searchInput.value.trim()) updateSearch(); });
  searchInput.addEventListener('click', () => { if (searchInput.value.trim()) updateSearch(); });
  searchInput.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowDown') { event.preventDefault(); $('.search-result')?.focus(); }
    if (event.key === 'Enter') { event.preventDefault(); $('.search-result')?.click(); }
    if (event.key === 'Escape') { event.preventDefault(); closeSearch(); }
  });
  $('.gallery-prev').addEventListener('click', () => stepGallery(-1));
  $('.gallery-next').addEventListener('click', () => stepGallery(1));
  let touchStart = null;
  $('#gallery-image').addEventListener('touchstart', (event) => { touchStart = event.changedTouches[0].clientX; }, {passive:true});
  $('#gallery-image').addEventListener('touchend', (event) => {
    if (touchStart === null) return;
    const movement = event.changedTouches[0].clientX - touchStart;
    if (Math.abs(movement) > 55) stepGallery(movement < 0 ? 1 : -1);
    touchStart = null;
  }, {passive:true});

  $('#copyright-year').textContent = String(new Date().getFullYear());
  initializeHeroSlideshow();
  renderEvents();
  renderMoments();
})();
