import {expect, test} from '@playwright/test';

test('plain HTML settings panel derives nested radii when controls change', async ({page}) => {
  await page.goto('/site/index.html');
  const fixed = page.locator('#baseline [data-demo-target="panel"]');
  const panel = page.locator('#derived [data-demo-target="panel"]');
  const inner = page.locator('#derived [data-demo-target="group"]');
  await expect(fixed).toHaveCSS('border-top-left-radius','36px');
  await expect(panel).toHaveCSS('border-top-left-radius','19px');
  await expect(inner).toHaveCSS('border-top-left-radius','6px');
  await expect(page.locator('#derived-values')).toContainText('Panel: 19px');

  await page.locator('#radius').fill('44');
  await page.locator('#padding').fill('20');
  await expect(fixed).toHaveCSS('border-top-left-radius','44px');
  await expect(panel).toHaveCSS('border-top-left-radius','23px');
  await expect(inner).toHaveCSS('border-top-left-radius','10px');

  // A square source must not fall through to a more distant rounded ancestor.
  await page.locator('#radius').fill('0');
  await expect(panel).toHaveCSS('border-top-left-radius','0px');
  await expect(inner).toHaveCSS('border-top-left-radius','0px');
  await page.locator('#radius').fill('44');
  await page.setViewportSize({width:390,height:844});
  await expect(panel).toHaveCSS('border-top-left-radius','23px');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  await page.locator('#derived').getByRole('checkbox',{name:/Auto backup/}).uncheck();
  await expect(panel).toHaveCSS('border-top-left-radius','23px');
});

test('Bootstrap card uses its real CSS and measures asymmetric offsets without modifying baseline', async ({page}) => {
  await page.goto('/site/bootstrap.html');
  const fixed = page.locator('#baseline [data-demo-target="panel"]');
  const panel = page.locator('#derived [data-demo-target="panel"]');
  const group = page.locator('#derived [data-demo-target="group"]');
  await expect(panel).toHaveCSS('display','flex'); // Bootstrap's .card
  await expect(panel).toHaveCSS('border-top-left-radius','19px');
  await expect(group).toHaveCSS('border-top-left-radius','6px');

  await page.locator('#offset').fill('8');
  await expect(panel).toHaveCSS('border-top-left-radius','19px');
  await page.locator('#mode').selectOption('geometry');
  await expect(panel).toHaveCSS('border-top-left-radius','11px 19px');
  await expect(panel).toHaveCSS('border-top-right-radius','19px');
  await expect(group).toHaveCSS('border-top-left-radius','0px');
  await expect(fixed).toHaveCSS('border-top-left-radius','36px');

  await page.locator('#mode').selectOption('padding');
  await expect(panel).toHaveCSS('border-top-left-radius','19px');
  await expect(group).toHaveCSS('border-top-left-radius','6px');
  await page.locator('#derived').getByRole('checkbox',{name:'Product updates'}).uncheck();
  await expect(panel).toHaveCSS('border-top-left-radius','19px');
  await page.setViewportSize({width:390,height:844});
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  await expect(panel).toHaveCSS('border-top-left-radius','19px');
});
