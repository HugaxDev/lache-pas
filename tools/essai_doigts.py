import sys; sys.path.insert(0,'/home/claude/lache-pas/tools')
from capture import ARGS,serveur
from playwright.sync_api import sync_playwright
import cv2,numpy as np
port=serveur(); V='/home/claude/lache-pas/build/vues/'
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=ARGS); c=b.new_context(viewport={'width':390,'height':844},device_scale_factor=1,has_touch=True,is_mobile=True); g=c.new_page(); g.on('pageerror',lambda e: print('[erreur]',str(e)[:400]))
    g.goto(f'http://127.0.0.1:{port}/index.html'); g.wait_for_function('window.pret===1',timeout=90000); s=c.new_cdp_session(g)
    def t(k,pts): s.send('Input.dispatchTouchEvent',{'type':k,'touchPoints':[{'x':x,'y':y,'id':i} for i,x,y in pts]})
    I=[]
    def ph(): g.screenshot(path=V+'d.png'); I.append(cv2.imread(V+'d.png'))
    def et(): return g.evaluate("LP.partie.g.map(a=>a.etat+' '+a.y.toFixed(1)+(a.bas?' B':'')).join(', ')+' | '+document.querySelector('#lecon b').textContent+' | t='+LP.partie.t.toFixed(1)+' | doigts '+LP.doigts.size")
    g.tap('[data-a=solo]'); g.wait_for_timeout(300); g.tap('[data-a=pouces]'); g.wait_for_timeout(300); g.tap('[data-a=partir]'); g.wait_for_timeout(3000); print(et()); ph()
    t('touchStart',[(1,90,640)]); g.wait_for_timeout(500); print(et()); ph()
    for k in range(1,9): t('touchMove',[(1,90,640+k*10)]); g.wait_for_timeout(40)
    g.wait_for_timeout(300); print(et()); ph(); t('touchEnd',[]); 
    for k in range(60):
        g.wait_for_timeout(60); v=g.evaluate("[LP.partie.g[0].vy,LP.partie.g[0].y]")
        if v[0]<1.5: break
    print(et()); ph(); t('touchStart',[(2,95,650)]); g.wait_for_timeout(350); print(et()); ph()
    # second pouce : tire, lâche, attrape
    t('touchStart',[(2,95,650),(3,300,640)]); g.wait_for_timeout(150)
    for k in range(1,9): t('touchMove',[(2,95,650),(3,300-k*2,640+k*10)]); g.wait_for_timeout(30)
    g.wait_for_timeout(200); ph(); print(et()); t('touchMove',[(2,95,650)])
    for k in range(80):
        g.wait_for_timeout(50); v=g.evaluate("[LP.partie.g[1].vy,LP.partie.g[1].y]")
        if v[0]<1.5: break
    t('touchStart',[(2,95,650),(4,300,640)]); g.wait_for_timeout(400); print(et()); ph()
    print(g.evaluate("JSON.stringify([LP.son.ctx&&LP.son.ctx.state,Object.keys(LP.son.b).length,LP.son.pistes&&Object.keys(LP.son.pistes)])"))
    cv2.imwrite(V+'doigts.png',np.hstack([cv2.resize(i,None,fx=.85,fy=.85,interpolation=cv2.INTER_AREA) for i in I])); b.close()
