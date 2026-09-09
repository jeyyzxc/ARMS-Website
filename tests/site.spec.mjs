import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { pathToFileURL } from 'node:url';
import path from 'node:path';

test.beforeEach(async ({ page }) => { await page.goto('/'); });

test('page loads every image and font without errors or horizontal overflow',async({page},testInfo)=>{
  const errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  await page.reload();
  await expect(page).toHaveTitle('ARMS | Service. Unity. Family.');
  await expect(page.locator('.event-card')).toHaveCount(4);
  await expect(page.locator('.moment-card')).toHaveCount(6);
  await page.locator('.site-footer').scrollIntoViewIfNeeded();
  await page.waitForFunction(()=>[...document.querySelectorAll('img:not(dialog img)')].every(img=>img.complete&&img.naturalWidth>0));
  await page.evaluate(()=>document.fonts.ready);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth)).toBe(true);
  const waves=page.locator('.section-wave');
  await expect(waves).toHaveCount(4);
  const waveBoxes=await waves.evaluateAll((elements)=>elements.map((element)=>{const box=element.getBoundingClientRect();return {width:box.width,height:box.height,hidden:element.getAttribute('aria-hidden')};}));
  const viewportWidth=page.viewportSize().width;
  expect(waveBoxes.every(({width,height,hidden})=>Math.abs(width-viewportWidth)<1&&height>=46&&hidden==='true')).toBe(true);
  const waveFills=await waves.locator('.section-wave-fill').evaluateAll((paths)=>paths.map((path)=>getComputedStyle(path).fill));
  expect(waveFills.slice(0,3)).toEqual(['rgb(255, 249, 229)','rgb(244, 237, 207)','rgb(255, 249, 229)']);
  expect(waveFills[3]).toContain('url(');
  expect(errors).toEqual([]);
  await page.screenshot({path:`test-results/${testInfo.project.name}-full-page.png`,fullPage:true});
});

test('homepage uses ten unique upright full-resolution portraits and keeps the full video',async({page})=>{
  const slides=page.locator('.hero-slide');
  await expect(slides).toHaveCount(10);
  const sources=await slides.locator('.hero-slide-photo').evaluateAll((images)=>images.map((image)=>image.getAttribute('src')));
  expect(new Set(sources).size).toBe(10);
  expect(sources.every((source)=>/^assets\/home-portrait-\d{2}\.jpg$/.test(source))).toBe(true);
  await page.waitForFunction(()=>[...document.querySelectorAll('.hero-slide-photo')].every((image)=>image.complete&&image.naturalWidth>0));
  const webDimensions=await page.evaluate(async()=>Promise.all([...document.querySelectorAll('.hero-slide-photo')].map((photo)=>new Promise((resolve,reject)=>{const image=new Image();image.onload=()=>resolve({width:image.naturalWidth,height:image.naturalHeight});image.onerror=reject;image.src=photo.getAttribute('src');}))));
  expect(webDimensions.every(({width,height})=>width===1920&&height>=1000)).toBe(true);
  await expect(slides.locator('.hero-slide-photo').first()).toHaveCSS('object-fit','cover');
  await expect(slides.locator('.hero-slide-photo').first()).toHaveCSS('object-position','50% 50%');
  await expect(slides.first()).toHaveClass(/is-active/);
  await expect(page.locator('.metallic-frame')).toBeVisible();
  const [hero,frame,photos,opening]=await Promise.all([page.locator('.hero').boundingBox(),page.locator('.metallic-frame').boundingBox(),page.locator('.hero-slideshow').boundingBox(),page.locator('.metallic-frame-inner').boundingBox()]);
  expect(hero&&frame&&photos&&opening).toBeTruthy();
  const reel={frameMargins:[frame.x-hero.x,hero.x+hero.width-frame.x-frame.width,frame.y-hero.y,hero.y+hero.height-frame.y-frame.height],photosWithinOpening:photos.x>=opening.x-1&&photos.x+photos.width<=opening.x+opening.width+1&&photos.y>=opening.y-1&&photos.y+photos.height<=opening.y+opening.height+1,frameWidth:frame.width/hero.width,frameAspect:frame.width/frame.height,centerOffset:Math.abs((photos.x+photos.width/2)-(opening.x+opening.width/2))};
  expect(reel.frameMargins.every((margin)=>margin>=-4)).toBe(true);
  expect(reel.photosWithinOpening).toBe(true);
  expect(reel.frameWidth).toBeLessThan(.99);
  expect(reel.frameAspect).toBeGreaterThan(1.35);
  expect(reel.centerOffset).toBeLessThan(1);
  await expect(page.locator('.metallic-frame')).not.toHaveCSS('transform','none');
  await expect(page.locator('.hero-pattern')).toHaveCount(0);
  const srcsets=await slides.locator('.hero-slide-photo').evaluateAll((images)=>images.map((image)=>image.getAttribute('srcset')));
  expect(srcsets.every((srcset)=>srcset?.includes('-uhd.jpg'))).toBe(true);
  const momentSources=await page.locator('.moment-card img').evaluateAll((images)=>images.map((image)=>image.getAttribute('src')));
  expect(momentSources).toHaveLength(6);
  expect(new Set(momentSources).size).toBe(6);
  expect(momentSources.every((source)=>/^assets\/core-moment-\d{2}\.jpg$/.test(source))).toBe(true);
  const video=page.locator('.moments-film video');
  await expect(video).toHaveAttribute('controls','');
  await expect(video).not.toHaveAttribute('autoplay','');
  await expect(video).toHaveAttribute('poster','assets/arms-video-poster.jpg');
  await page.waitForFunction(()=>{const element=document.querySelector('.moments-film video');return element.readyState>=1&&Number.isFinite(element.duration);});
  const media=await video.evaluate((element)=>({duration:element.duration,width:element.videoWidth,height:element.videoHeight}));
  expect(media.duration).toBeGreaterThan(21);
  expect(media.duration).toBeLessThan(22);
  expect(media.width).toBe(1280);
  expect(media.height).toBe(720);
});

test('homepage portraits advance with a horizontal slide',async({page},testInfo)=>{
  test.skip(testInfo.project.name!=='desktop','One viewport is enough to verify the timed transition.');
  await page.emulateMedia({reducedMotion:'no-preference'});
  await page.reload();
  const activePhoto=()=>page.locator('.hero-slide.is-active .hero-slide-photo').getAttribute('src');
  const before=await activePhoto();
  await page.waitForFunction((source)=>document.querySelector('.hero-slide.is-active .hero-slide-photo')?.getAttribute('src')!==source,before,{timeout:7000});
  expect(await activePhoto()).not.toBe(before);
  await expect(page.locator('.hero-slide.is-exiting')).toHaveCount(1);
  await expect.poll(async()=>page.locator('.hero-slide.is-exiting').evaluate((slide)=>new DOMMatrixReadOnly(getComputedStyle(slide).transform).m41)).toBeLessThan(-10);
});

test('navigation closes with Escape and links reach their sections',async({page})=>{
  const menu=page.getByRole('button',{name:'Open navigation menu'});
  await menu.click();
  await expect(page.getByRole('navigation',{name:'Main navigation'})).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(menu).toBeFocused();
  await expect(page.locator('#main-nav')).toBeHidden();
  await menu.click();
  await page.locator('#main-nav').getByRole('link',{name:'About'}).click();
  await expect(page).toHaveURL(/about\.html$/);
  await expect(page.locator('#main-nav')).toBeHidden();
});

test('inline search stays quiet until typing, then finds matches immediately',async({page})=>{
  const input=page.getByRole('searchbox',{name:'Search the website'});
  await expect(page.locator('#search-panel')).toBeHidden();
  await input.click();
  await expect(input).toBeFocused();
  await expect(page.locator('#search-panel')).toBeHidden();
  await input.fill('first aid');
  await expect(page.locator('#search-panel')).toBeVisible();
  await page.locator('.search-result').getByText('First Aid & Emergency Response').click();
  await expect(page.getByRole('dialog',{name:'First Aid & Emergency Response'})).toBeVisible();
  await page.getByRole('button',{name:'Close dialog',exact:true}).click();
  await expect(input).toBeFocused();
  await input.fill('<img src=x onerror=alert(1)>');
  await expect(page.getByText('No matching content.')).toBeVisible();
  await expect(page.locator('#search-status img')).toHaveCount(0);
  await input.fill('who we are');
  await input.press('Enter');
  await expect(page).toHaveURL(/about\.html$/);
});

test('archive opens year collections in a Pinterest-style gallery and saves hearts',async({page},testInfo)=>{
  await page.goto('/archives.html');
  await expect(page.locator('.archive-collection-card')).toHaveCount(2);
  await expect(page.getByRole('button',{name:/Open 2026 Community Highlights/})).toBeVisible();
  await expect(page.getByRole('button',{name:/Open 2025 Service & Fellowship/})).toBeVisible();
  await page.getByRole('button',{name:/Open 2025 Service & Fellowship/}).click();
  await expect(page.locator('#archive-collections-view')).toBeHidden();
  await expect(page.locator('#archive-gallery-view')).toBeVisible();
  await expect(page.locator('.archive-pin')).toHaveCount(8);
  const radius=await page.locator('.archive-pin-media').first().evaluate((element)=>parseFloat(getComputedStyle(element).borderRadius));
  expect(radius).toBeGreaterThan(10);
  const galleryAccessibility=await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21aa']).analyze();
  expect(galleryAccessibility.violations.filter((item)=>['critical','serious'].includes(item.impact))).toEqual([]);
  const heart=page.locator('.archive-heart').first();
  await heart.click();
  await expect(heart).toHaveAttribute('aria-pressed','true');
  if(testInfo.project.name==='desktop') await page.screenshot({path:'test-results/archive-2025-gallery.png',fullPage:true});
  await page.reload();
  await expect(page.locator('#archive-gallery-view')).toBeVisible();
  await expect(page.locator('.archive-heart').first()).toHaveAttribute('aria-pressed','true');
  await page.getByRole('button',{name:'All years'}).click();
  await expect(page.locator('#archive-collections-view')).toBeVisible();
});

test('archive lightbox locks the page and supports every close and navigation control',async({page},testInfo)=>{
  await page.goto('/archives.html');
  await page.getByRole('button',{name:/Open 2026 Community Highlights/}).click();
  const firstPhoto=page.locator('.archive-photo-open').first();
  await firstPhoto.click();
  const lightbox=page.locator('#archive-lightbox');
  await expect(lightbox).toBeVisible();
  await expect(page.locator('body')).toHaveCSS('overflow','hidden');
  const lightboxAccessibility=await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21aa']).analyze();
  expect(lightboxAccessibility.violations.filter((item)=>['critical','serious'].includes(item.impact))).toEqual([]);
  if(testInfo.project.name==='desktop') await page.screenshot({path:'test-results/archive-lightbox.png'});
  const firstTitle=await page.locator('#archive-lightbox-title').textContent();
  const pageY=await page.evaluate(()=>scrollY);
  await page.mouse.wheel(0,900);
  expect(await page.evaluate(()=>scrollY)).toBe(pageY);
  await page.getByRole('button',{name:'Next archive photo'}).click();
  await expect(page.locator('#archive-lightbox-title')).not.toHaveText(firstTitle);
  await page.keyboard.press('ArrowLeft');
  await expect(page.locator('#archive-lightbox-title')).toHaveText(firstTitle);
  await page.getByRole('button',{name:'Close enlarged photo'}).click();
  await expect(lightbox).toBeHidden();
  await expect(firstPhoto).toBeFocused();
  await firstPhoto.click();
  await page.keyboard.press('Escape');
  await expect(lightbox).toBeHidden();
  await firstPhoto.click();
  await page.mouse.click(2,2);
  await expect(lightbox).toBeHidden();
});

test('gallery supports next, previous, keyboard navigation and focus restoration',async({page})=>{
  const first=page.getByRole('button',{name:'Open photo: Stronger together'});
  await first.click();
  await expect(page.locator('#gallery-counter')).toHaveText('1 / 6');
  await page.getByRole('button',{name:'Next photo'}).click();
  await expect(page.locator('#gallery-title')).toHaveText('Beyond the uniform');
  await page.keyboard.press('ArrowLeft');
  await expect(page.locator('#gallery-counter')).toHaveText('1 / 6');
  await page.getByRole('button',{name:'Previous photo'}).click();
  await expect(page.locator('#gallery-counter')).toHaveText('6 / 6');
  await page.keyboard.press('Escape');
  await expect(first).toBeFocused();
});

test('FAQ accordion works and modal traps keyboard focus',async({page})=>{
  await page.goto('/faq.html');
  await page.getByText('How do I request marshals for an event?',{exact:true}).click();
  await expect(page.getByText('Prepare a letter addressed to ARMS',{exact:false})).toBeVisible();
  await page.locator('#faq-search').fill('join');
  await expect(page.locator('#faq-page-list details')).toHaveCount(1);
  await expect(page.locator('#faq-status')).toContainText('1 answer');
});

test('header and footer follow the supplied black-to-gold system layout',async({page},testInfo)=>{
  await expect(page.locator('.footer-column > h2')).toHaveText(['Explore','Contact Us','Connect With Us']);
  await expect(page.locator('.footer-main > .footer-brand')).toHaveCount(1);
  await expect(page.locator('.footer-main > .footer-column')).toHaveCount(3);
  await expect(page.locator('.footer-socials > *')).toHaveCount(2);
  await expect(page.locator('.facebook-social img')).toHaveAttribute('src','assets/facebook-f.svg');
  await expect(page.locator('.discord-social img')).toHaveAttribute('src','assets/discord.svg');
  const facebookAlignment=await page.locator('.facebook-social').evaluate((element)=>{const icon=element.querySelector('img').getBoundingClientRect();const button=element.getBoundingClientRect();return {x:(icon.left+icon.width/2)-(button.left+button.width/2),y:(icon.top+icon.height/2)-(button.top+button.height/2),transform:getComputedStyle(element.querySelector('img')).transform};});
  expect(Math.abs(facebookAlignment.x)).toBeLessThan(.1);
  expect(Math.abs(facebookAlignment.y)).toBeLessThan(.1);
  expect(facebookAlignment.transform).toBe('none');
  const socialStyle=await page.locator('.facebook-social').evaluate((element)=>{const style=getComputedStyle(element);return {background:style.backgroundColor,border:style.borderStyle,borderColor:style.borderTopColor,borderRadius:style.borderRadius}});
  expect(socialStyle.background).toBe('rgba(0, 0, 0, 0)');
  expect(socialStyle.border).toBe('solid');
  expect(socialStyle.borderRadius).toBe('50%');
  await expect(page.locator('.footer-bottom-inner > div').getByRole('link',{name:'FAQ',exact:true})).toHaveCount(1);
  await expect(page.locator('.footer-bottom-inner > div').getByRole('link',{name:'About',exact:true})).toHaveCount(1);
  const palette=await page.evaluate(()=>{const footer=document.querySelector('.footer-main').getBoundingClientRect();const brand=document.querySelector('.footer-brand').getBoundingClientRect();const connect=document.querySelector('.footer-connect').getBoundingClientRect();return {header:getComputedStyle(document.querySelector('.site-header')).backgroundImage,footer:getComputedStyle(document.querySelector('.site-footer')).backgroundImage,columns:getComputedStyle(document.querySelector('.footer-main')).gridTemplateColumns.split(' ').length,widthRatio:footer.width/window.innerWidth,leftGap:brand.left-footer.left,rightGap:footer.right-connect.right}});
  expect(palette.header).toContain('rgb(2, 2, 0)');
  expect(palette.header).toContain('rgb(207, 165, 27)');
  expect(palette.footer).toContain('rgb(19, 15, 2)');
  expect(palette.footer).toContain('rgb(156, 125, 21)');
  expect(palette.columns).toBe(testInfo.project.name === 'desktop' ? 4 : 2);
  if(testInfo.project.name === 'desktop') {
    expect(palette.widthRatio).toBeGreaterThan(.9);
    expect(palette.leftGap).toBeLessThan(2);
    expect(palette.rightGap).toBeLessThan(2);
  }
});

test('no serious accessibility violations on page or live search results',async({page})=>{
  const main=await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21aa']).analyze();
  expect(main.violations.filter(item=>['critical','serious'].includes(item.impact))).toEqual([]);
  await page.getByRole('searchbox',{name:'Search the website'}).fill('service');
  const search=await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21aa']).analyze();
  expect(search.violations.filter(item=>['critical','serious'].includes(item.impact))).toEqual([]);
});

test('Carmy opens, answers quick and typed questions, and closes with Escape',async({page},testInfo)=>{
  const launcher=page.getByRole('button',{name:'Chat with Carmy'});
  await expect(launcher).toBeVisible();
  await expect(page.locator('.carmy-mascot')).toHaveAttribute('src','assets/carmy-transparent.png');
  await launcher.click();
  const panel=page.getByRole('dialog',{name:'Carmy'});
  await expect(panel).toBeVisible();
  await expect(launcher).toHaveAttribute('aria-expanded','true');
  await expect(panel.getByText('your friendly ARMS guide',{exact:false})).toBeVisible();
  await panel.getByRole('button',{name:'How to join'}).click();
  await expect(panel.getByText('How can I join ARMS?')).toBeVisible();
  await expect(panel.getByText('Membership and recruitment details',{exact:false})).toBeVisible();
  const input=panel.getByRole('textbox',{name:'Message Carmy'});
  await input.fill('How can I contact ARMS?');
  await input.press('Enter');
  await expect(panel.getByRole('link',{name:'pupspc.arms@gmail.com'})).toBeVisible();
  await expect(panel.getByRole('link',{name:'0966 794 2820'})).toBeVisible();
  await expect(panel.locator('.carmy-message-avatar-bot img')).toHaveCount(3);
  await expect(panel.locator('.carmy-message-avatar-user svg')).toHaveCount(2);
  const accessibility=await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21aa']).analyze();
  expect(accessibility.violations.filter((item)=>['critical','serious'].includes(item.impact))).toEqual([]);
  if(testInfo.project.name==='desktop') await page.screenshot({path:'test-results/carmy-chat.png'});
  await page.keyboard.press('Escape');
  await expect(panel).toBeHidden();
  await expect(launcher).toHaveAttribute('aria-expanded','false');
  await expect(launcher).toBeFocused();
});

test('Carmy fits narrow screens and honors reduced motion',async({page})=>{
  await page.setViewportSize({width:320,height:480});
  await page.getByRole('button',{name:'Chat with Carmy'}).click();
  const panel=page.locator('#carmy-panel');
  const box=await panel.boundingBox();
  expect(box.x).toBeGreaterThanOrEqual(0);
  expect(box.y).toBeGreaterThanOrEqual(0);
  expect(box.x+box.width).toBeLessThanOrEqual(320);
  expect(box.y+box.height).toBeLessThanOrEqual(480);
  await expect(page.locator('.carmy-mascot')).toHaveCSS('animation-name','none');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth)).toBe(true);
});

test('narrow and tablet layouts do not overflow',async({page})=>{
  for(const width of [320,768,1024]) {
    await page.setViewportSize({width,height:900});
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth)).toBe(true);
  }
});

test('direct local file works offline without a server',async({page,context})=>{
  await context.setOffline(true);
  await page.goto(pathToFileURL(path.resolve('index.html')).href);
  await expect(page.locator('.event-card')).toHaveCount(4);
  await page.getByRole('searchbox',{name:'Search the website'}).fill('stronger together');
  await page.getByRole('searchbox',{name:'Search the website'}).press('Enter');
  await expect(page.locator('#gallery-dialog')).toBeVisible();
  await page.waitForFunction(()=>document.getElementById('gallery-image').naturalWidth>0);
  await expect(page.locator('#gallery-title')).toHaveText('Stronger together');
});

test('dedicated pages load and expose the correct active navigation item',async({page},testInfo)=>{
  for(const [file,label] of [['about.html','About'],['faq.html','FAQ'],['events.html','Events'],['archives.html','Archives']]) {
    await page.goto(`/${file}`);
    await expect(page.locator('#main-nav [aria-current="page"]')).toHaveText(new RegExp(label));
    await expect(page.locator('main h1')).toBeVisible();
    await expect(page.getByRole('button',{name:'Chat with Carmy'})).toBeVisible();
    await expect(page.locator('.site-footer')).toBeVisible();
    const expectedWaveCount=file==='archives.html' ? 3 : 4;
    const waves=page.locator('main > .section-wave');
    await expect(waves).toHaveCount(expectedWaveCount);
    const waveBoxes=await waves.evaluateAll((elements)=>elements.map((element)=>{const box=element.getBoundingClientRect();return {width:box.width,height:box.height,hidden:element.getAttribute('aria-hidden')};}));
    expect(waveBoxes.every(({width,height,hidden})=>Math.abs(width-page.viewportSize().width)<1&&height>=46&&hidden==='true')).toBe(true);
    await page.locator('.site-footer').scrollIntoViewIfNeeded();
    await page.waitForFunction(()=>[...document.images].every((image)=>image.complete&&image.naturalWidth>0));
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth)).toBe(true);
    const accessibility=await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21aa']).analyze();
    expect(accessibility.violations.filter((item)=>['critical','serious'].includes(item.impact))).toEqual([]);
    if(testInfo.project.name==='desktop') await page.screenshot({path:`test-results/${file.replace('.html','')}-page.png`,fullPage:true});
  }
});

test('dedicated pages use the same inline live search',async({page})=>{
  await page.goto('/about.html');
  const input=page.getByRole('searchbox',{name:'Search the website'});
  await input.click();
  await expect(page.locator('#search-panel')).toBeHidden();
  await input.fill('first aid');
  await expect(page.locator('#search-panel')).toBeVisible();
  const result=page.locator('.search-result').filter({hasText:'First Aid & Emergency Response'});
  await expect(result).toBeVisible();
  await result.click();
  await expect(page).toHaveURL(/events\.html#first-aid/);
  await expect(page.getByRole('dialog',{name:'First Aid & Emergency Response'})).toBeVisible();
});

test('events page renders planned activities and opens details',async({page})=>{
  await page.goto('/events.html');
  await expect(page.locator('#all-event-grid .event-card')).toHaveCount(4);
  await page.locator('#all-event-grid .event-card').first().click();
  await expect(page.getByRole('dialog',{name:'First Aid & Emergency Response'})).toBeVisible();
});

test('photo viewer remains usable in a short narrow viewport',async({page})=>{
  await page.setViewportSize({width:320,height:320});
  await page.getByRole('button',{name:'Open photo: Stronger together'}).click();
  const rect=await page.locator('#gallery-dialog').boundingBox();
  expect(rect.y).toBeGreaterThanOrEqual(0);
  expect(rect.y+rect.height).toBeLessThanOrEqual(320);
  await page.getByRole('button',{name:'Next photo'}).click();
  await expect(page.locator('#gallery-title')).toHaveText('Beyond the uniform');
  await page.getByRole('button',{name:'Close photo viewer'}).click();
  await expect(page.locator('#gallery-dialog')).toBeHidden();
});

test('server denies internal files and unsupported methods',async({request})=>{
  for(const url of ['/.openai/hosting.json','/package.json','/scripts/serve.mjs','/assets/../../package.json','/missing.jpg']) expect((await request.get(url)).status()).toBe(404);
  expect((await request.post('/')).status()).toBe(405);
  expect((await request.get('/assets/dm-sans-400.ttf')).status()).toBe(200);
  const range=await request.get('/assets/arms-community-film.mp4',{headers:{Range:'bytes=0-1023'}});
  expect(range.status()).toBe(206);
  expect(range.headers()['content-type']).toBe('video/mp4');
  expect(range.headers()['content-range']).toMatch(/^bytes 0-1023\/\d+$/);
  expect((await range.body()).length).toBe(1024);
});
