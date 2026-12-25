import {url,git,whatsapp,address} from '../../01-site/src/content/brand.ts'
export {url,git,address}
import {products} from '../../01-site/src/content/products.ts'
import codes from '../../02-identidade-visual/qr-codes/destinos.json' with {type:'json'}
export const contact=codes.contato
if(new URL(contact).pathname!==new URL(whatsapp()).pathname||codes.portifolio!==url) throw Error('Contatos divergentes')
export const phone=new URL(contact).pathname.slice(3).replace(/^(\d{2})(\d{5})(\d{4})$/,'($1) $2-$3')
export const short=url.slice('https://'.length)
export const pathLogo='../../02-identidade-visual/logo/'
export const logo=(paper=false)=>`<img class="logo" alt="4D Tech - Sistemas" src="${pathLogo}horizontal-${paper?'escuro':'claro'}.svg">`
export const symbol=`<img class="symbol" alt="4D" src="${pathLogo}simbolo.svg">`
export const texture='<div class="texture"></div>'
export const background=texture+'<div class="beam"></div>'
export const arrow=`<svg aria-hidden="true" viewBox="0 0 42 32" fill="none" stroke="currentColor" stroke-width="4"><path d="M0 16H38M23 1l15 15-15 15"/></svg>`
export const count=n=>String(n).padStart(2,'0')
export const link=(slug)=>slug==='contato'?contact:slug==='portifolio'?url:`${url}/demos/${slug}`
export const qr=slug=>`<a class="qr" href="${link(slug)}"><img alt="QR para ${slug==='portifolio'?'o portfólio':slug==='contato'?'o WhatsApp comercial':'a demonstração'}" src="../../02-identidade-visual/qr-codes/${slug}.png"></a>`
export const screen=({slug,name})=>`<img class="screenshot" src="../../05-mockups-e-imagens/telas/${slug}.png" alt="Tela de ${name} com dados fictícios">`
export const page=(cls,body,w=1080,h=1350,attrs='')=>`<section class="page ${cls}" style="--w:${w}px;--h:${h}px" ${attrs}>\n${body}\n</section>`
export function html(title,css,body,size='auto'){
 return `<!doctype html>
<html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${title} | 4D Tech - Sistemas</title>
<link rel="stylesheet" href="../../04-comercial/editaveis/marca.css">
<link rel="stylesheet" href="${css}.css">
<style>@page{size:${size};margin:0}</style></head>
<body>
${body}
</body></html>\n`
}

// Quatro lâminas vistas em perspectiva. O traçado segue a abertura do monograma.
export function stack(id,style=''){
 return `<svg class="art" style="${style}" viewBox="0 0 800 600" aria-hidden="true">
 <defs>
 <linearGradient id="a${id}" x1="0" y1="1" x2="1" y2=".2"><stop stop-color="#0820ab"/><stop offset=".54" stop-color="#2656f6"/><stop offset="1" stop-color="#53ddff"/></linearGradient>
 <linearGradient id="b${id}" x1=".9" y1="0" x2=".2" y2=".8"><stop stop-color="#53ddff"/><stop offset=".6" stop-color="#2656f6"/><stop offset="1" stop-color="#0c36b5"/></linearGradient>
 <linearGradient id="c${id}" x1="0" y1=".4" x2="1" y2=".6"><stop stop-color="#08152b"/><stop offset=".55" stop-color="#1638bc"/><stop offset=".55" stop-color="#0b2a70"/><stop offset="1" stop-color="#1857d4"/></linearGradient>
 </defs>
 <g stroke="#53ddff" stroke-width="1.2" opacity=".6" fill="none">
 <path d="M6 280L399 83 794 280 399 478Z M400 10V589M55 33L744 377M28 59L717 403M55 367L744 22 M31 402L744 46"/>
 <path d="M52 437L402 262 752 437 402 589Z" stroke-dasharray="4 6"/>
 </g>
 ${[3,2,1,0].map(i=>`<g transform="translate(0 ${i*76})" stroke="#8becff" stroke-width="1.2" stroke-linejoin="round">
 <path d="M106 178L365 49 692 162V182L408 324H363L106 196Z" fill="url(#c${id})"/>
 <path d="M106 178L105 160 389 18H433L692 146V162L407 305H363Z" fill="url(#${i%2?'a':'b'}${id})"/>
 <path fill="none" opacity=".8" d="M107 160L363 288H407L691 146 M363 289V321 M407 289V321"/>
 <path fill="#53ddff" stroke="none" d="M126 179l44 22v6l-44-22z M177 205l9 4v6l-9-4z"/>
 </g>`).join('')}
 <g transform="matrix(1 .5 -1 .5 404 153)" stroke="#adf3ff" fill="none">
 ${Array.from({length:10},(_,i)=>`<rect x="${-102-i*4}" y="${-97-i*4}" width="${204+i*8}" height="${194+i*8}" stroke-width="1.25" opacity="${.78-i*.06}" rx="12"/>`).join('')}
 <path d="M-67 4H63M8-50L63 4 8 58" stroke="white" stroke-width="20"/>
 </g>
 <g fill="#53ddff"><circle cx="399" cy="586" r="5"/><circle cx="6" cy="280" r="4"/><circle cx="794" cy="280" r="4"/></g>
 </svg>`
}
const icons={
 demos:'M10 16H90V72H10ZM34 86H66M50 73V86M42 32L64 44 42 56Z',
 equipe:'M50 68L34 84Q23 95 12 84Q1 73 12 62L36 38Q47 27 58 38M50 32L66 16Q77 5 88 16Q99 27 88 38L64 62Q53 73 42 62M36 64L64 36',
 processo:'M13 17H32V36H13ZM68 64H87V83H68ZM32 26H63A13 13 0 0 1 63 52H37A11 11 0 0 0 37 74H68',
 duvidas:'M27 33C27 6 75 4 75 32C75 49 50 48 50 64M50 83V86',
 contato:'M14 18H86V68H44L23 84V68H14ZM29 37H71M29 50H56',
 autorizar:'M50 8L84 22V45Q84 75 50 91Q16 75 16 45V22ZM34 47L46 59 68 36',
 parar:'M31 9H69L91 31V69L69 91H31L9 69V31ZM36 36H64V64H36Z',
}
export const icon=(key)=>`<svg viewBox="0 0 100 100" fill="none" aria-hidden="true" stroke="currentColor" stroke-linejoin="round" stroke-linecap="round" stroke-width="6"><path d="${icons[key]}"/></svg>`
export const demos=[
 {slug:'gestao',title:'Ainda dá para vender?',action:'Venda duas das seis unidades a prazo, por R$ 50 cada.',effect:'Restam quatro. O estoque atinge o mínimo e o financeiro registra R$ 100 a receber.',short:'O estoque cai para quatro. Os R$ 100 entram nas contas a receber.',caption:'Acompanhe a venda desde o caixa até a reposição. Confira alertas de estoque e valores a receber.'},
 {slug:'vistoria',title:'Quem aprovou o laudo?',action:'Aprove uma vistoria com a documentação completa.',effect:'A equipe vê quem aprovou. O cliente consulta o certificado de exemplo pelo QR Code.',short:'A equipe vê quem aprovou. O cliente consulta o certificado pelo QR Code.',caption:'Organize os itens da vistoria, registre a aprovação e dê ao cliente uma forma de conferir o documento.'},
 {slug:'cobranca',title:'O cliente já pagou?',action:'Registre o pagamento da fatura de R$ 480.',effect:'O saldo dessa fatura chega a zero e o lembrete sai da fila antes do envio.',short:'O saldo vai a zero. O lembrete das 15h sai da fila.',caption:'Acompanhe os vencimentos e suspenda lembretes quando o financeiro registrar o pagamento.'},
 {slug:'campo',title:'A visita já terminou?',action:'Conclua uma ordem de serviço com a evidência de exemplo e a assinatura de treino.',effect:'A agenda libera o técnico. O cliente vê o atendimento concluído no histórico.',short:'A agenda libera o técnico e o cliente confere o serviço concluído.',caption:'Distribua os chamados na agenda e acompanhe cada visita até o registro da conclusão.'},
 {slug:'loja',title:'O pedido entrou duas vezes?',action:'Confirme o Pix simulado duas vezes. Nenhum valor é transferido.',effect:'O lojista vê um único pedido, o estoque baixa uma vez e o comprador acompanha a entrega.',short:'O lojista vê um único pedido e o estoque baixa só uma vez.',caption:'Integre pedidos e estoque. Teste o acompanhamento da entrega com um Pix fictício, sem pagamentos reais.'}
].map(demo=>({...demo,...products.find(item=>item.slug===demo.slug)}))
