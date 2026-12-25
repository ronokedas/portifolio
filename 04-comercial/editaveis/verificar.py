"""Normaliza caixas de impressão e verifica arquivos existentes. Não ilustra nem redesenha artes."""
from pathlib import Path
from io import BytesIO
from urllib.parse import unquote
import json
import sys
import struct

import cv2
import numpy as np
import pymupdf as pdf
from pypdf import PdfReader, PdfWriter
from pypdf.generic import RectangleObject

ROOT = Path(__file__).resolve().parents[2]
TEMP = ROOT / '04-comercial' / '.local'
DRAFT = '--previa' in sys.argv
OUT = TEMP / 'previa' if DRAFT else ROOT
BIZ = OUT / '04-comercial'
SOCIAL = OUT / '03-redes-sociais'
CARD = BIZ / 'cartao-de-visita' / 'cartao-grafica.pdf'
DECK = BIZ / 'apresentacao-comercial.pdf'
CODES = json.loads((ROOT / '02-identidade-visual/qr-codes/destinos.json').read_text('utf8'))
MM = 72 / 25.4
VIEWS = {3: 'gestao', 4: 'vistoria', 5: 'cobranca', 6: 'campo', 7: 'loja', 10: 'contato'}

def prepare():
    CARD.parent.mkdir(parents=True, exist_ok=True)
    # Medidas em pontos físicos. O Chromium arredonda a saída em milímetros.
    writer = PdfWriter(clone_from=PdfReader(TEMP / 'cartao.pdf'))
    for page in writer.pages:
        page.scale_to(96*MM, 56*MM)
        page.trimbox = RectangleObject([3*MM, 3*MM, 93*MM, 53*MM])
        page.bleedbox = RectangleObject([0, 0, 96*MM, 56*MM])
    buffer = BytesIO()
    writer.write(buffer)
    for src, path, title in [(buffer.getvalue(), CARD, 'Cartão de visita'), ((TEMP / 'apresentacao.pdf').read_bytes(), DECK, 'Sistemas sob medida')]:
        with pdf.open(stream=src, filetype='pdf') as doc:
            doc.del_xml_metadata()
            doc.set_metadata({'title':title+' | 4D Tech - Sistemas','author':'4D Tech - Sistemas'})
            doc.save(path, garbage=4, deflate=True)
    with pdf.open(DECK) as doc:
        for n, page in enumerate(doc, 1):
            page.get_pixmap(matrix=pdf.Matrix(1.2,1.2)).save(TEMP / f'pagina-{n:02}.png')

def read_code(image, key):
    expected = CODES[key]
    detector = cv2.QRCodeDetector()
    for scale in [1, .75, 1.5, .5, 2, .33]:
        sample = image if scale==1 else cv2.resize(image, None, fx=scale, fy=scale, interpolation=cv2.INTER_AREA)
        result, _, _ = detector.detectAndDecode(sample)
        if result == expected:
            return
    raise ValueError('Verifique QR '+key)

def verify():
    report = ['# Conferência dos arquivos exportados', '',
      'Versão 1.0 • Verificação local e sem envio de mensagens. Destinos comparados com o manifesto de QR da identidade. Nenhuma requisição às páginas externas.', '',
      '| Arquivo | Página | Links únicos | QR decodificado |', '| --- | --- | --- | --- |']
    for path, expected_pages, codes in [(DECK,10,VIEWS), (CARD,2,{2:'contato'})]:
        with pdf.open(path) as doc:
            assert len(doc)==expected_pages
            assert doc.metadata['author']=='4D Tech - Sistemas'
            fonts = set()
            for n, page in enumerate(doc,1):
                if path==CARD:
                    for box,w,h in [(page.trimbox,90,50),(page.bleedbox,96,56),(page.mediabox,96,56)]:
                        assert abs(box.width / MM-w)<.01 and abs(box.height / MM-h)<.01
                else:
                    assert abs(page.rect.width-600)<.1 and abs(page.rect.height-750)<.1
                for font in page.get_fonts(full=True):
                    if font[2]=='Type3':
                        kind, glyphs = doc.xref_get_key(font[0],'CharProcs')
                        assert kind=='dict' and ' R' in glyphs
                        fonts.add('Type 3 (glifos vetoriais internos)')
                    else:
                        assert doc.extract_font(font[0])[-1],(n,font[3])
                        fonts.add(font[3].split('+')[-1])
                for word in page.get_text('words'):
                    x0,y0,x1,y1,text=word[:5]
                    assert x0 >= -1 and y0 >= -1 and x1 <=page.rect.width+1 and y1 <=page.rect.height+1,(n,text)
                urls = set(x['uri'] for x in page.get_links() if 'uri' in x)
                known = {**CODES,'GitHub':'https://github.com/ronokedas'}
                expected = set()
                if path==DECK:
                    if n not in range(3,8):
                        expected.add(CODES['portifolio'])
                    if n==2:
                        expected.add(known['GitHub'])
                elif n==2:
                    expected.add(CODES['portifolio'])
                if n in codes:
                    expected.add(CODES[codes[n]])
                assert urls == expected,(n,urls,expected)
                if n in codes:
                    z = 4 if path==CARD else 2
                    pix = page.get_pixmap(matrix=pdf.Matrix(z,z), colorspace=pdf.csGRAY)
                    image=np.frombuffer(pix.samples, np.uint8).reshape(pix.height,pix.width)
                    h,w=image.shape
                    if path==CARD:
                        image=image[:,int(w*.54):]
                    elif n==10:
                        image=image[int(h*.45):int(h*.78),:int(w*.40)]
                    else:
                        image=image[int(h*.69):,int(w*.67):]
                    read_code(image,codes[n])
                labels = ', '.join(f'[{k}]({u})' for k,u in known.items() if u in urls)
                report.append(f'| {path.name} | {n} | {labels or "—"} | {codes.get(n,"—")} |')
            assert fonts
            print(path.name, len(doc), 'paginas. Fontes incorporadas:', ', '.join(sorted(fonts)))
    assert unquote(CODES['contato']).endswith('Olá, vim pelo portfólio da 4D Tech e quero saber mais sobre um sistema para minha empresa.')
    report += ['', 'As duas faces do cartão têm 96 × 56 mm de mídia e sangria total com corte nominal em 90 × 50 mm. Fontes dos dois PDFs incorporadas. Prova física e conversão para o perfil da gráfica pendentes.', '']
    verso = CARD.parent/'verso.png'
    read_code(cv2.imdecode(np.frombuffer(verso.read_bytes(),np.uint8),cv2.IMREAD_GRAYSCALE),'contato')
    manifest=json.loads((ROOT/'03-redes-sociais/manifesto.json').read_text('utf8'))
    for entry in manifest['pecas']:
        png=SOCIAL/entry['arquivo']
        assert struct.unpack('>II',png.read_bytes()[16:24])==(entry['largura'],entry['altura'])
        assert entry['alternativa']
        limit = 3 if 'linkedin' in str(png) else 6 if 'youtube' in str(png) else 8
        assert png.stat().st_size < limit*1000000
    report += [f"Dimensões e tamanho de {len(manifest['pecas'])} peças de redes sociais conferidos com o manifesto. O QR do verso digital também foi lido. Total de oito leituras de QR conferidas por software.",'',
      'O gerador verifica as áreas de texto e a largura da assinatura em 320 px com e sem logotipo. Foram conferidos os endereços do WhatsApp e do portfólio na assinatura. Os destinos precisam estar publicados antes da distribuição. Não houve postagem, validação em aplicativo de e-mail, leitura por câmera física ou prova em gráfica.','']
    (BIZ/'verificacao.md').write_text('\n'.join(report),encoding='utf8')
    print('8 QRs confirmados e',len(manifest['pecas']),'imagens nas dimensões previstas.')

if __name__=='__main__':
    if '--preparar' in sys.argv:
        prepare()
    verify()
