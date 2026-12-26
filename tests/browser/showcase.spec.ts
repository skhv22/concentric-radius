import {expect, test} from '@playwright/test';

test('Bootstrap demo controls card padding, targets and opens matching editable HTML', async ({page}) => {
  await page.emulateMedia({colorScheme:'dark'});
  await page.goto('/site/index.html');
  const target = (key: string) => page.locator('#derived [data-demo-target="'+key+'"]');
  const baseline = (key: string) => page.locator('#baseline [data-demo-target="'+key+'"]');
  const radius = 'border-top-left-radius';
  await expect(target('panel')).toHaveCSS('display','flex');
  await expect(target('panel')).toHaveCSS(radius,'35px');
  await expect(target('form')).toHaveCSS(radius,'22px');
  await expect(target('input')).toHaveCSS(radius,'11px');
  await expect(baseline('panel')).toHaveCSS(radius,'48px');
  await expect(page.locator('.site-header nav')).toHaveCSS('display','flex');
  await expect(target('panel')).toHaveCSS('background-color','rgb(33, 37, 41)');
  await expect(target('panel')).toHaveCSS('color','rgb(237, 240, 245)');

  await page.locator('#card-padding').fill('16');
  await expect(target('panel')).toHaveCSS('padding-top','16px');
  await expect(baseline('panel')).toHaveCSS('padding-top','16px');
  await expect(target('panel')).toHaveCSS(radius,'35px');
  await expect(target('form')).toHaveCSS(radius,'18px');
  await expect(target('input')).toHaveCSS(radius,'7px');
  await page.locator('#target-input').uncheck();
  await expect(target('input')).toHaveCSS(radius,'6px');
  await expect(target('button')).toHaveCSS(radius,'7px');
  await expect(page.locator('#target-all')).toHaveJSProperty('indeterminate',true);

  await page.locator('#offset').fill('8');
  await page.locator('#mode').selectOption('geometry');
  await expect(target('panel')).toHaveCSS(radius,'27px 35px');
  await page.locator('#mode').selectOption('padding');
  await expect(target('panel')).toHaveCSS(radius,'35px');
  await page.locator('#target-all').check();
  await page.locator('#target-all').uncheck();
  await expect(page.locator('#derived [data-auto-radius]')).toHaveCount(0);
  await expect(target('panel')).toHaveCSS(radius,'48px');
  await expect(target('form')).toHaveCSS(radius,'16px');
  await page.locator('#target-all').check();
  await expect(target('form')).toHaveCSS(radius,'18px');
  await page.locator('#target-input').uncheck();

  await page.setViewportSize({width:390,height:844});
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  await page.locator('#edit-code').click();
  await expect(page.locator('#code')).toHaveValue(/padding:16px/);
  const markup = await page.locator('#code').inputValue();
  expect(markup.match(/data-auto-radius=/g)).toHaveLength(4);
  expect(markup).not.toContain('data-demo-target');
  expect(markup).not.toContain('--demo-');
  const frame = page.frameLocator('#preview');
  await expect(frame.locator('form')).toHaveCSS(radius,'18px');
  await expect(frame.locator('input[type=email]')).toHaveCSS(radius,'6px');
});

test('code playground renders custom HTML and CSS safely, compares and resets', async ({page}) => {
  await page.goto('/site/playground.html');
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
