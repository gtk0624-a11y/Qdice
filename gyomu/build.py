"""단일 파일(index 한 장) 버전과 zip 을 만듭니다. 실행: python3 build.py"""
import re, zipfile, pathlib
r = pathlib.Path(__file__).parent
html = (r / 'index.html').read_text(encoding='utf-8')
css = (r / 'style.css').read_text(encoding='utf-8')
js = '\n'.join((r / f).read_text(encoding='utf-8') for f in ['firebase-config.js', 'js/core.js', 'js/search.js', 'js/sync.js', 'js/app.js', 'js/pages.js', 'js/stickers.js', 'js/cloud.js', 'js/files.js', 'js/files2.js', 'js/hwpfix.js', 'js/mine.js', 'js/extra.js', 'js/drawer.js', 'js/inbox.js', 'js/cal2.js', 'js/agent.js', 'js/docs.js', 'js/order.js', 'js/memo.js', 'js/school.js', 'js/dday.js', 'js/arch.js', 'js/class2.js', 'js/notes2.js', 'js/quotes.js', 'js/deco.js', 'js/bell2.js', 'js/postit.js', 'js/teach.js', 'js/daypg.js', 'js/ncal.js', 'js/scan.js', 'js/cust.js', 'js/tt2.js', 'js/boot.js', 'js/pen.js', 'js/helper.js', 'js/portal.js', 'js/classmgmt.js', 'js/yearplan.js', 'js/work.js', 'js/work2.js', 'js/more.js', 'js/work3.js', 'js/budget2.js', 'js/budget3.js', 'js/skel.js', 'js/hub.js', 'js/feat.js', 'js/rescue.js', 'js/pwsync.js', 'js/bot2.js', 'js/bot3.js', 'js/tools.js', 'js/layout.js', 'js/bot4.js', 'js/setui.js', 'js/fold.js', 'js/rulefix.js', 'js/pstdesk.js', 'js/chatsync.js', 'js/backnav.js', 'js/ttview.js', 'js/calsearch.js', 'js/clstools.js'])
html = html.replace('<link rel="stylesheet" href="style.css">', '<style>' + css + '</style>')
html = re.sub(r'<script src="[^"]+"></script>\s*', '', html)
html = re.sub(r'<link rel="(manifest|icon|apple-touch-icon)"[^>]*>\s*', '', html)
html = html.replace('</body>', '<script>' + js.replace('</script>', '<\\/script>') + '</script>\n</body>')
out = r / 'dist'; out.mkdir(exist_ok=True)
(out / 'travail-fatal-single.html').write_text(html, encoding='utf-8')
(out / 'demo.html').write_text(html.replace('<head>', '<head>\n<script>window.TF_DEMO=1</script>', 1).replace('<title>', '<title>[체험판] ', 1), encoding='utf-8')
with zipfile.ZipFile(out / 'travail-fatal.zip', 'w', zipfile.ZIP_DEFLATED) as z:
    for p in ['index.html', 'intro.html', 'style.css', 'firebase-config.js', 'manifest.webmanifest', 'sw.js', 'STRUCTURE.md', 'icons/icon-192.png', 'icons/icon-512.png', 'js/core.js', 'js/search.js', 'js/sync.js', 'js/app.js', 'js/pages.js', 'js/stickers.js', 'js/cloud.js', 'js/files.js', 'js/files2.js', 'js/hwpfix.js', 'js/mine.js', 'js/extra.js', 'js/drawer.js', 'js/inbox.js', 'js/cal2.js', 'js/agent.js', 'js/docs.js', 'js/order.js', 'js/memo.js', 'js/school.js', 'js/dday.js', 'js/arch.js', 'js/class2.js', 'js/notes2.js', 'js/quotes.js', 'js/deco.js', 'js/bell2.js', 'js/postit.js', 'js/teach.js', 'js/daypg.js', 'js/ncal.js', 'js/scan.js', 'js/cust.js', 'js/tt2.js', 'js/boot.js', 'js/pen.js', 'js/helper.js', 'js/portal.js', 'js/classmgmt.js', 'js/yearplan.js', 'js/work.js', 'js/work2.js', 'js/more.js', 'js/work3.js', 'js/budget2.js', 'js/budget3.js', 'js/skel.js', 'js/hub.js', 'js/feat.js', 'js/pwsync.js', 'js/bot2.js', 'js/bot3.js', 'js/tools.js', 'js/layout.js', 'js/setui.js', 'js/fold.js', 'js/rulefix.js', 'js/pstdesk.js', 'js/chatsync.js', 'js/backnav.js', 'js/ttview.js', 'js/calsearch.js', 'js/clstools.js', 'js/widget.js', 'widget.html', 'gyujeong/index.html', 'gyujeong/dodi.jpg', 'gyujeong/ggumsong.png', 'gyujeong/icon-192.png', 'gyujeong/lib/pdf.min.js', 'gyujeong/lib/pdf.worker.min.js']:
        z.write(r / p, p)
print('ok')
