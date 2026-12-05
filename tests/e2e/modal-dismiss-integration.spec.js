import {test,expect} from './fixtures'
import {mockSupabase,essentials} from './mockSupabase'

for(const action of ['padding','drag']){
  test('rascunho do modal sobrevive a interação interna '+action,async({page})=>{
    await mockSupabase(page,{profile:{role:'admin',status:'active'}})
    await page.goto('/admin/commissions');await essentials(page)
    const open=page.getByRole('button',{name:'Novo lançamento',exact:true})
    await open.click()
    const dialog=page.getByRole('dialog',{name:'Lançamento de comissão',exact:true})
    const title=dialog.getByLabel('Identificação do imóvel',{exact:true})
    await title.fill('Rascunho fictício deve permanecer')
    if(action==='padding')await dialog.click({position:{x:3,y:3}})
    else{
      const bounds=await title.boundingBox()
      await page.mouse.move(bounds.x+5,bounds.y+bounds.height/2)
      await page.mouse.down();await page.mouse.move(2,2);await page.mouse.up()
    }
    await expect(dialog).toBeVisible()
    await expect(title).toHaveValue('Rascunho fictício deve permanecer')
    if(action==='padding'){
      await page.keyboard.press('Escape')
      await expect(dialog).toHaveCount(0)
      await expect(open).toBeFocused()
      await open.click()
    }
    // Um clique iniciado no fundo externo continua fechando o diálogo.
    await page.mouse.click(2,2)
    await expect(dialog).toHaveCount(0)
    await expect(open).toBeFocused()
  })
}
