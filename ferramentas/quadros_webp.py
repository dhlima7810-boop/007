from PIL import Image
import glob,os,sys
from concurrent.futures import ProcessPoolExecutor
O='../assets/img/seq/'
def f(a):
    src,dst=a
    if os.path.exists(dst) and os.path.getmtime(dst)>os.path.getmtime(src): return
    Image.open(src).convert('RGBA').save(dst,quality=70,alpha_quality=80,method=4)
J=[]
for k in ('calabresa','marguerita','portuguesa','sensacao'):
    os.makedirs(O+k,exist_ok=True)
    for s in sorted(glob.glob(f'f_{k}/*.png')): J.append((s,O+k+'/'+os.path.basename(s)[1:-4]+'.webp'))
    if os.path.exists(k+'.png'): Image.open(k+'.png').resize((160,160),Image.LANCZOS).save(O+k+'/mini.webp',quality=80)
if __name__=='__main__':
    with ProcessPoolExecutor(2) as p: list(p.map(f,J))
    print(len(J))
