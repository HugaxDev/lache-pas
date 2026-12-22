// aide aux essais : fait jouer des robots à la place des doigts et avance le temps
window.essai=(n,dep=0,ad=.9,m='meme',ks=['momo','zaza','rene','gigi'])=>{ LP.garder('tuto',true); LP.commencer({m,ks:ks.slice(0,n),ns:ks.slice(0,n).map(k=>({momo:'Momo',zaza:'Zaza',rene:'René',gigi:'Gigi',yeti:'Yéti'})[k]),loc:Array.from({length:n},(_,i)=>i),dep}); LP.robots=Array.from({length:n},(_,i)=>new LP.Robot(i,{adresse:ad,graine:5+i})); };
window.va=(s,pas=1/30)=>{ const r=LP.vue.r.render; const N=Math.round(s/pas); for(let i=0;i<N;i++){ LP.vue.r.render=i<N-1?()=>{}:r; LP.avancerDe(pas); } LP.vue.r.render=r; const p=LP.partie; return [LP.ecran,LP.enquete&&LP.enquete.phase,p.t.toFixed(1),p.altitude,p.brume.toFixed(1),p.g.map(a=>a.etat+a.y.toFixed(1)+(a.fige?'*':'')).join(' '),p.fini&&p.fini.raison].join(' | '); };
// avance sans dessiner jusqu'à ce que la condition soit vraie, puis dessine une image
window.jusqua=(cond,max=20000)=>{ const R=LP.vue.r.render; LP.vue.r.render=()=>{}; let k=0; while(!cond()&&k++<max) LP.avancerDe(1/30); LP.vue.r.render=R; LP.avancerDe(1/60); return LP.ecran+' '+(LP.enquete&&LP.enquete.phase)+' '+k; };
1;
