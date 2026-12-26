import {expect, test} from '@playwright/test';

test('Playground is the home page and legacy URLs redirect', async ({page}) => {
  await page.goto('/site/index.html');
  await expect(page.locator('#code')).toBeVisible();
  await expect(page.getByRole('navigation', {name:'Examples'}).getByRole('link')).toHaveCount(2);
  for(const path of ['bootstrap.html','playground.html']){
    await page.goto('/site/'+path);
    await expect(page.locator('#code')).toBeVisible();
    await expect(page).toHaveURL(/\/site\/$/);
  }
});

test('code playground renders custom HTML and CSS safely, compares and resets', async ({page}) => {
  await page.goto('/site/index.html');
  const editor = page.locator('#code');
  const frame = page.frameLocator('#preview');
  const initial = await editor.inputValue();
  await expect(page.locator('#preview-status')).toContainText('3 opted-in elements');
  await expect(frame.locator('.card .card')).toHaveCSS('border-top-left-radius','35px');
  await editor.fill(`<style>.outer {border-radius: 40px; padding: 10px} .inner {border-radius: 5px; min-height:80px}</style>
<div class="outer card" data-radius-root>
  <div class="inner card" data-auto-radius>Custom content</div>
  <button class="btn btn-primary" data-auto-radius="off">Original</button>
</div>
<script>document.body.innerHTML='UNSAFE'</script>
<img onerror="document.body.innerHTML='UNSAFE'" src="https://example.invalid/blocked.png">
<meta http-equiv="refresh" content="0;url=https://example.invalid">`);
  await expect(frame.getByText('Custom content')).toBeVisible();
  await expect(frame.locator('.inner')).toHaveCSS('border-top-left-radius','29px');
  await expect(frame.locator('img')).not.toHaveAttribute('src',/./);
  await expect(frame.locator('img')).not.toHaveAttribute('onerror',/./);
  await expect(frame.locator('body script')).toHaveCount(1); // only the trusted runtime
  await expect(page.locator('#preview-status')).toHaveText('1 opted-in element');
  await page.reload();
  await expect(editor).toHaveValue(/Custom content/);
  await expect(frame.locator('.inner')).toHaveCSS('border-top-left-radius','29px');
  await page.locator('#enabled').uncheck();
  await expect(frame.locator('.inner')).toHaveCSS('border-top-left-radius','5px');
  await expect(page.locator('#preview-status')).toHaveText('Concentric disabled');
  await page.locator('#enabled').check();
  await expect(frame.locator('.inner')).toHaveCSS('border-top-left-radius','29px');
  await page.locator('#reset').click();
  await expect(editor).toHaveValue(initial);
  await expect(frame.locator('.card .card')).toHaveCSS('border-top-left-radius','35px');
  await page.setViewportSize({width:390,height:844});
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
});
