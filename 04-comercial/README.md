# Kit comercial da 4D Tech - Sistemas

Versão 1.0 • Comunicação da 4D Tech. [Prancha de conferência](prancha.png) e [relatório de verificação](verificacao.md).

## Manifesto

| Uso | Entrega | Fonte editável | Medida |
| --- | --- | --- | --- |
| Enviar a apresentação depois de conversar | [PDF de dez páginas](apresentacao-comercial.pdf) | [HTML](editaveis/apresentacao.html) | 600 × 750 pt, formato vertical 4∶5 |
| Cotar a produção do cartão | [PDF para a gráfica](cartao-de-visita/cartao-grafica.pdf) | [HTML](editaveis/cartao.html) | 2 faces, 90 × 50 mm após corte, sangria de 3 mm |
| Compartilhar o cartão digital | [Frente](cartao-de-visita/frente.png) e [verso](cartao-de-visita/verso.png) | [HTML](editaveis/cartao.html) | 1.710 × 950 px por face |
| Instalar a assinatura | [HTML](assinatura-email/assinatura.html), [logotipo](assinatura-email/marca.png), [texto simples](assinatura-email/assinatura.txt) | HTML com estilos em linha | Tabela fluida até 420 px, [prévia a 320 px](assinatura-email/previa.png) |

As telas das páginas 3 a 7 mostram exemplos com dados fictícios. O botão de cada página abre a demonstração no mesmo aparelho. O QR aponta para o mesmo endereço e pode ser lido em outra tela. Antes da distribuição, confirme a publicação dos links no domínio, confira o QR com uma câmera e verifique a versão atual da apresentação.

## Produção do cartão

Entregue as duas páginas em ordem de frente e verso, em escala de 100%. Confira a orientação da virada com a gráfica. O PDF tem caixas de mídia e de sangria de 96 × 56 mm, caixa de corte de 90 × 50 mm, sem marcas externas. O conteúdo essencial fica pelo menos 4 mm para dentro do corte, com um QR de 28 mm no verso. Mantenha livre a margem branca ao redor do código.

O PDF usa cores RGB e fontes incorporadas, inclusive glifos vetoriais Type 3. Falta definir papel, processo, perfil ICC e exigência de PDF/X com a gráfica. Solicite a conversão para o CMYK indicado por ela, confira os pretos do QR e peça uma prova de cor e corte em tamanho real. O ciano e o azul podem perder saturação na impressão. A produção física depende dessa prova. Não envie a versão digital em PNG para impressão com sangria.

## Assinatura

Abra o HTML na mesma pasta que `marca.png`. Ao instalar em um cliente de e-mail, anexe a imagem pelo editor da assinatura ou use a opção de inserção de imagem em linha. Um caminho local não acompanha a mensagem. O nome, a empresa e os contatos continuam legíveis sem a imagem. Há uma versão em texto para clientes que removem o HTML.

## Editar e gerar

Os arquivos HTML têm textos editáveis. Mantenha a estrutura de pastas para carregar logotipos, capturas e fontes locais. Os estilos ficam em [marca.css](editaveis/marca.css), [comercial.css](editaveis/comercial.css) e [redes.css](../03-redes-sociais/editaveis/redes.css).

Com Node 24, Python e o ambiente de dependências do site, execute na raiz do projeto. Use de preferência um ambiente virtual para as ferramentas de PDF. Os comandos `npm ci` e `playwright install` são necessários apenas na preparação de uma instalação limpa.

```sh
cd 01-site
npm ci
npx playwright install chromium
cd ..
python -m pip install -r 04-comercial/editaveis/requirements.txt
node 04-comercial/editaveis/gerar.mjs --exportar
python 04-comercial/editaveis/verificar.py
```

- **Se você editou o HTML**, mantenha `--exportar`. Atualize também as legendas, os textos alternativos e a assinatura em texto quando necessário.
- **Para atualizar a partir dos modelos**, edite [comercial.mjs](editaveis/comercial.mjs), [marca.mjs](editaveis/marca.mjs) ou [redes.mjs](../03-redes-sociais/editaveis/redes.mjs). Execute `node 04-comercial/editaveis/gerar.mjs` sem argumentos. Esse modo sobrescreve os HTML, a assinatura, o manifesto social e as legendas geradas.
- **Para revisar antes da chegada das telas**, `--previa` salva as exportações em `04-comercial/.local/previa`. Esse modo também reconstitui os HTML a partir dos modelos. As prévias podem conter avisos de captura pendente. No modo normal, a falta de qualquer captura impede a geração.
- O gerador lê os dados de `01-site/src/content`, os QR e logotipos de `02-identidade-visual` e as cinco telas de `05-mockups-e-imagens/telas`. A conferência lê os QR nos PDFs rasterizados e no PNG do verso. A assinatura é inspecionada em Chromium, com imagem e sem imagem, sem envio.

## Direitos de uso

Materiais, textos e ilustrações produzidos para a comunicação da 4D Tech - Sistemas. Uso e alteração pela empresa. A presença dos arquivos no repositório não concede licença de uso da marca por terceiros. Manrope e Space Grotesk usam a SIL Open Font License. Consulte [as licenças da identidade visual](../02-identidade-visual/cores-e-fontes/). As ferramentas de geração mantêm suas próprias licenças.
