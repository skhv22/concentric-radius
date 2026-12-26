import {expect,test} from '@playwright/test';
test.beforeEach(async({page})=>{
  await page.goto('/tests/browser/fixture.html');
  await page.evaluate(async()=>{
    // @ts-expect-error browser URL, built by test command
    window.concentric=await import('/dist/index.js');
  });
});
test('contextual radii update, propagate and restore across nested targets',async({page})=>{
  await page.evaluate(()=>{
    document.body.innerHTML='<style>.large{border-radius:40px!important}</style><main style="width:300px;min-height:100px;padding:12px;border:2px solid;border-radius:32px"><section style="padding:4px"><div id="a" data-auto-radius style="padding:3px;border-radius:2px"><div id="b" data-auto-radius style="height:100px"></div></div></section></main>';
    // @ts-expect-error fixture global
    window.controller=window.concentric.startAutoRadius();
  });
  const a=page.locator('#a'),b=page.locator('#b');
  await expect(a).toHaveCSS('border-top-left-radius','18px');
  await expect(b).toHaveCSS('border-top-left-radius','15px');
  await page.locator('main').evaluate(e=>e.classList.add('large'));
  await expect(a).toHaveCSS('border-top-left-radius','26px');
  await expect(b).toHaveCSS('border-top-left-radius','23px');
  await a.evaluate(e=>e.style.borderTopLeftRadius='7px');
  // @ts-expect-error fixture global
  await page.evaluate(()=>window.controller.disconnect());
  await expect(a).toHaveCSS('border-top-left-radius','7px');
  await expect(a).toHaveCSS('border-top-right-radius','2px');
});
test('geometry uses actual edge distances and declines transformed or protruding boxes',async({page})=>{
  await page.evaluate(()=>{
    document.body.innerHTML='<main style="position:relative;width:200px;height:150px;border-radius:40px"><div id="g" data-auto-radius="geometry" style="position:absolute;inset:10px 20px 30px 5px;border-radius:3px"></div><div id="bad" data-auto-radius="geometry" style="width:60px;height:60px;transform:rotate(5deg);border-radius:7px"></div></main>';
    // @ts-expect-error fixture global
    window.controller=window.concentric.startAutoRadius();
  });
  await expect(page.locator('#g')).toHaveCSS('border-top-left-radius','35px 30px');
  await expect(page.locator('#g')).toHaveCSS('border-bottom-right-radius','20px 10px');
  await expect(page.locator('#bad')).toHaveCSS('border-top-left-radius','7px');
  await page.locator('#bad').evaluate(e=>{e.style.transform='none';e.style.marginLeft='-10px';});
  await expect(page.locator('#bad')).toHaveCSS('border-top-left-radius','7px');
  await page.locator('#g').evaluate(e=>e.style.left='15px');
  await expect(page.locator('#g')).toHaveCSS('border-top-left-radius','25px 30px');
});
test('discovery, hidden targets, shadow roots and percentage normalization',async({page})=>{
  await page.evaluate(()=>{
    document.body.innerHTML='<main style="box-sizing:border-box;width:100px;height:100px;border-radius:100%;padding:10px"><div id="hidden" data-auto-radius style="display:none;height:80px;border-radius:3px"></div></main><div id="host"></div>';
    // @ts-expect-error fixture global
    window.controller=window.concentric.startAutoRadius();
    const shadow=document.querySelector('#host')!.attachShadow({mode:'open'});
    shadow.innerHTML='<div style="border-radius:20px;padding:5px"><div id="shadow" data-auto-radius style="height:100px"></div></div>';
    // @ts-expect-error fixture global
    window.concentric.startAutoRadius(shadow);
  });
  await expect(page.locator('#hidden')).toHaveCSS('border-top-left-radius','3px');
  await page.locator('#hidden').evaluate(e=>e.style.display='block');
  await expect(page.locator('#hidden')).toHaveCSS('border-top-left-radius','40px');
  await expect(page.locator('#shadow')).toHaveCSS('border-top-left-radius','15px');
  await page.locator('main').evaluate(e=>e.insertAdjacentHTML('beforeend','<div id="new" data-auto-radius style="height:80px"></div>'));
  await expect(page.locator('#new')).toHaveCSS('border-top-left-radius','40px');
  await page.locator('#new').evaluate(e=>{e.removeAttribute('data-auto-radius');});
  await expect(page.locator('#new')).toHaveCSS('border-top-left-radius','0px');
  await page.locator('#new').evaluate(e=>{
    // @ts-expect-error fixture global
    window.detachManual=window.concentric.attachAutoRadius(e);
  });
  await expect(page.locator('#new')).toHaveCSS('border-top-left-radius','40px');
  await page.locator('#new').evaluate(e=>e.setAttribute('data-auto-radius','off'));
  await expect(page.locator('#new')).toHaveCSS('border-top-left-radius','0px');
  await page.locator('#new').evaluate(e=>e.removeAttribute('data-auto-radius'));
  await expect(page.locator('#new')).toHaveCSS('border-top-left-radius','40px');
  // @ts-expect-error fixture global
  await page.evaluate(()=>window.detachManual());
  await expect(page.locator('#new')).toHaveCSS('border-top-left-radius','0px');
});
