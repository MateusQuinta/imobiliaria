import {test,expect} from './fixtures'
import {mockSupabase,essentials} from './mockSupabase'

for(const width of [1280,390]){
  for(const mode of ['Kanban','Lista']){
    test(`ficha do CRM funciona por teclado em ${mode} com ${width}px`,async({page})=>{
      await page.setViewportSize({width,height:800})
      const backend=await mockSupabase(page,{profile:{role:'admin',status:'active'}})
      await page.goto('/admin/leads');await essentials(page)
      await expect(page.getByRole('heading',{name:'Contato de teste',exact:true})).toBeVisible()
      if(mode==='Lista')await page.getByRole('button',{name:'Lista',exact:true}).click()
      const opener=page.getByRole('button',{name:'Contato de teste',exact:true})
      await expect(opener).toHaveCount(1)
      // Percorre a ordem real de Tab; não força foco com JavaScript.
      for(let step=0;step<50&&!await opener.evaluate(element=>element===document.activeElement);step++)await page.keyboard.press('Tab')
      await expect(opener).toBeFocused()
      const size=await opener.boundingBox()
      expect(size.height).toBeGreaterThanOrEqual(44)
      for(const key of ['Enter','Space']){
        await page.keyboard.press(key)
        const dialog=page.getByRole('dialog',{name:'Ficha do lead',exact:true})
        await expect(dialog).toBeVisible()
        await expect(dialog.getByRole('heading',{name:'Contato de teste',exact:true})).toBeVisible()
        await page.keyboard.press('Escape')
        await expect(dialog).toHaveCount(0)
        await expect(opener).toBeFocused()
      }
      expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth)).toBe(true)
      expect(backend.requests.filter(request=>request.method!=='GET'&&request.path.startsWith('/rest/')&&request.path!=='/rest/v1/rpc/public_agency_info')).toHaveLength(0)
      await page.screenshot({path:test.info().outputPath('crm-keyboard.png'),fullPage:true})
    })
  }
}
