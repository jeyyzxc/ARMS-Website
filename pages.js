(() => {
  'use strict';
  const data = window.ARMS_DATA;
  const allEvents = [...data.events, ...data.archiveExtras];
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
  const escapeHTML = (value) => String(value).replace(/[&<>"']/g, (character) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character]);
  const icon = (name) => `<svg class="icon" aria-hidden="true"><use href="#icon-${name}"/></svg>`;
  const menu = $('#main-nav');
  const menuToggle = $('.menu-toggle');
  const contentDialog = $('#content-dialog');
  const searchInput = $('#site-search');
  const searchPanel = $('#search-panel');
  let lastTrigger = null;

  function setMenu(open, restoreFocus = false) {
    menu.hidden = !open;
    menuToggle.setAttribute('aria-expanded', String(open));
    menuToggle.setAttribute('aria-label', open ? 'Close navigation menu' : 'Open navigation menu');
    $('.icon use', menuToggle).setAttribute('href', open ? '#icon-close' : '#icon-menu');
    if (restoreFocus) menuToggle.focus();
  }

  function openDialog(dialog, trigger = document.activeElement) {
    $$('dialog[open]').forEach((open) => open.close());
    lastTrigger = trigger?.isConnected ? trigger : null;
    setMenu(false);
    dialog.showModal();
  }

  function showEvent(id, trigger) {
    const event = allEvents.find((entry) => entry.id === id);
    if (!event || !contentDialog) return;
    $('#dialog-content').innerHTML = `
      <p class="detail-meta">${escapeHTML(event.category)} · ${escapeHTML(event.timing)}</p>
      <h2 class="dialog-title" id="dialog-title">${escapeHTML(event.title)}</h2>
      <figure class="event-detail-figure"><img class="detail-image" src="${escapeHTML(event.image)}" alt="${escapeHTML(event.alt)}" width="1200" height="675"><figcaption>From the ARMS community collection. This photo illustrates community life.</figcaption></figure>
      <div class="detail-body"><p>${escapeHTML(event.description)}</p>${event.note ? `<p>${escapeHTML(event.note)}</p>` : ''}</div>
      ${event.source ? `<a class="text-link detail-source" href="${escapeHTML(event.source)}" target="_blank" rel="noopener noreferrer">${escapeHTML(event.sourceLabel)} ${icon('up-right')}</a>` : '<div class="detail-contact">For confirmed schedules and participation details, email <a href="mailto:pupspc.arms@gmail.com">pupspc.arms@gmail.com</a>.</div>'}`;
    openDialog(contentDialog, trigger);
    contentDialog.scrollTop = 0;
  }

  function eventCard(event) {
    return `<button class="event-card" type="button" data-event="${escapeHTML(event.id)}" aria-label="View ${escapeHTML(event.title)} details">
      <div class="event-art"><img src="${escapeHTML(event.image)}" alt="${escapeHTML(event.alt)}" width="760" height="460" loading="lazy"><span class="event-tag">Planned activity</span><span class="event-art-title">${escapeHTML(event.poster[0])}<br><em>${escapeHTML(event.poster[1])}</em></span></div>
      <div class="event-card-meta"><span>${escapeHTML(event.category)}</span><span>${escapeHTML(event.timing.split(' · ')[0])}</span></div>
      <div class="event-card-bottom"><h3>${escapeHTML(event.title)}</h3>${icon('up-right')}</div>
    </button>`;
  }

  const eventsGrid = $('#all-event-grid');
  if (eventsGrid) eventsGrid.innerHTML = data.events.map(eventCard).join('');

  const faqList = $('#faq-page-list');
  const faqSearch = $('#faq-search');
  const faqStatus = $('#faq-status');
  function renderFaqs() {
    if (!faqList) return;
    const query = faqSearch.value.trim().toLocaleLowerCase();
    const matches = data.faqs.filter((faq) => `${faq.question} ${faq.answer}`.toLocaleLowerCase().includes(query));
    faqStatus.textContent = query ? `${matches.length} ${matches.length === 1 ? 'answer' : 'answers'} found` : `${matches.length} common questions`;
    faqList.innerHTML = matches.length ? matches.map((faq, index) => `<details ${!query && index === 0 ? 'open' : ''}><summary>${escapeHTML(faq.question)}</summary><p>${escapeHTML(faq.answer)}</p></details>`).join('') : '<p class="faq-empty">No matching question. Try “join”, “event”, “urgent”, or “schedule”.</p>';
  }
  if (faqSearch) {
    faqSearch.addEventListener('input', renderFaqs);
    renderFaqs();
  }

  const archiveCollections = data.archiveCollections || [];
  const archiveCollectionsView = $('#archive-collections-view');
  const archiveGalleryView = $('#archive-gallery-view');
  const archiveLightbox = $('#archive-lightbox');
  let activeArchiveCollection = null;
  let activeArchivePhotoIndex = 0;
  let activeCollectionTrigger = null;
  let archiveTouchStart = null;
  let archiveLikes = new Set();
  try { archiveLikes = new Set(JSON.parse(localStorage.getItem('armsArchiveLikes') || '[]')); } catch { archiveLikes = new Set(); }

  function saveArchiveLikes() {
    try { localStorage.setItem('armsArchiveLikes',JSON.stringify([...archiveLikes])); } catch { /* Storage may be unavailable in a private browser. */ }
  }

  function archiveCollectionCard(collection) {
    const previews = collection.photos.slice(0,4).map((photo) => `<img src="${escapeHTML(photo.image)}" alt="" width="600" height="760" loading="lazy">`).join('');
    return `<button class="archive-collection-card" type="button" data-collection="${escapeHTML(collection.year)}" aria-label="Open ${escapeHTML(collection.year)} ${escapeHTML(collection.title)} collection">
      <span class="archive-collection-preview">${previews}<span class="archive-collection-shade"></span><span class="archive-year-pill">${escapeHTML(collection.year)}</span></span>
      <span class="archive-collection-copy"><span><strong>${escapeHTML(collection.title)}</strong><small>${collection.photos.length} photographs</small></span><span class="archive-open-mark">${icon('arrow')}</span></span>
    </button>`;
  }

  function renderArchiveCollections() {
    const grid = $('#archive-collection-grid');
    if (!grid) return;
    grid.innerHTML = archiveCollections.map(archiveCollectionCard).join('');
    $('#archive-library-count').textContent = `${archiveCollections.length} year collections · ${archiveCollections.reduce((sum,collection) => sum + collection.photos.length,0)} photographs`;
  }

  function archivePhotoCard(photo, collection) {
    const liked = archiveLikes.has(photo.id);
    return `<article class="archive-pin archive-pin-${escapeHTML(photo.shape || 'standard')}">
      <div class="archive-pin-media">
        <button class="archive-photo-open" type="button" data-archive-photo="${escapeHTML(photo.id)}" aria-label="Enlarge ${escapeHTML(photo.title)}"><img src="${escapeHTML(photo.image)}" alt="${escapeHTML(photo.alt)}" width="1600" height="900" loading="lazy"><span class="archive-zoom-cue">View photo ${icon('search')}</span></button>
        <button class="archive-heart${liked ? ' is-liked' : ''}" type="button" data-heart="${escapeHTML(photo.id)}" aria-pressed="${liked}" aria-label="${liked ? 'Remove heart from' : 'Heart'} ${escapeHTML(photo.title)}">${icon('heart')}</button>
      </div>
      <div class="archive-pin-copy"><h3>${escapeHTML(photo.title)}</h3><p>${escapeHTML(collection.year)} · ARMS archive</p></div>
    </article>`;
  }

  function showArchiveCollection(year,trigger = null) {
    const collection = archiveCollections.find((entry) => entry.year === year);
    if (!collection || !archiveGalleryView || !archiveCollectionsView) return;
    activeArchiveCollection = collection;
    activeCollectionTrigger = trigger || $(`[data-collection="${CSS.escape(year)}"]`);
    $('#archive-gallery-title').textContent = `${collection.year} · ${collection.title}`;
    $('#archive-gallery-description').textContent = collection.description;
    $('#archive-gallery-count').textContent = `${collection.photos.length} photographs`;
    $('#archive-masonry').innerHTML = collection.photos.map((photo) => archivePhotoCard(photo,collection)).join('');
    archiveCollectionsView.hidden = true;
    archiveGalleryView.hidden = false;
    history.replaceState(null,'',`#collection-${encodeURIComponent(collection.year)}`);
    archiveGalleryView.scrollIntoView({behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',block:'start'});
    $('#archive-gallery-title').focus({preventScroll:true});
  }

  function showArchiveCollectionList() {
    if (!archiveGalleryView || !archiveCollectionsView) return;
    archiveGalleryView.hidden = true;
    archiveCollectionsView.hidden = false;
    history.replaceState(null,'','archives.html');
    archiveCollectionsView.scrollIntoView({behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',block:'start'});
    activeCollectionTrigger?.focus({preventScroll:true});
  }

  function toggleArchiveHeart(id,button) {
    const liked = archiveLikes.has(id);
    if (liked) archiveLikes.delete(id); else archiveLikes.add(id);
    button.classList.toggle('is-liked',!liked);
    button.setAttribute('aria-pressed',String(!liked));
    const photo = activeArchiveCollection?.photos.find((entry) => entry.id === id);
    if (photo) button.setAttribute('aria-label',`${!liked ? 'Remove heart from' : 'Heart'} ${photo.title}`);
    saveArchiveLikes();
  }

  function renderArchiveLightbox() {
    const photo = activeArchiveCollection?.photos[activeArchivePhotoIndex];
    if (!photo) return;
    $('#archive-lightbox-image').src = photo.image;
    $('#archive-lightbox-image').alt = photo.alt;
    $('#archive-lightbox-year').textContent = `${activeArchiveCollection.year} COLLECTION`;
    $('#archive-lightbox-title').textContent = photo.title;
    $('#archive-lightbox-caption').textContent = photo.caption;
    $('#archive-lightbox-counter').textContent = `${activeArchivePhotoIndex + 1} / ${activeArchiveCollection.photos.length}`;
  }

  function openArchivePhoto(id,trigger) {
    if (!activeArchiveCollection || !archiveLightbox) return;
    const index = activeArchiveCollection.photos.findIndex((photo) => photo.id === id);
    if (index < 0) return;
    activeArchivePhotoIndex = index;
    renderArchiveLightbox();
    openDialog(archiveLightbox,trigger);
  }

  function stepArchivePhoto(step) {
    if (!activeArchiveCollection) return;
    activeArchivePhotoIndex = (activeArchivePhotoIndex + step + activeArchiveCollection.photos.length) % activeArchiveCollection.photos.length;
    renderArchiveLightbox();
  }

  renderArchiveCollections();

  const searchEntries = [
    {title:'Home',category:'ARMS website',keywords:'welcome family moments contact',url:'index.html'},
    {title:'About ARMS',category:'Who we are',keywords:'mission service discipline camaraderie responsibilities',url:'about.html'},
    {title:'Frequently asked questions',category:'Help and information',keywords:'join requirements request urgent schedule faq',url:'faq.html'},
    {title:'Events',category:'Planned activities',keywords:'training outreach community awareness',url:'events.html'},
    {title:'Archives',category:'Past and planned activities',keywords:'history past schedule graduation reorientation',url:'archives.html'},
    ...allEvents.map((event) => ({title:event.title,category:`${event.category} · ${event.timing}`,keywords:`${event.description} ${event.note || ''}`,url:`${event.year === 'planned' ? 'events.html' : 'archives.html'}#${event.id}`})),
    ...archiveCollections.map((collection) => ({title:`${collection.year} · ${collection.title}`,category:'Archive photo collection',keywords:`${collection.description} ${collection.photos.map((photo) => `${photo.title} ${photo.caption}`).join(' ')}`,url:`archives.html#collection-${collection.year}`}))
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
    const matches = searchEntries.filter((entry) => terms.every((term) => `${entry.title} ${entry.category} ${entry.keywords}`.toLocaleLowerCase().includes(term)));
    $('#search-status').textContent = `${matches.length} ${matches.length === 1 ? 'result' : 'results'} for “${typedQuery}”`;
    $('#search-results').innerHTML = matches.length ? matches.map((entry) => `<a class="search-result" href="${escapeHTML(entry.url)}"><div><strong>${escapeHTML(entry.title)}</strong><span>${escapeHTML(entry.category)}</span></div>${icon('arrow')}</a>`).join('') : '<div class="empty-state"><strong>No matching content.</strong><p>Try another word or phrase.</p></div>';
    searchPanel.hidden = false;
  }

  function closeSearch() {
    searchPanel.hidden = true;
  }

  menuToggle.addEventListener('click', () => setMenu(menu.hidden));
  document.addEventListener('click', (event) => {
    const trigger = event.target.closest('button, a');
    if (trigger?.hasAttribute('data-close')) {
      trigger.closest('dialog').close();
    } else if (trigger?.dataset.collection) {
      showArchiveCollection(trigger.dataset.collection,trigger);
    } else if (trigger?.hasAttribute('data-archive-back')) {
      showArchiveCollectionList();
    } else if (trigger?.dataset.archivePhoto) {
      openArchivePhoto(trigger.dataset.archivePhoto,trigger);
    } else if (trigger?.dataset.heart) {
      toggleArchiveHeart(trigger.dataset.heart,trigger);
    } else if (trigger?.hasAttribute('data-archive-step')) {
      stepArchivePhoto(Number(trigger.dataset.archiveStep));
    } else if (trigger?.dataset.event) {
      showEvent(trigger.dataset.event, trigger);
    }
    if (trigger?.matches('.search-result') || !event.target.closest('.header-search')) closeSearch();
    if (!menu.hidden && !menu.contains(event.target) && !menuToggle.contains(event.target)) setMenu(false);
  });

  $$('dialog').forEach((dialog) => {
    dialog.addEventListener('click', (event) => {
      if (event.target !== dialog) return;
      const rect = dialog.getBoundingClientRect();
      if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) dialog.close();
    });
    dialog.addEventListener('close', () => lastTrigger?.isConnected && lastTrigger.focus({preventScroll:true}));
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !menu.hidden) setMenu(false, true);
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
    if (archiveLightbox?.open && ['ArrowRight','ArrowLeft'].includes(event.key)) {
      event.preventDefault();
      stepArchivePhoto(event.key === 'ArrowRight' ? 1 : -1);
    }
    if (event.key === '/' && !event.ctrlKey && !event.metaKey && !event.altKey && !event.target.closest('input, textarea') && !$('dialog[open]')) {
      event.preventDefault();
      setMenu(false);
      searchInput.focus();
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
  archiveLightbox?.addEventListener('click', (event) => {
    if (archiveLightbox.open && (event.target === archiveLightbox || event.target.hasAttribute('data-lightbox-backdrop'))) archiveLightbox.close();
  });
  $('#archive-lightbox-image')?.addEventListener('touchstart', (event) => { archiveTouchStart = event.changedTouches[0].clientX; }, {passive:true});
  $('#archive-lightbox-image')?.addEventListener('touchend', (event) => {
    if (archiveTouchStart === null) return;
    const movement = event.changedTouches[0].clientX - archiveTouchStart;
    if (Math.abs(movement) > 55) stepArchivePhoto(movement < 0 ? 1 : -1);
    archiveTouchStart = null;
  }, {passive:true});
  $('#copyright-year').textContent = String(new Date().getFullYear());

  const requestedEvent = location.hash.slice(1);
  if (requestedEvent.startsWith('collection-') && archiveCollectionsView) {
    requestAnimationFrame(() => showArchiveCollection(decodeURIComponent(requestedEvent.replace('collection-',''))));
  } else if (requestedEvent && allEvents.some((event) => event.id === requestedEvent)) {
    requestAnimationFrame(() => showEvent(requestedEvent,null));
  }
})();
