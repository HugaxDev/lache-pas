import sys; sys.path.insert(0,'/home/claude/lache-pas/tools')
from capture import ARGS,serveur
from playwright.sync_api import sync_playwright
port=serveur()
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=ARGS); g=b.new_context(viewport={'width':390,'height':844},device_scale_factor=.3).new_page(); err=[]; g.on('pageerror',lambda e: (err.append(str(e)),print('[erreur]',str(e)[:500])))
    g.goto(f'http://127.0.0.1:{port}/index.html'); g.wait_for_function('window.pret===1',timeout=90000); g.evaluate(open('tools/jeu.js').read()); g.evaluate("LP.vue.r.render=()=>{};window.requestAnimationFrame=()=>0;1")
    for k in range(int(sys.argv[1])):
        n=2+k%3; ad=[.2,.5,.95,.8][k%4]; dep=[0,0,2,4,0,3][k%6]
        r=g.evaluate(f"""(()=>{{ const D=Date.now; essai({n},{dep},{ad},'{'pouces' if n==2 and k%2 else 'meme'}'); LP.robots.forEach((r,i)=>r.h=(()=>{{let s={k*7+3}+i;return()=>{{s=(s*16807)%2147483647;return s/2147483647}}}})()); let q=0; while(LP.ecran!=='verdict'&&q++<40000){{LP.avancerDe(1/30); if(LP.partie.t>420&&!LP.partie.fini) LP.robots=[]; }} const T=[...document.querySelectorAll('#v-liste li')].map(x=>x.innerText.replace(/\\n/g,' : ')); return [LP.partie.altitude,LP.partie.t.toFixed(0)+'s',LP.partie.gagne?'SOMMET':'',document.querySelector('#v-nom').textContent,document.querySelector('#v-txt').textContent,document.querySelector('#v-cplt').textContent,T.join(' / '),LP.vue.scene.children.length,LP.vue.r.info.memory.geometries].join(' | ') }})()"""); print(n,dep,r)
    print('erreurs',len(err)); b.close()
