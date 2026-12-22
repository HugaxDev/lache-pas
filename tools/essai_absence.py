"""Un téléphone se verrouille en pleine partie, puis revient. Ensuite l'hôte fait pareil."""
import sys,time; sys.path.insert(0,'/home/claude/lache-pas/tools')
from capture import ARGS
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=ARGS+['--no-proxy-server']); T=[]
    for n,c in (('Hugo','momo'),('Camille','gigi'),('Teo','rene')):
        x=b.new_context(viewport={'width':200,'height':420},device_scale_factor=.3); g=x.new_page(); g.on('pageerror',lambda e,n=n: print('[erreur]',n,str(e)[:300]))
        g.add_init_script(f"localStorage.setItem('lp-nom','\"{n}\"');localStorage.setItem('lp-perso','\"{c}\"');localStorage.setItem('lp-tuto','true')"); g.goto('http://127.0.0.1:8790/'); g.wait_for_function('window.pret===1',timeout=90000); g.evaluate("LP.vue.r.render=()=>{};1"); T.append(g)
    a=T[0]; a.evaluate("LP.clics.ligne();LP.clics.creer()"); a.wait_for_timeout(1200); code=a.inner_text('#code')
    for g in T[1:]: g.evaluate(f"LP.clics.ligne();document.querySelector('#saisie').value='{code}';LP.clics.rejoindre()")
    a.wait_for_timeout(1200); a.evaluate("LP.clics.go()"); a.wait_for_timeout(800)
    for g in T: g.evaluate("(()=>{const i=LP.reseau.moiI;const r=new LP.Robot(i,{adresse:.85,lenteur:.4,graine:7+i});const P=LP.partie;const av=P.avancer.bind(P);P.avancer=()=>{if(!P.g[i].distant)r.jouer(P);av()}})()")
    E="[LP.reseau.hote()?'HOTE':'-',LP.partie.g.map(a=>a.nom+':'+a.etat+a.y.toFixed(0)+(a.distant?'d':'')).join(' '),'brume '+LP.partie.brume.toFixed(0),LP.reseau.ordre.map(x=>x==='r'?'robot':'ok').join(),document.querySelector('#toast').textContent].join(' | ')"
    def voir(t): print(t); [print('   ',g.evaluate(E)) for g in T]
    a.wait_for_timeout(6000); voir('départ')
    for nom,g in (('un invité se verrouille',T[1]),('le chef se verrouille',T[0])):
        g.evaluate("window.LP_gele=1"); a.wait_for_timeout(9000); voir(nom+' (9 s)'); g.evaluate("window.LP_gele=0;requestAnimationFrame(LP.tour);1"); a.wait_for_timeout(3500); voir('il revient')
    b.close()
