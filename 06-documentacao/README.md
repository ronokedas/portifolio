# Operação do portfólio 4D Tech

O site fica em [www.4dtech.com.br/portifolio](https://www.4dtech.com.br/portifolio). O WhatsApp comercial abre uma mensagem editável. Enviá-la é uma ação do visitante. Com a integração ativa, a primeira tela oferece teste de WhatsApp e simulação de cobrança. Orçamentos novos com autorização v2 solicitam uma confirmação ao visitante. A equipe recebe aviso separado, exceto se o próprio número comercial for o destino. Os orçamentos são registrados independentemente da mensageria.

## Decisões e limites

Usamos Next.js 16, React 19 e TypeScript em uma única aplicação Node 24. As páginas institucionais e as apresentações são servidas pelo mesmo processo que recebe o orçamento. A regra de pagamento da prévia é a da demo de cobrança. As alterações de uma demonstração ficam no navegador, isoladas por aba e sistema. Após 55 minutos sem atividade surge o aviso e aos 60 os dados expiram.

O servidor de produção usa Docker em ARM64 atrás de um proxy Caddy já existente. Um contêiner com SQLite em volume local atende ao baixo número de escritas esperado. O controle de limites, as sessões e os pedidos participam de transações locais. Não use várias réplicas gravando no mesmo arquivo. Se precisar escalar a escrita, migre a persistência e a coordenação de limites para um banco servidor.

A área administrativa fica em acesso privado com senha própria. O proxy público bloqueia o painel e a API administrativa. A verificação de host também ocorre dentro da aplicação. O login fictício de cada demonstração não concede acesso a nenhum registro privado.

## Desenvolvimento e testes

Na pasta `01-site`, use Node.js 24 e npm. Os testes de navegador requerem os binários do Playwright.

```sh
npm ci
npx playwright install chromium firefox webkit
npm run lint
npm run typecheck
npm test
npm audit
npm run build
npm run dev
```

Abra [a versão local](http://localhost:3210/portifolio). Em outro terminal, na mesma pasta, execute `npm run test:e2e`. Para um ambiente local diferente, ajuste `BASE_URL` incluindo o prefixo. A suíte escreve somente em ambiente local. Use um banco descartável e mensageria desativada. O teste de certificado e os formulários contam para os limites do ambiente. Comece com outro banco de testes ao repetir muitas vezes.

Para reproduzir o ambiente otimizado, copie `public` e `.next/static` para `.next/standalone/public` e `.next/standalone/.next/static` depois do build. Defina `HOSTNAME=127.0.0.1` e `PORT=3298` no processo e rode `node .next/standalone/server.js`. Ajuste `BASE_URL` para `http://127.0.0.1:3298/portifolio` e rode os testes. Encerre o processo antes de recompilar. Em Windows, o diretório pode ficar em uso.

- `node scripts/admin-check.mjs` inicia um servidor de teste na porta local 43871, cria um banco descartável com pedido sintético, valida login, CSV, restrição por host e logout, depois encerra o processo. Não mantenha o túnel aberto durante esse teste.
- `node scripts/check.mjs http://127.0.0.1:3298/portifolio` verifica a página nas quatro larguras e atualiza as evidências locais e a cópia dos textos. As capturas de seção ocultam o cabeçalho fixo e o atalho flutuante. A captura da página inicial mantém ambos.
- `npm run brand` regenera marca, fontes e QR Codes. `node scripts/board.mjs` captura o manual. `node scripts/share.mjs` gera banner e imagem de compartilhamento. Para atualizar telas, defina `CAPTURAR_TELAS=1` e execute `npx playwright test e2e/telas.spec.ts --project=chromium`. Depois execute `node scripts/mockups.mjs` e siga o [manual comercial](../04-comercial/README.md).
- Após mudar a URL, a marca ou os slugs, refaça as imagens e os PDFs e decodifique os QR Codes de novo. As imagens de visitantes e os registros de clientes nunca entram nos materiais.

## Configuração

`.env.example` registra somente nomes e padrões inofensivos. No servidor, forneça um `.env.server` separado e protegido, fora do Git e do contexto de compilação. O Compose lê `PROXY_NETWORK` e `RELEASE` de seu próprio ambiente. A imagem recebe apenas a aplicação.

| Variável | Uso |
| --- | --- |
| `PORTFOLIO_ORIGIN` | Origem pública HTTPS, sem caminho ou barra final. A API confere a origem e o tipo de conteúdo. |
| `PORTFOLIO_DB` | Caminho SQLite no volume gravável exclusivo. Em desenvolvimento, o padrão é `.local/portfolio.sqlite`. |
| `PORTFOLIO_SECRET` | Segredo aleatório com pelo menos 32 caracteres, preservado com o banco. Uma impressão de controle impede abrir a base com uma chave diferente. Guardar a cópia da chave separadamente. |
| `ADMIN_PASSWORD` | Senha exclusiva e aleatória com pelo menos 20 caracteres. Sem configuração segura o painel não abre. A troca invalida as sessões da aplicação. |
| `TRUST_CADDY` | Usar 1 só quando o proxy substituir X-Real-IP. Confiar em cabeçalhos da CDN apenas nas faixas publicadas pela operadora. Revisar as faixas em cada mudança. |
| `WHATSAPP_MODE` | `off` por padrão. O modo de piloto restringe o destinatário. O modo público depende de todas as confirmações. |
| `WHATSAPP_OWNER_TEST` | Use 1 exclusivamente no processo privado de piloto, com autorização do titular. A aplicação pública mantém 0. |
| `WHATSAPP_API_URL` | Endereço privado de um provedor autorizado, exclusivamente no servidor. Nunca usar uma variável pública ou reproduzir o endereço em relatórios. |
| `WHATSAPP_OPERATOR_APPROVED` e `WHATSAPP_PILOT_CONFIRMED` | Exigem autorização do responsável para usar o canal e confirmação humana de recebimento, respectivamente. O aceite do operador não representa certificação da plataforma. O modo público também exige registro de piloto bem-sucedido no mesmo banco. |

O painel permite filtrar pedidos e origem, acompanhar o andamento, revisar falhas e exportar uma seleção. Guarde CSV em local protegido e descarte após o uso. Em produção, acesse somente pelo encaminhamento SSH local autorizado. Consulte a instrução privada no computador do responsável. Encerre a sessão e o túnel ao terminar.

## Mensagens, privacidade e auditoria

1. Validar a modalidade permitida pelo canal, os modelos exigidos e a possibilidade de receber respostas. O consentimento no site não abre por si a janela de atendimento da plataforma. [Política do WhatsApp](https://business.whatsapp.com/policy).
2. Conferir o contrato de resposta do adaptador e repetir os testes simulados. O piloto já foi recebido e confirmado no ambiente publicado. Não repeti-lo. Em instalação nova, se autorizado, definir modo `pilot` e a chave exclusiva do titular. Em ambiente privado, configurar piloto, com a mesma base da aplicação, e usar `npx tsx src/server/piloto.ts --somente-rosano`. O piloto é unitário. Se o estado for incerto, conferir antes de qualquer nova tentativa. Não presumir entrega a partir de aceitação técnica.
3. Exigir confirmação de Rosano antes de liberar o formulário. Desativar com o modo `off` e recriar apenas o novo serviço. Para uma parada imediata, criar um arquivo vazio no caminho completo do banco seguido por `.stop`. A verificação ocorre antes de cada envio. Um envio já aceito pelo provedor não pode ser recolhido.
4. A proteção do site não impede uso direto de serviços compartilhados. Restringir origem ou exigir autenticação no serviço de envio é uma melhoria separada, dependente de análise dos consumidores e autorização do proprietário.
5. A rotina de saúde executa descarte de testes com 30 dias e orçamentos inativos com 90. Sessões expiram em uma hora. As preferências de bloqueio são mantidas sem o número em texto nessa tabela. Respeitar bloqueios e pedidos de exclusão também na restauração. O painel exibe contagens de interação, não uma previsão de vendas.

## Publicação e retorno à versão anterior

1. Ler as regras operacionais do servidor. Inventariar serviços, redes, portas, domínio, volumes, capacidade e rotas. Conferir os destinos públicos e redirecionamentos antes de tocar no proxy. Não acrescentar regras se o prefixo estiver ocupado.
2. Usar backup privado datado da configuração ativa e comparar o JSON efetivo do proxy com o gerado pelo arquivo. Fazer uma cópia SQLite consistente com a aplicação antes de atualizações e validar `PRAGMA integrity_check` em cópia separada. Preservar a imagem anterior e os segredos.
3. Enviar apenas o contexto de `01-site` necessário ao Dockerfile e o Compose. Preencher configuração privada. Executar `docker compose config --quiet`, `docker compose build portfolio4d-site` e `docker compose up -d --no-deps portfolio4d-site` no projeto isolado. O serviço deve ficar saudável, com acesso apenas pela rede de proxy e loopback. Não publicar portas administrativas na internet.
4. No host www, encaminhar unicamente o caminho exato `/portifolio` e seus descendentes `/portifolio/*`, preservando o prefixo. Negar antes `/portifolio/admin`, `/portifolio/api/admin` e descendentes. Forçar o host público e substituir X-Real-IP no proxy. Validar a configuração candidata, confirmar que nada mudou desde o backup e aplicar recarga graciosa, sem reiniciar serviços vizinhos. Preservar o robots.txt global. O sitemap próprio está em [sitemap.xml](https://www.4dtech.com.br/portifolio/sitemap.xml).
5. Confirmar novamente os destinos anteriores, o login das demos, QR, HTTPS, imagens e a negativa pública de acesso administrativo. Se houver regressão, parar envios, retirar exclusivamente o bloco novo e validar antes da recarga. Se o arquivo compartilhado tiver alterações concorrentes, nunca sobrescrevê-las. Reverter a imagem somente se ela for compatível com os dados. Preservar o volume e testar qualquer recuperação em separado.

## Atualizações de conteúdo

O cadastro de marca e URLs fica em `src/content/brand.ts`. Os dados de produtos ficam em `src/content/products.ts`. Para inserir fotos verdadeiras da equipe, substituir o monograma na seção sobre em `src/app/page.tsx`, revisar textos alternativos e atualizar os materiais comerciais. Atualizar a nota, a fração da última estrela e a data na página somente após conferir nome, endereço e telefone no Google Maps. Não reproduzir avaliações sem autorização dos autores. Sem preço fechado, nome da esposa, fotos pessoais ou páginas sociais não fornecidas.

## Confirmação do orçamento

O visitante escolhe entre dez tipos de projeto, usa sugestões editáveis e confirma que o número é dele. O consentimento v2 autoriza a confirmação e o atendimento sobre o orçamento. Pedidos anteriores ficam preservados sem envio retroativo. O campo de descrição livre fica no painel. A confirmação usa o primeiro nome validado, o número do pedido, a categoria e os rótulos de sugestões que ainda correspondem a frases do catálogo. Nunca envia o texto livre do orçamento. O visitante recebe três perguntas sobre a empresa e o processo. O link comercial abre um rascunho com a referência do pedido para que o cliente revise e envie diretamente ao Rosano. A integração não encaminha automaticamente as respostas ao número emissor.

Teste e orçamento compartilham uma espera de 90 segundos e limites de duas mensagens por destino em 24 horas e cinco por IP em uma hora. O teto total é de 30 saídas por hora incluindo avisos internos. Há no máximo um aviso por finalidade e telefone a cada 30 minutos. Se a entrega ficar incerta, confira antes de qualquer outra tentativa. O pedido salvo continua disponível mesmo com o envio limitado ou recusado.

O adaptador atual usa cliente web não oficial. A conta está sujeita a restrições e a plataforma pode interromper o funcionamento. O envio confirmado pela API não comprova leitura. Para operação duradoura, avaliar a plataforma oficial e seus modelos de mensagem. O aceite do titular se refere à integração atual.

## Oferta e demonstração de cobrança

O teste de 60 dias começa na liberação do acesso à versão personalizada. Não há cobrança no período nem renovação automática. Explique a proposta e combine a primeira versão com o interessado. Registre a data de liberação com o cliente. O site apresenta a oferta e recebe pedidos. Não administra contratos ou períodos de uso dos sistemas entregues.

Os textos de apresentação e perguntas frequentes estão em `src/app/page.tsx`. Confira também os termos, a privacidade e os metadados ao mudar a oferta. As opções e perguntas por categoria ficam em `src/content/brief.ts`, compartilhadas pelo formulário e pelo servidor. O teste de mensagem da primeira tela continua separado do orçamento e não autoriza atendimento comercial.

Em **Simular cobrança**, escolha uma fatura em aberto, vencida ou parcelada. O pagamento parcial reduz o saldo. Avançar o horário simula o lembrete sobre o valor pendente naquele momento. A quitação antes do horário cancela o lembrete. Depois do horário, a baixa encerra a cobrança sem apagar o aviso anterior. Reiniciar ou trocar de exemplo restaura os dados fictícios. Nenhum envio de WhatsApp parte do simulador.
