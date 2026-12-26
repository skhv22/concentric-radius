import {expect,test} from '@playwright/test';
test('React hydration and Strict Mode attach and clean up without mismatch',async({page})=>{
  await page.goto('/tests/browser/react.html');
  await expect(page.getByRole('button',{name:'Save'})).toHaveCSS('border-top-left-radius','16px');
  await expect(page.locator('body')).not.toHaveAttribute('data-hydration-error');
  await page.getByRole('button',{name:'Unmount'}).click();
  await expect(page.getByRole('button',{name:'Save'})).toHaveCount(0);
});
