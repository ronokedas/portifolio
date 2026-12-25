import {html,page,logo,arrow,texture,background,stack,icon,symbol,screen,count,demos,phone,short,link,url} from '../../04-comercial/editaveis/marca.mjs'

export const pieces=[]
export const copy={}
function add(path,cls,body,alt,width=1080,height=1350){
 pieces.push({path,width,height,alt,markup:page(cls,body,width,height,`data-png="${path}.png"`)})
}
const intro=(label,title,body)=>`<div class="copy"><div class="overline">${label}</div><h1>${title}</h1>${body?`<p class="intro">${body}</p>`:''}</div>`
const bands=(text)=>`<div class="motif">${text}</div>`
const art=(id,kind)=>kind==='stack'?stack(id):kind?`<div class="ornament">${icon(kind)}</div>`:''
const info=(label,title,text,kind,motif,color='')=>({label,title,text,kind,motif,color})
const contact=(title,body)=>({...info('WhatsApp comercial',title,body,'stack','','request')})
const plain=s=>s.replaceAll(/<br\s*\/?>/g,' ').replaceAll(/<[^>]*>/g,'').replaceAll(/\s+/g,' ').trim()
function carousel(folder,caption,cards){
 const dir='instagram/'+folder
 const toPost=folder.includes('pendente')?'**Aguardar a liberação do teste real.** O carrossel de contato direto é a alternativa de uso imediato.\n\n':''
 copy[dir+'/legenda-e-alternativas.md']=`# ${plain(cards[0].title)}\n\n${toPost}## Legenda\n\n${caption}\n\n## Texto alternativo por arquivo\n\n`
 cards.forEach(({label,title,text,kind,motif,color,d},i)=>{
  const last=i===cards.length-1, step=count(i+1),path=dir+'/'+step
  const artId=folder+step
  const panel=d?`<figure>${screen(d)}</figure><div class="result">${arrow}<p>${d.short}</p></div>`:
    color==='request'?`<div class="contact"><div class="overline">Fale com Rosano</div><span class="whats">${phone} ${arrow}</span></div>`:
    motif?(kind==='stack'?`<div class="aside">${motif}</div>`:bands(motif)):''
  const bar=folder.includes('pendente')?'Teste automático pendente':d?'Simulação com dados fictícios':short
  const next=last?'4D Tech - Sistemas':`Deslize ${arrow}`
  const alt=plain([label+'.',title,text,d?`Tela de ${d.name} com dados fictícios. ${d.short}`:motif,color==='request'?'Fale com Rosano pelo WhatsApp '+phone+'.':'',bar].filter(Boolean).join(' '))
  add(path,'social '+color,`
${d?texture:background}
<header>${logo(color.includes('paper'))}<span class="serial">${step} <em>/ ${count(cards.length)}</em></span></header>
${intro(label,title,text)}
${art(artId,kind)}${panel}
<footer><span>${bar}</span><span class="flow">${next}</span></footer>`,alt)
  copy[dir+'/legenda-e-alternativas.md']+=`- **${step}.png** — ${alt}\n`
 })
}
carousel('01-equipe',
 `Quem vai ouvir a sua ideia? Rosano Silva de Souza programa há mais de dez anos e trabalha com a esposa, formada em Engenharia de Software. A 4D Tech atende online em todo o Brasil, a partir de Ananindeua, no Pará.\n\nPara começar, conte uma tarefa que alguém precisa conferir à mão. Em qual etapa o trabalho costuma parar? Fale com o Rosano no WhatsApp ${phone}.`,[
  info('Conheça a 4D Tech','Quem cria <br><em>seu sistema?</em>','Uma dupla em Ananindeua, no Pará, que atende empresas em todo o Brasil.','stack','Pará<br>Brasil'),
  info('Desenvolvimento','Você fala com <br><em>o Rosano.</em>','Rosano Silva de Souza programa há mais de dez anos. Ele quer saber onde sua equipe perde tempo e o que acontece depois.','contato','Atendimento<br>online','paper'),
  info('Equipe','Um projeto <br><em>em dupla.</em>','A esposa de Rosano é formada em Engenharia de Software e faz parte da equipe da 4D Tech.','equipe','Ananindeua<br>Pará','blue'),
  info('Primeira conversa','Traga um caso <br><em>do seu dia.</em>','Por exemplo, o cliente já pagou e ainda recebe um lembrete. Quem registra o pagamento? Como o atendimento fica sabendo?','processo','Do pagamento<br>ao atendimento','paper'),
  contact('O que se repete <br><em>na sua rotina?</em>','Conte como você faz hoje e qual etapa quer mudar. Pode começar com uma mensagem curta.')
 ])
carousel('02-demonstracoes',
 `Quem atualiza o estoque quando sai uma venda? E quem tira o lembrete da fila quando o cliente paga?\n\nAbra uma das cinco demonstrações em ${short}. Escolha uma tarefa, faça a alteração e confira o resultado com outro perfil. Os dados são fictícios e o Pix é simulado. Você pode experimentar sem informar seu telefone.\n\nPara adaptar o fluxo à sua empresa, fale com Rosano pelo WhatsApp ${phone}.`,[
  info('Sistemas sob medida','Sua equipe digita <br><em>tudo duas vezes?</em>','Experimente cinco tarefas e veja o que muda para quem recebe a informação.','stack','05 demos<br>para testar','',''),
  ...demos.map(d=>({label:d.name,title:d.title,text:d.action,color:'product paper',d})),
  contact('Qual tarefa <br><em>é a sua?</em>',`Escolha uma demonstração em <b>${short}</b>. Teste sem cadastro e conte o que mudaria para a sua equipe.`)
 ])
carousel('03-whatsapp-pendente',
 `O teste automático de WhatsApp ainda está pendente. Quando estiver disponível, você poderá autorizar uma única mensagem de exemplo no seu próprio celular. Confira como reconhecer o teste e impedir novos envios. O pedido de teste não autoriza marketing.\n\nEnquanto isso, fale diretamente com Rosano pelo WhatsApp ${phone}.`,[
  info('WhatsApp • Teste pendente','Como vai ser <br><em>o teste?</em>','Uma mensagem de exemplo, no seu próprio WhatsApp, com a sua autorização.','contato','Em preparação'),
  info('Como solicitar','Use o seu <br><em>próprio número.</em>','Quando o teste estiver disponível no portfólio, informe seu celular com DDD. Leia o aviso de privacidade e autorize uma única mensagem.','autorizar','O nome<br>é opcional','paper'),
  info('Como reconhecer','Confira a <br><em>primeira linha.</em>','Ela dirá “4D Tech - Sistemas”. A mensagem explicará o motivo do teste e mostrará um exemplo de automação.','contato','Não compartilhe<br>senhas ou códigos','blue'),
  info('Como interromper','Prefere parar <br><em>os testes?</em>','Use a opção de parar na própria mensagem. Você também pode pedir o bloqueio de novos testes pelo WhatsApp comercial.','parar',phone,'paper'),
  contact('Quer conversar <br><em>agora?</em>','O envio automático ainda está pendente. Para falar sobre um sistema, chame Rosano diretamente no WhatsApp.')
 ])
carousel('03-whatsapp-contato-direto',
 `Tem uma tarefa que sempre precisa voltar para conferência? Mande uma mensagem para o WhatsApp comercial da 4D Tech em ${phone}. Diga qual é a tarefa, quem recebe o resultado e o que precisa mudar. Evite dados de clientes, documentos ou senhas.`,[
  info('Contato direto','Como explicar <br><em>a sua ideia?</em>','Comece pelo que aconteceu na última vez em que sua equipe precisou refazer uma tarefa.','contato','WhatsApp<br>comercial'),
  info('Exemplo de mensagem','“O pedido chega <br><em>pelo celular.</em>','Depois, alguém precisa copiar cada item para a planilha do estoque. Como podemos fazer os dois registros de uma vez?”','processo','Use um exemplo<br>sem dados pessoais','paper'),
  contact('Pode mandar <br><em>do seu jeito.</em>','Conte a situação em poucas linhas. Deixe de fora senhas, documentos e dados de clientes.')
 ])
function template(name,cls,h,title,body,motif){
 add('instagram/modelos/'+name,'social '+cls,`${background}<header>${logo()}</header>
 ${intro('Cobrança recorrente',title,body)}${stack(name)}${bands(motif)}
 <footer><span>${short}</span><span class="flow">Testar a demo ${arrow}</span></footer>`,
 plain(`${title} ${body} ${motif}. Teste em ${short}.`),1080,h)
}
template('post-quadrado','post',1080,'Já pagou? <br><em>Avise a equipe.</em>','Na demonstração, registre o pagamento e veja o lembrete sair da fila.','Simulação<br>com dados fictícios')
template('story','story',1920,'O cliente <br><em>já pagou?</em>','Registre o pagamento de exemplo. O saldo da fatura vai a zero e o lembrete sai da fila.','Simulação<br>com dados fictícios')
for(const [name,w] of [['instagram/perfil',1080],['capas/whatsapp-business/perfil',640],['capas/linkedin/avatar-empresa',400],['capas/facebook/avatar-pagina',640],['capas/youtube/avatar',800]]){
 add(name,'avatar',texture+symbol.replace('simbolo.svg','simbolo-claro.svg'),'Monograma 4D em branco e ciano sobre azul profundo.',w,w)
}
for(const [key,name] of Object.entries({demos:'Demonstrações',equipe:'Equipe',processo:'Processo',duvidas:'Dúvidas',contato:'Contato'})){
 add('instagram/destaques/'+key,'highlight',`${background}<div class="badge">${icon(key)}</div>`,`Capa de destaque de ${name}.`,1080,1920)
}
const banners=[
 ['facebook','pagina',851,315],['facebook','perfil',1640,624],
 ['linkedin','empresa',1512,256],['linkedin','perfil',1584,396],['youtube','canal',2560,1440]
]
for(const [platform,kind,w,h] of banners){
 add(`capas/${platform}/${kind}`,`banner ${platform}`,`${background}<div class="slash"></div>${stack(platform+kind)}
 <div class="brand" style="${platform==='facebook'&&kind==='perfil'?'font-size:68px;':''}">${logo()}<h1>Sistemas<br><em>sob medida.</em></h1></div>`,'4D Tech - Sistemas. Sistemas sob medida.',w,h)
}
const catalog='capas/whatsapp-business/catalogo'
copy[catalog+'/descricoes.md']='# Catálogo de serviços sob medida\n\nUse cada imagem com o respectivo texto. As telas são exemplos com dados fictícios. Combine escopo e orçamento com a empresa.\n'
for(const d of demos){
 add(catalog+'/'+d.slug,'catalog',`${background}<div class="screen">${screen(d)}</div>`,`Exemplo de ${d.name} com dados fictícios. ${d.task}`,1024,1024)
 copy[catalog+'/descricoes.md']+=`\n## ${d.name}\n\n${d.caption} Demonstração com dados fictícios.\n\n[Experimentar](${link(d.slug)}) • Imagem ${d.slug}.png\n`
}
export const social=html('Materiais para redes sociais','redes',pieces.map(p=>p.markup).join('\n'))
