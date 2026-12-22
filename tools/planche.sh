# planche.sh nom "js1" "js2"...
n=$1; shift; python3 capture.py ${PAGE:-essai.html} ../build/vues/$n.png "$@" 2>&1 | grep -v "404\|agent-proxy\|accounts.google\|^If a host\|^Allowed\|^Use the Read"
python3 - "$n" $# <<'P'
import cv2,numpy as np,sys,os
n,k=sys.argv[1],int(sys.argv[2]); I=[cv2.imread(f'../build/vues/{n}_{i}.png') for i in range(k)]; f=float(os.environ.get('F','.75')); cv2.imwrite(f'../build/vues/{n}.png',np.hstack([cv2.resize(i,None,fx=f,fy=f,interpolation=cv2.INTER_AREA) for i in I]))
P
