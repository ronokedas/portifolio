import { fileURLToPath,pathToFileURL } from 'node:url'
import { dirname,resolve } from 'node:path'
import { copyFileSync,existsSync,mkdirSync,writeFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { chromium } from '../../01-site/node_modules/playwright/index.mjs'
import { pieces,copy,social } from '../../03-redes-sociais/editaveis/redes.mjs'
import { cardHtml,deck,signature,signatureText } from './comercial.mjs'
import { demos,count,contact,url } from './marca.mjs'

const root=fileURLToPath(new URL('../../',import.meta.url))
const IG='03-redes-sociais', BIZ='04-comercial', TEMP=BIZ+'/.local'
const isDraft=process.argv.includes('--previa')
const manual=process.argv.includes('--exportar')
const file=p=>resolve(root,p)
const output=p=>isDraft?TEMP+'/previa/'+p:p
const dest=p=>{mkdirSync(dirname(file(p)),{recursive:true});return file(p)}
const save=(p,data)=>writeFileSync(dest(p),data)
const writeSource=(p,data)=>{if(!manual)save(p,data)}
const missing=demos.filter(d=>!existsSync(file(`05-mockups-e-imagens/telas/${d.slug}.png`)))
if(!isDraft && missing.length)throw Error('Faltam capturas de '+missing.map(d=>d.slug).join(', ')+'. Use --previa apenas para conferir a composição.')
const signatureFile=BIZ+'/assinatura-email/assinatura.html'
writeSource(BIZ+'/editaveis/apresentacao.html',deck)
writeSource(BIZ+'/editaveis/cartao.html',cardHtml)
writeSource(IG+'/editaveis/redes.html',social)
writeSource(signatureFile,signature)
writeSource(BIZ+'/assinatura-email/assinatura.txt',signatureText)
if(!manual)copyFileSync(file('02-identidade-visual/logo/horizontal-escuro.png'),dest(BIZ+'/assinatura-email/marca.png'))
for(const [path,value] of Object.entries(copy))writeSource(IG+'/'+path,value)
const manifest=pieces.map(({path,width,height,alt})=>({arquivo:path+'.png',largura:width,altura:height,alternativa:alt}))
writeSource(IG+'/manifesto.json',JSON.stringify({versao:'1.0',formato:'PNG RGB',fonte:'editaveis/redes.html',licenca:'Ver README.md',pecas:manifest},null,2)+'\n')
const browser=await chromium.launch({headless:true})
const evidence=[]
const errors=[]
async function open(source,w,h,dpr=1){
 const p=await browser.newPage({viewport:{width:w,height:h},deviceScaleFactor:dpr})
 await p.goto(pathToFileURL(file(source)).href)
 if(isDraft)await p.evaluate(()=>{
  for(const image of document.querySelectorAll('img.screenshot'))if(!image.naturalWidth){
   image.src='data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="1366" height="768"><rect width="100%" height="100%" fill="#cddcf7"/><text x="50%" y="50%" text-anchor="middle" font-family="Arial" font-size="48" fill="#08152b">Prévia interna • captura pendente</text></svg>')
  }
 })
 const check=await p.evaluate(async()=>{
  await Promise.all(Array.from(document.images,img=>img.decode()))
  await document.fonts.ready
  const broken=[...document.fonts].filter(f=>f.status==='error').map(f=>f.family)
  const issues=[]
  for(const [idx,s] of [...document.querySelectorAll('.page')].entries()){
   const r=s.getBoundingClientRect(), at=`${s.dataset.png||idx+1}`
   for(const e of s.querySelectorAll('h1,h2,h3,p,.tap,.button,.logo,.contact,.backLinks,.label,.brand,.symbol,footer,header,.qr,.overline,.motif,.art + .aside,.address')){
    const q=e.getBoundingClientRect()
    if(q.right>r.right+1||q.left<r.left-1||q.top<r.top-1||q.bottom>r.bottom+1||e.scrollWidth>e.clientWidth+2 && e.clientWidth)
       issues.push([at,e.className||e.tagName,'excede margens',e.textContent.slice(0,70)])
   }
   const phone=s.querySelector('.whats')
   if(phone && phone.getBoundingClientRect().height>130)issues.push([at,'telefone em mais de uma linha'])
   for(const [a,b] of [['.copy','.motif'],['.copy','.contact'],['.copy','.aside'],['.copy','.ornament'],['.copy','figure'],['figure','.result'],['.task','figure'],['figure','.tap'],['.rule:last-of-type','footer'],['.rule:nth-last-of-type(2)','.teamLink'],['.intro + .rule + .rule','.teamLink'],['.contact','footer'],['.tap','.address'],['.address','footer']]){
    const x=s.querySelector(a)?.getBoundingClientRect(),y=s.querySelector(b)?.getBoundingClientRect()
    if(x&&y&&x.bottom>y.top)issues.push([at,a,b,'sobreposição',Math.round(x.bottom-y.top)])
   }
  }
  return {broken,issues}
 })
 if(check.broken.length)throw Error('Fontes ausentes '+check.broken)
 errors.push(...check.issues.map(i=>[source,...i]))
 return p
}
const png=async(el,path)=>el.screenshot({path:dest(output(path)),animations:'disabled'})
async function renderPDF(name,w,h,scale=1){
 const p=await open(BIZ+'/editaveis/'+name+'.html',w,h,scale)
 await p.pdf({path:dest(TEMP+'/'+name+'.pdf'),printBackground:true,preferCSSPageSize:true,tagged:true})
 const slides=p.locator('.page')
 if(name==='cartao')for(let i=0;i<2;i++){
  const bounds=await slides.nth(i).boundingBox()
  const pad=11
  const face=i===0?'frente':'verso'
  const path=BIZ+'/cartao-de-visita/'+face+'.png'
  await p.screenshot({path:dest(output(path)),clip:{x:Math.round(bounds.x)+pad,y:Math.round(bounds.y)+pad,width:342,height:190}})
  evidence.push([path,'Cartão • '+face])
 }
 await p.close()
}
async function renderSocial(){
 const p=await open(IG+'/editaveis/redes.html',2560,1920)
 await p.addStyleTag({content:'.page{margin-left:0}'})
 const nodes=p.locator('section.page')
 if(await nodes.count()!==pieces.length)throw Error('Quantidade de peças inesperada')
 for(const [i,{path,width,height}] of pieces.entries()){
  const node=nodes.nth(i)
  if(await node.getAttribute('data-png')!==path+'.png')throw Error('Sequência diferente do manifesto em '+path)
  const bounds=await node.boundingBox()
  if(bounds.width!==width||bounds.height!==height)throw Error('Dimensão diferente do manifesto em '+path)
  const out=IG+'/'+path+'.png'
  await png(node,out)
  const label=path.split('/').slice(-2).join(' • ')
  evidence.push([out,label])
 }
 await p.close()
}
async function renderEmail(){
 const p=await open(signatureFile,320,600)
 if(await p.evaluate(()=>document.documentElement.scrollWidth>320))throw Error('Assinatura excede 320 px')
 if(await p.locator('a').evaluateAll(a=>a.map(l=>l.href).join(' '))!==[url,contact,url].join(' '))throw Error('Links inesperados na assinatura')
 const path=BIZ+'/assinatura-email/previa.png'
 await png(p.locator('table'),path)
 evidence.push([path,'Assinatura digital'])
 await p.locator('img').evaluateAll(images=>images.forEach(img=>img.remove()))
 if(await p.evaluate(()=>document.documentElement.scrollWidth>320||!document.body.innerText.includes('4D Tech')))throw Error('Assinatura incompleta sem imagem')
 await p.close()
}
async function board(path,items,cols,rowH,heading){
 const body=items.map(([img,caption])=>`<figure><img src="${pathToFileURL(file(img.startsWith(TEMP)?img:output(img))).href}"><figcaption>${caption}</figcaption></figure>`).join('\n')
 const doc=`<!doctype html><html lang="pt-BR"><meta charset="utf-8"><style>*{box-sizing:border-box}body{margin:0;padding:36px 42px;background:#ecf0f8;color:#08152b;font:600 18px/1.3 Arial}h1{font-size:33px;letter-spacing:-1px;margin:0 0 30px}b{color:#2656f6}main{display:grid;grid-template-columns:repeat(${cols},minmax(0,1fr));gap:28px}figure{margin:0;padding:0}img{width:100%;height:${rowH}px;object-fit:contain;display:block;object-position:center center}figcaption{font-size:15px;text-align:center;margin-top:10px}</style><h1><b>4D TECH</b>　/　${heading}</h1><main>${body}</main></html>`
 save(TEMP+'/prancha.html',doc)
 const p=await open(TEMP+'/prancha.html',cols===5?1740:1560,700)
 await p.screenshot({path:dest(output(path)),fullPage:true})
 await p.close()
}
try{
 await renderPDF('apresentacao',800,1000)
 await renderPDF('cartao',370,510,5)
 await renderEmail()
 await renderSocial()
 if(errors.length){console.error('Revisar limites',errors);if(!isDraft)throw Error('Verificação de limites não passou')}
 execFileSync(process.env.PYTHON||'python',[file(BIZ+'/editaveis/verificar.py'),'--preparar',...(isDraft?['--previa']:[])],{stdio:'inherit'})
 const pdfPages=Array.from({length:10},(_,i)=>[TEMP+'/pagina-'+count(i+1)+'.png','Apresentação • '+count(i+1)])
 await board(BIZ+'/prancha.png',[...pdfPages,...evidence.slice(0,3)],5,382,'Apresentação, cartão e assinatura')
 await board(IG+'/prancha.png',evidence.slice(3),5,361,'Instagram, capas e catálogo')
 console.log(`${pieces.length} imagens de redes sociais, cartão, assinatura e apresentação gerados${isDraft?' em '+TEMP+'/previa':''}.`)
}finally{
 await browser.close()
}
