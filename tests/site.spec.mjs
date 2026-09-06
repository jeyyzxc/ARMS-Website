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
  await expect(page.locator('.moment-card')).toHaveCount(4);
  await page.locator('.site-footer').scrollIntoViewIfNeeded();
  await page.waitForFunction(()=>[...document.querySelectorAll('img:not(dialog img)')].every(img=>img.complete&&img.naturalWidth>0));
  await page.evaluate(()=>document.fonts.ready);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth)).toBe(true);
  expect(errors).toEqual([]);
  await page.screenshot({path:`test-results/${testInfo.project.name}-full-page.png`,fullPage:true});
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
  await expect(page).toHaveURL(/#about$/);
  await expect(page.locator('#main-nav')).toBeHidden();
});

test('search finds activities, handles no results and safely renders typed markup',async({page})=>{
  await page.getByRole('button',{name:'Search the website'}).click();
  const input=page.getByRole('searchbox');
  await expect(input).toBeFocused();
  await input.fill('first aid');
  await page.locator('.search-result').getByText('First Aid & Emergency Response').click();
  await expect(page.getByRole('dialog',{name:'First Aid & Emergency Response'})).toBeVisible();
  await page.getByRole('button',{name:'Close dialog',exact:true}).click();
  await expect(page.getByRole('button',{name:'Search the website'})).toBeFocused();
  await page.getByRole('button',{name:'Search the website'}).click();
  await input.fill('<img src=x onerror=alert(1)>');
  await expect(page.getByText('No matches just yet.')).toBeVisible();
  await expect(page.locator('#search-status img')).toHaveCount(0);
  await input.fill('who we are');
  await input.press('Enter');
  await expect(page.locator('#about')).toBeFocused();
  await expect(page).toHaveURL(/#about$/);
});

test('archive filters and event details preserve useful focus',async({page})=>{
  const trigger=page.getByRole('button',{name:'Explore the archives'});
  await trigger.click();
  await expect(page.locator('.archive-item')).toHaveCount(7);
  await page.getByRole('button',{name:'2025',exact:true}).click();
  await expect(page.locator('.archive-item')).toHaveCount(1);
  await expect(page.locator('.archive-item')).toContainText('16 October 2025');
  await page.getByRole('button',{name:'Planned',exact:true}).click();
  await expect(page.locator('.archive-item')).toHaveCount(5);
  await page.locator('.archive-item').first().click();
  await expect(page.locator('#dialog-title')).toHaveText('First Aid & Emergency Response');
  await page.keyboard.press('Escape');
  await expect(trigger).toBeFocused();
});

test('gallery supports next, previous, keyboard navigation and focus restoration',async({page})=>{
  const first=page.getByRole('button',{name:'Open photo: Stronger together'});
  await first.click();
  await expect(page.locator('#gallery-counter')).toHaveText('1 / 4');
  await page.getByRole('button',{name:'Next photo'}).click();
  await expect(page.locator('#gallery-title')).toHaveText('Beyond the uniform');
  await page.keyboard.press('ArrowLeft');
  await expect(page.locator('#gallery-counter')).toHaveText('1 / 4');
  await page.getByRole('button',{name:'Previous photo'}).click();
  await expect(page.locator('#gallery-counter')).toHaveText('4 / 4');
  await page.keyboard.press('Escape');
  await expect(first).toBeFocused();
});

test('FAQ accordion works and modal traps keyboard focus',async({page})=>{
  await page.locator('.footer-bottom').getByRole('button',{name:'FAQ',exact:true}).click();
  await page.getByText('How do I request marshals for an event?',{exact:true}).click();
  await expect(page.getByText('Prepare a letter addressed to ARMS',{exact:false})).toBeVisible();
  for(let index=0;index<12;index++) {
    await page.keyboard.press('Tab');
    expect(await page.evaluate(()=>document.activeElement.closest('dialog')?.id)).toBe('content-dialog');
  }
});

test('no serious accessibility violations on page or open search',async({page})=>{
  const main=await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21aa']).analyze();
  expect(main.violations.filter(item=>['critical','serious'].includes(item.impact))).toEqual([]);
  await page.getByRole('button',{name:'Search the website'}).click();
  const search=await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21aa']).analyze();
  expect(search.violations.filter(item=>['critical','serious'].includes(item.impact))).toEqual([]);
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
  await page.getByRole('button',{name:'Search the website'}).click();
  await page.getByRole('searchbox').fill('who we are');
  await page.getByRole('searchbox').press('Enter');
  await expect(page.locator('#about')).toBeFocused();
  await page.getByRole('button',{name:'Open photo: Stronger together'}).click();
  await page.waitForFunction(()=>document.getElementById('gallery-image').naturalWidth>0);
  await expect(page.locator('#gallery-title')).toHaveText('Stronger together');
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
});
