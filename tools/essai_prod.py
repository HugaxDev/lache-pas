import http.server,threading,sys; sys.path.insert(0,'tools')
from capture import ARGS,S
from playwright.sync_api import sync_playwright
class P(S):
    def __init__(s,*a,**k): super().__init__(*a,directory='/home/claude/lache-pas/web',**k)
    def do_GET(s):
        if s.path=='/' :
            h=open('/home/claude/lache-pas/web/index.html').read().replace('<meta charset="utf-8">','<meta charset="utf-8"><base href="/v/abc/">').encode(); s.send_response(200); s.send_header('Content-Type','text/html; charset=utf-8'); s.end_headers(); s.wfile.write(h); return
        if s.path.startswith('/v/abc/'): s.path=s.path[6:]
        super().do_GET()
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),P); threading.Thread(target=srv.serve_forever,daemon=True).start()
with sync_playwright() as p:
    for args,nom in ((ARGS,'webgl'),(['--no-sandbox','--disable-gpu','--disable-software-rasterizer'],'sans webgl')):
        b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=args); g=b.new_page(viewport={'width':500,'height':900}); g.on('console',lambda m: print(nom,m.type,m.text[:300])); g.on('pageerror',lambda e: print(nom,'ERR',str(e)[:300])); g.on('requestfailed',lambda r: print(nom,'échec',r.url)); g.goto(f'http://127.0.0.1:{srv.server_address[1]}/'); g.wait_for_timeout(6000); print(nom,g.evaluate('[window.pret,document.querySelector("#charge span").textContent,document.querySelector("#charge i").style.width]')); b.close()
