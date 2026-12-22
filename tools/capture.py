"""capture.py page sortie.png "js1" "js2"... : charge la page sur un faux téléphone et photographie après chaque js"""
import sys, asyncio, http.server, threading, functools, os
from playwright.sync_api import sync_playwright
class S(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
S.extensions_map={**S.extensions_map,'.js':'text/javascript','.glb':'model/gltf-binary','.woff2':'font/woff2'}
def serveur(rep='/home/claude/lache-pas/web'):
    s=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(S,directory=rep)); threading.Thread(target=s.serve_forever,daemon=True).start(); return s.server_address[1]
ARGS=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--no-sandbox']
if __name__=='__main__':
    page_,sortie,*js=sys.argv[1:]; port=serveur(); w,h=map(int,os.environ.get('TAILLE','390x844').split('x')); d=float(os.environ.get('DPR','1.5'))
    with sync_playwright() as p:
        b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=ARGS); c=b.new_context(viewport={'width':w,'height':h},device_scale_factor=d,has_touch=True,is_mobile=True); g=c.new_page()
        g.on('console',lambda m: print('[console]',m.type,m.text[:900]) if m.type in('error','warning') and 'GPU stall' not in m.text and 'GL Driver' not in m.text else None); g.on('pageerror',lambda e: print('[erreur]',str(e)[:900]))
        g.goto(f'http://127.0.0.1:{port}/{page_}'); g.wait_for_function('window.pret===1',timeout=90000)
        g.evaluate(open('/home/claude/lache-pas/tools/jeu.js').read()) if 'index' in page_ else None
        for i,x in enumerate(js):
            print(g.evaluate(x)); g.screenshot(path=sortie.replace('.png',f'_{i}.png'),timeout=90000)
        b.close()
