"""Partie en ligne complète entre N faux téléphones : écarts de position, fin de partie, départ de l'hôte."""
import sys,time,json; sys.path.insert(0,'/home/claude/lache-pas/tools')
from capture import ARGS
from playwright.sync_api import sync_playwright
U=sys.argv[1] if len(sys.argv)>1 else 'http://127.0.0.1:8790/'; N=int(sys.argv[2]) if len(sys.argv)>2 else 2; D=float(sys.argv[3]) if len(sys.argv)>3 else 20
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=ARGS+['--no-proxy-server']); T=[]
    for i,(n,c) in enumerate([('Hugo','momo'),('Camille','gigi'),('Teo','rene'),('Zoe','zaza')][:N]):
        x=b.new_context(viewport={'width':200,'height':420},device_scale_factor=.4,has_touch=True,is_mobile=True); g=x.new_page(); g.on('pageerror',lambda e,n=n: print('[erreur]',n,str(e)[:300]))
        g.add_init_script(f"localStorage.setItem('lp-nom','\"{n}\"');localStorage.setItem('lp-perso','\"{c}\"');localStorage.setItem('lp-tuto','true')"); g.goto(U); g.wait_for_function('window.pret===1',timeout=90000); g.evaluate("LP.vue.r.shadowMap.enabled=false;const R=LP.vue.r.render.bind(LP.vue.r);let k=0;LP.vue.r.render=(a,b)=>{if(k++%6==0)R(a,b)};1"); T.append(g)
    a=T[0]; a.evaluate("LP.clics.ligne();LP.clics.creer()"); a.wait_for_timeout(1500); code=a.inner_text('#code')
    for g in T[1:]: g.evaluate(f"LP.clics.ligne();document.querySelector('#saisie').value='{code}';LP.clics.rejoindre()")
    a.wait_for_timeout(1500); a.evaluate("LP.clics.go()"); a.wait_for_timeout(700)
    for g in T: g.evaluate("(()=>{const i=LP.reseau.moiI;const r=new LP.Robot(i,{adresse:.8,lenteur:.5,graine:7+i});window.monRobot=r;const j=r.jouer.bind(r);const P=LP.partie;const av=P.avancer.bind(P);P.avancer=()=>{if(!window.finir)j(P);else P.commande(i,false);av()}})()")
    t0=time.time(); E=[]
    while time.time()-t0<D:
        a.wait_for_timeout(400); S=[json.loads(g.evaluate("JSON.stringify({b:LP.partie.brume,g:LP.partie.g.map(a=>[a.x,a.y,a.etat]),t:LP.partie.t,alt:LP.partie.altitude})")) for g in T]
        for i in range(N): 
            ys=[s['g'][i] for s in S]
            if all(y[2]!='libre' for y in ys): E.append(max(abs(y[1]-ys[0][1])+abs(y[0]-ys[0][0]) for y in ys))
    E.sort(); print('altitude',[s['alt'] for s in S],'temps de jeu',[round(s['t'],1) for s in S],'brume',[round(s['b'],1) for s in S]); print('écart quand accrochés (m) : médiane',round(E[len(E)//2],3),'90e centile',round(E[int(len(E)*.9)],2),'n',len(E))
    if N>2:
        ordre=a.evaluate("LP.reseau.h&&LP.reseau.h.ordre.length"); print("l'hôte s'en va"); a.context.close(); T=T[1:]; T[0].wait_for_timeout(9000)
        for g in T: print(g.evaluate("[LP.reseau.hote(),LP.reseau.dernierH.ordre.join(),LP.robots.length,LP.partie.g.map(a=>a.etat+a.y.toFixed(0)+(a.distant?'d':'')).join(' '),document.querySelector('#toast').textContent].join(' | ')"))
    for g in T: g.evaluate("window.finir=1;LP.robots.forEach(r=>r.jouer=(p)=>p.commande(r.i,false))")
    for k in range(60):
        T[0].wait_for_timeout(500)
        if all(g.evaluate("LP.ecran")=='verdict' for g in T): break
    for g in T: print(g.evaluate("[LP.ecran,document.querySelector('#v-nom').textContent,document.querySelector('#v-txt').textContent,document.querySelector('#v-alt').textContent,document.querySelector('#v-bas b').textContent].join(' | ')"))
    h=[g for g in T if g.evaluate("LP.reseau.hote()")][0]; h.evaluate("LP.clics['v-bas']()"); h.wait_for_timeout(1500)
    for g in T: print('relance :',g.evaluate("[LP.ecran,LP.partie.t.toFixed(1),LP.partie.g.length].join(' | ')"))
    b.close()
