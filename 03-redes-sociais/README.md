# Kit de redes sociais

Versão 1.0 • 42 arquivos PNG em RGB, com [prancha de revisão](prancha.png), [manifesto de dimensões e textos alternativos](manifesto.json) e [modelos editáveis em HTML](editaveis/redes.html). Nenhum conteúdo foi publicado.

## Instagram

| Série | Conteúdo | Formato e roteiro |
| --- | --- | --- |
| 01 | Quem desenvolve os sistemas em Ananindeua | [5 páginas e legenda](instagram/01-equipe/legenda-e-alternativas.md) |
| 02 | Uma tarefa e seu efeito em cada demonstração | [7 páginas e legenda](instagram/02-demonstracoes/legenda-e-alternativas.md) |
| 03 | Solicitação, identificação e interrupção do teste de WhatsApp | [5 páginas com aviso de teste pendente](instagram/03-whatsapp-pendente/legenda-e-alternativas.md) |
| 03 alternativa | Como falar diretamente com Rosano | [3 páginas e legenda](instagram/03-whatsapp-contato-direto/legenda-e-alternativas.md) |

Use a alternativa de contato direto enquanto o envio automático estiver indisponível. Antes de anunciar a ativação, confirme o funcionamento e atualize os textos que indicam pendência. Verifique também se os destinos estão publicados no domínio. Mantenha a ordem numérica dos arquivos de cada série e use o texto alternativo correspondente a cada imagem.

Os carrosséis usam 1.080 × 1.350 px. A pasta [modelos](instagram/modelos) contém um post quadrado de 1.080 px e um story orgânico de 1.080 × 1.920 px. Se for inserir um link no story de cobrança, use [a demonstração de cobrança](https://www.4dtech.com.br/portifolio/demos/cobranca). A [foto de perfil](instagram/perfil.png) e as [cinco capas de destaques](instagram/destaques) mantêm o desenho principal no centro do recorte circular.

## Capas e catálogo

| Plataforma | Arquivos em pixels | Recorte previsto |
| --- | --- | --- |
| [Facebook](capas/facebook) | Página 851 × 315, perfil 1.640 × 624, avatar 640 × 640 | Marca central, acima da região do avatar |
| [LinkedIn](capas/linkedin) | Empresa 1.512 × 256, perfil 1.584 × 396, logo 400 × 400 | Texto levemente à direita para liberar a faixa do avatar |
| [YouTube](capas/youtube) | Canal 2.560 × 1.440, avatar 800 × 800 | Marca e chamada dentro dos 1.235 × 338 px centrais |
| [WhatsApp Business](capas/whatsapp-business) | Perfil 640 × 640 e cinco itens de catálogo 1.024 × 1.024 | Cada tela preserva a proporção original e tem [descrição separada](capas/whatsapp-business/catalogo/descricoes.md) |

Na conferência de publicação, mantenha o foco central dos avatares e confira as prévias do aplicativo. Interfaces, áreas de sobreposição e compressão variam entre dispositivos. As dimensões foram conferidas localmente, sem subir arquivos nas plataformas.

Referências consultadas em 24/12/2026 para a preparação dos formatos

- [Ajuda do LinkedIn sobre páginas de empresas](https://www.linkedin.com/help/linkedin/answer/a563309/image-specifications-for-your-linkedin-pages-and-career-pages?lang=en) e [ajuda do YouTube sobre banners](https://support.google.com/youtube/answer/10456525?hl=pt-BR)
- [Guia de formatos de feed, perfis e capas](https://freedam.io/guide/social-media-image-sizes) e [guia de imagens para catálogo do WhatsApp](https://blog.campaignhq.co/whatsapp-catalog/). São referências secundárias para os formatos da Meta.

## Edição e direitos de uso

Os textos e as sequências ficam em [redes.mjs](editaveis/redes.mjs), com estilos em [redes.css](editaveis/redes.css). Para exportar depois de uma edição em HTML, use `node 04-comercial/editaveis/gerar.mjs --exportar` na raiz. A [documentação de geração](../04-comercial/README.md) informa dependências e opções para reconstituir as artes pelos modelos.

Materiais, textos e ilustrações para uso e alteração pela 4D Tech - Sistemas. A divulgação dos arquivos não concede licença de uso da marca a terceiros. Manrope e Space Grotesk estão sob a SIL Open Font License, conforme [os arquivos de licença](../02-identidade-visual/cores-e-fontes/).
