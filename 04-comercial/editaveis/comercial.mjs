import {html,page,logo,arrow,background,texture,stack,qr,screen,link,count,demos,contact,phone,short,url,git,address} from './marca.mjs'

const slide=(n,cls,section,body)=>page(`deck ${cls}`,`
<header>${logo(cls.includes('paper'))}<div class="flow">${section}<em> / ${count(n)}</em></div></header>
${body}`,800,1000)
const foot=(left,right)=>`<footer><span>${left}</span><a class="flow" href="${url}">${right} ${arrow}</a></footer>`
const rule=(i,t,p)=>`<div class="rule"><div class="idx">${count(i)}</div><div><h3>${t}</h3><p>${p}</p></div></div>`
const model=(n,label,cls,title,rows,footer)=>slide(n,cls+' rules',label,`${texture}<h2 class="topic">${title}</h2>
${rows.map(([t,p],i)=>rule(i+1,t,p)).join('\n')}
${foot(footer,'Abrir portfólio')}`)
const cover=slide(1,'opening','Portfólio',`
${background}
<h1>Sistemas feitos<br><em>para a sua rotina.</em></h1>
<p>Da venda no balcão à baixa no estoque, veja como uma ação conecta duas equipes.</p>
<div class="axis"><em>05</em><br>demonstrações<i></i></div>
${stack('capa')}
${foot('Ananindeua • PA','Testar os sistemas')}`)
const team=slide(2,'team','Equipe',`
${background}
<h2 class="intro">Do Pará para empresas <em>de todo o Brasil.</em></h2>
${rule(1,'Rosano Silva de Souza','Programa há mais de dez anos. Você fala diretamente com ele sobre o que sua equipe precisa resolver.')}
${rule(2,'Uma dupla em Ananindeua','A esposa de Rosano é formada em Engenharia de Software e integra a equipe da 4D Tech. O atendimento é online em todo o país.')}
<a class="flow teamLink" href="${git}">Rosano no GitHub desde 2017 ${arrow}</a>
${stack('equipe')}
${foot('4D Tech - Sistemas','Conhecer a equipe')}`)
const demo=(d,i)=>slide(i+3,'demo paper',d.name,`
<h2>${d.title}</h2>
<p class="task">${d.action}</p>
<figure>${screen(d)}</figure>
<div class="tap cta"><div><span class="label">${arrow} O que muda</span>
<p>${d.effect}</p>
<a class="flow button" href="${link(d.slug)}">Abrir demonstração ${arrow}</a>
<small>Simulação com dados fictícios</small></div>
${qr(d.slug)}</div>`)
const services=model(8,'Serviços','', 'O que podemos <em>integrar</em>',[
 ['Sistemas web e aplicativos Android','Ligue o trabalho de quem está na rua ao painel da equipe que acompanha cada visita.'],
 ['Vendas e financeiro','Conecte pedidos, estoque e contas a receber para conferir o que foi vendido e o que ainda falta pagar.'],
 ['WhatsApp e automações','Defina quando enviar um lembrete autorizado e qual evento deve cancelar o aviso.'],
 ['Painéis, alertas e IA','Escolha os indicadores da rotina e avalie onde a IA pode ajudar com revisão da equipe.']
],'Projetos sob medida')
const process=model(9,'Como trabalhamos','paper','Do problema <em>ao uso diário</em>',[
 ['Conte um caso recente','Em que etapa a equipe perdeu tempo? Quem precisou conferir ou digitar algo de novo?'],
 ['Definimos o escopo','Combinamos os perfis, as integrações necessárias e o resultado esperado antes do orçamento.'],
 ['Você testa o fluxo','Sua equipe experimenta as telas com exemplos e confere se cada ação tem o efeito certo.'],
 ['Planejamos a entrada em uso','Alinhamos acesso, implantação e treinamento de acordo com o projeto.']
],'Da ideia à implantação')
const close=slide(10,'closing','Contato',`
${background}
<h1>O que sua equipe<br><em>faz duas vezes?</em></h1>
<p>Conte um exemplo ao Rosano. Quem começa a tarefa e quem precisa conferir o resultado?</p>
<div class="tap">${qr('contato')}<div>
<div class="overline">WhatsApp comercial</div>
<a class="tel" href="${contact}">${phone}</a><br>
<a class="flow web" href="${url}">${short} ${arrow}</a></div></div>
<p class="address"><b>4D Tech - Sistemas</b><br>${address}</p>
${foot('Atendimento online','Abrir portfólio')}`)
export const deck=html('Sistemas sob medida','comercial',[cover,team,...demos.map(demo),services,process,close].join('\n'),'800px 1000px')

const card=(cls,body)=>page(`card ${cls}`,body,363,212)
const front=card('front',`${background}<header>${logo()}</header>
<h1>Sistemas<br><em>sob medida.</em></h1>
<div class="frontWeb">${short}</div>${stack('cartao')}`)
const back=card('paper',`<div class="stripe"></div>${logo(true)}
<h2>Rosano Silva de Souza</h2><p>Desenvolvimento de sistemas<br>Ananindeua, PA • Atendimento online</p>
<div class="backLinks"><a href="${contact}" class="tel">${phone}</a><span><a href="${url}">${short}</a></span></div>
${qr('contato')}<span class="overline">WhatsApp</span>`)
export const cardHtml=html('Cartão de visita','comercial',front+'\n'+back,'96mm 56mm')

export const signatureText=`Rosano Silva de Souza
4D Tech - Sistemas
Desenvolvimento de sistemas sob medida
Ananindeua, PA • Atendimento online em todo o Brasil

WhatsApp comercial  ${phone}
${contact}
Portfólio  ${url}
`
export const signature=`<!doctype html>
<html lang="pt-BR">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Rosano Silva de Souza | 4D Tech - Sistemas</title></head>
<body style="margin:0;padding:10px;background:#fff">
<table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%" style="max-width:420px;font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:22px;background:#fff;color:#08152b">
<tr><td style="padding:0 0 13px;border-bottom:3px solid #2656f6">
<a href="${url}"><img width="144" alt="4D Tech - Sistemas" src="marca.png" style="display:block;border:0;width:144px;height:auto"></a>
</td></tr>
<tr><td style="padding:14px 0 0;font-size:20px;line-height:27px"><strong>Rosano Silva de Souza</strong></td></tr>
<tr><td><strong>4D Tech - Sistemas</strong></td></tr>
<tr><td style="color:#2e456b">Sistemas sob medida<br>Ananindeua, PA • Atendimento online</td></tr>
<tr><td style="padding:12px 0 4px">WhatsApp <a href="${contact}" style="font-weight:bold;color:#1741bf;text-decoration:underline;white-space:nowrap">${phone}</a></td></tr>
<tr><td>Portfólio <a href="${url}" style="font-weight:bold;color:#1741bf;text-decoration:underline">${short}</a></td></tr>
</table>
</body></html>
`
