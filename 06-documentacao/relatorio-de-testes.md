# Relatório de testes da 4D Tech - Sistemas

**25 de dezembro de 2026 · [Página pública](https://www.4dtech.com.br/portifolio)**

O teste real de WhatsApp e os avisos estão ativos. O piloto foi enviado uma única vez com resposta HTTP 200 e sucesso explícito da API. O titular confirmou o recebimento da mensagem com os links. O serviço de mensagens compartilhado permaneceu inalterado. A liberação da API existente foi autorizada pelo responsável, ciente do risco de restrição da conta.

## Evidências de execução

| Verificação | Resultado |
| --- | --- |
| `npm run build`, `npm run typecheck`, `npm run lint` | Compilação, TypeScript e ESLint passaram. A aplicação também compilou em contêiner Linux ARM64 no servidor. |
| `npm test` | 50 testes aprovados, sem falhas ou testes ignorados. Cobrem regras das cinco demos, opt-out, autenticação, falhas de serviço, duplicidade e restauração do banco. |
| `npx playwright test --workers=2 --reporter=list --trace=off` | 75 de 75 testes passaram em ambiente local isolado. Os 25 cenários rodaram em Chromium, WebKit e Firefox. Uma execução anterior, simultânea às capturas, atingiu o limite de métricas em três testes do Firefox. A repetição usou uma base nova e manteve a proteção de produção. |
| `node scripts/admin-check.mjs` | O teste isolado encontrou e permitiu corrigir a serialização das linhas do SQLite. Na versão corrigida passaram autenticação, exibição de pedido sintético, CSV, bloqueio em host público e logout. |
| `npm audit` | Nenhuma vulnerabilidade conhecida retornada na consulta. O instalador avisou sobre o fim do suporte ao ESLint 9 usado no desenvolvimento. |
| `node scripts/check.mjs` | Título, 40 links locais no modo desligado e 41 no site ativo, âncoras locais, fatura, lembrete, desfazer, FAQ e larguras em 360, 768, 1366 e 1920 px. [Conferência local](evidencias/local/conferencia.json) e [no domínio](evidencias/publico/conferencia.json). Sem itens fora da largura ou respostas HTTP de erro nessa sequência. |
| Verificação pública das cinco demos | Dez aberturas completas, com login preenchido em 360 e 1366 px. [Detalhes por tela](evidencias/publico/demos.json). Páginas de validação, chamado e Pix fictício responderam HTTP 200. |
| Administração e formulários | Painel e API administrativa públicos responderam 404. O formulário público rejeitou pedido sem consentimento com HTTP 400. Submissões positivas testadas em ambiente local com dados sintéticos. |
| QR e impressos | [Dez destinos](evidencias/qr.json) verificados nos dois formatos PNG e SVG por decodificação. Conferidos QR e links dos materiais, [dois PDFs e 42 peças sociais](../04-comercial/verificacao.md). |
| Proxy e persistência | Backup do proxy conferido, candidato validado, alteração limitada ao prefixo. Reinício apenas do contêiner novo antes de ativar a rota. Base e cópia passaram em verificação de integridade. Serviço saudável depois da recarga graciosa. |

O fluxo de aceite inclui as capturas de [venda](evidencias/demos/gestao-venda.png), [vistoria](evidencias/demos/vistoria-aprovada.png), [baixa](evidencias/demos/cobranca-paga.png), [visita](evidencias/demos/campo-concluida.png) e [pedido](evidencias/demos/loja-pedido.png). A prova de publicação está nas capturas de [computador](evidencias/publico/inicio-1366.png) e [celular emulado](evidencias/publico/inicio-360.png).

## Desempenho da página principal

Medições da publicação inicial, anteriores à ativação do formulário de WhatsApp. Mediana de três medições Lighthouse 13.9.1 por ambiente e perfil. Os arquivos de [laboratório local](evidencias/local/lighthouse.json) e [URL pública](evidencias/publico/lighthouse.json) registram as execuções válidas com o servidor disponível.

| Ambiente | Desempenho | Acessibilidade | Boas práticas | SEO |
| --- | ---: | ---: | ---: | ---: |
| Local, móvel | 100 | 100 | 100 | 100 |
| Local, computador | 100 | 100 | 100 | 100 |
| Público, móvel | 98 | 100 | 92 | 100 |
| Público, computador | 100 | 100 | 92 | 100 |

No domínio, a política de segurança bloqueou um script de análise injetado pela CDN. O navegador registrou o bloqueio no console. Mantivemos a política restritiva e a configuração existente da CDN. A nota pública de boas práticas ficou abaixo da meta de 95. Para remover o aviso, avaliar no domínio uma exclusão do script só para o portfólio. Nenhuma alteração da CDN foi feita.

## Preservação das outras aplicações

Foram comparados 19 destinos antes da ativação, depois dela e após estabilização. O endereço do portfólio e a demonstração de loja passaram de redirecionamento à raiz para HTTP 200. A URL com barra final continuou redirecionando para a versão sem barra. Os 16 controles fora do prefixo mantiveram os mesmos códigos e destinos de redirecionamento.

- Raiz e Charral responderam 200. O serviço de mensagens respondeu 200 na página inicial, o que não comprova envio.
- Elevadores preservou o redirecionamento. O upload manteve a exigência de autenticação. O caminho vizinho de nome parecido continuou fora da nova rota.
- Um serviço auxiliar já respondia 502 antes da intervenção e apresentou o mesmo resultado depois. Não foi modificado. O inventário individual e os endereços operacionais ficam em registro privado.

## Limites e próximos controles

A integração usa cliente web não oficial. A [política do WhatsApp](https://business.whatsapp.com/policy) e a disponibilidade do serviço podem mudar. Recomenda-se autenticar ou restringir o serviço de envio em uma alteração separada, após avaliar seus outros consumidores. O uso do portfólio exige consentimento e limita os disparos. A proteção do portfólio não se estende ao acesso direto ao serviço compartilhado.

Navegadores emulados não substituem aparelho físico. Leitura por câmera de celular, prova de gráfica e perfil CMYK da gráfica, validação em cliente de e-mail, teste com leitores de tela e pesquisa com potenciais clientes não foram confirmados. A cobertura automatizada é por cenário, sem declaração de teste manual exaustivo de todos os controles ou de conformidade integral com WCAG. Dados de campo e taxa de conversão dependem de uso real.

O perfil do Google foi conferido novamente no dia da publicação com nota 4,7 de 5. A interface mostra cinco estrelas com a última preenchida em 70%. A página encaminha às avaliações originais. A autorização dos autores para republicação não foi apresentada. Monograma utilizado até haver foto real e identificação da equipe autorizada.

## Verificação após a ativação

O banco manteve um único registro de piloto e passou na verificação de integridade. A sessão de mensagens permaneceu conectada. Os 19 destinos de controle mantiveram seus códigos HTTP, inclusive o 502 anterior. A configuração do proxy continuou idêntica.

O site exibiu o teste real, a opção de simulação, a nota do Google sem contagem e o [preenchimento assistido de vistorias](evidencias/publico/sugestoes-vistoria.png) em 360, 768, 1366 e 1920 px. Os dois formulários recusaram envios sem autorização. Testes com transporte simulado verificaram o destino informado no orçamento, a confirmação, o aviso interno, a deduplicação, os limites e a persistência em caso de falha. O envio real foi o piloto ao titular. Nenhuma nova mensagem foi enviada pela equipe de testes a visitantes ou a cadastros anteriores.

## Apresentação personalizada, 60 dias grátis e simulação de cobrança

Foram conferidas as dez categorias com entradas sintéticas. Cada confirmação usa a categoria escolhida e os rótulos das sugestões reconhecidas. O texto livre e o telefone do visitante não aparecem no rascunho de resposta. O link para Rosano traz o número do pedido e perguntas para entender o contexto do negócio. Não houve novo envio real nesta atualização.

A simulação permite escolher uma fatura com vencimento no dia, uma em atraso ou uma parcela, além de aplicar e desfazer pagamentos, avançar o horário e verificar recibos. O teste cobriu pagamentos antes e depois do lembrete, sem envio pelo WhatsApp. [Exemplo com pagamento parcial](evidencias/publico/cobranca-parcial.png).

A publicação foi conferida em 360, 768, 1366 e 1920 px. A página inicial e os termos exibem a oferta. O teste real permanece habilitado, a base passou na verificação de integridade e o proxy não mudou. Todos os 19 destinos mantiveram os códigos HTTP anteriores.
