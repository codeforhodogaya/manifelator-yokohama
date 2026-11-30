"""Build the two-page Japanese beginner guide. Pass a Noto Sans JP TTF path.
Font source: https://github.com/google/fonts/tree/main/ofl/notosansjp (OFL).
Requires ReportLab and fontTools; font is embedded as a subset in the PDF.
"""
import sys
from io import BytesIO
from pathlib import Path
from fontTools.ttLib import TTFont as FontToolsFont
from fontTools.varLib.instancer import instantiateVariableFont
from reportlab.pdfgen import canvas
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.lib.colors import HexColor
from reportlab.lib.pagesizes import A4

for name, weight in [('JP',400),('JP-bold',650)]:
    source = FontToolsFont(sys.argv[1])
    if 'fvar' in source:
        source = instantiateVariableFont(source, {'wght':weight}, inplace=True)
    stream=BytesIO();source.save(stream);stream.seek(0)
    pdfmetrics.registerFont(TTFont(name, stream))
dest = Path(__file__).resolve().parents[1] / 'dist/downloads/manifelator-first-steps.pdf'
dest.parent.mkdir(parents=True, exist_ok=True)
c = canvas.Canvas(str(dest), pagesize=A4)
c.setTitle('マニフェレーター はじめての使い方')
c.setAuthor('Manifelator')
W, H = A4
INK, BLUE, GRAY = map(HexColor, ['#172b4d', '#3157d8', '#52617a'])

def lines(text, x, y, size=17, width=465, color=INK):
    face='JP-bold' if size>=20 else 'JP'
    c.setFont(face, size); c.setFillColor(color)
    for para in text.split('\n'):
        line = ''
        for char in para:
            if line and pdfmetrics.stringWidth(line + char, face, size) > width:
                c.drawString(x, y, line); y -= size * 1.5; line = ''
            line += char
        c.drawString(x, y, line); y -= size * 1.5
    return y

def header(title, subtitle):
    lines('MANIFELATOR  /  はじめての使い方', 44, H-45, 13, color=BLUE)
    lines(title, 44, H-85, 27)
    lines(subtitle, 44, H-119, 17, color=GRAY)

def card(top, height, num, title, text):
    c.setFillColor(HexColor('#f3f6fd')); c.roundRect(44, top-height, W-88, height, 10, fill=1, stroke=0)
    lines(f'{num}  {title}', 60, top-31, 20, width=W-120, color=BLUE)
    bottom=lines(text, 60, top-66, 17, width=W-120)
    assert bottom + 17*1.5 >= top-height+12, (title, bottom, top-height)

def footer(page):
    lines('β0.12.0  /  2026-10-03', 44, 43, 12, color=GRAY)
    c.setFont('JP',12);c.drawRightString(W-44,43,f'{page} / 2')

header('まずは、政策を1件書く', '予算や難しい項目は、あとで大丈夫です。')
card(682,124,'1','「独自政策を追加」を押す', 'メニューの「政策管理」を開きます。\n画面の上にある「独自政策を追加」を押します。')
card(543,220,'2','政策名と、やりたいことを書く', '「政策名」の例：公園にベンチを増やす\n「目的・解決したい課題」の例：\n散歩の途中で休める場所を増やしたい。\n金額が不明なら「まだ積算していない」にチェック。\nほかの欄は、まずそのままで構いません。')
card(308,130,'3','「政策を保存」を押す', '入力画面のいちばん下にあります。\n政策管理に政策名が出れば、保存できています。\n直したいときは、その政策の「編集」を押します。')
lines('保存先は、今使っている端末の中です。\n保存しただけでは、誰にも送られず、\nインターネットにも公開されません。', 44, 145, 16)
footer(1);c.showPage()
header('できた政策を、持ち出す', '次回のための「控え」も保存しておきましょう。')
card(682,180,'4','見せるためのPDFを保存する', '「マニフェスト」を開きます。\n金額を出したくなければ「予算額を表示する」をオフ。\n「印刷 / PDFとして保存」を押します。\n続く保存方法は、端末の印刷画面で選びます。')
card(487,145,'5','作業内容の「控え」を保存する', '「全データをバックアップ」を押して保存します。\nこれは作業内容を戻すための控えです。\n印刷用PDFとは用途が違います。')
lines('困ったときは',44,323,21,color=BLUE)
lines('・直したい：政策管理の「編集」を押す。\n・予算が分からない：未積算のまま保存してよい。\n・別の端末に案がない：自動同期はありません。\n  控えを残し、「バックアップを読み込む」を使う。',44,285,17)
lines('画像・LINE送付・詳しい操作は、\nメニューの「使い方・ヘルプ」で確認できます。',44,157,17)
lines('このアプリは横浜市の公式サービスではありません。\n表示する政策は作成者の提案で、行政の決定ではありません。',44,93,12,color=GRAY)
footer(2);c.save()
print(dest)
