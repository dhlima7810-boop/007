from PIL import Image, ImageFilter
import numpy as np, os, json
O='../assets/img/pizza';os.makedirs(O,exist_ok=True)
exec(open('recorta.py').read().split("os.makedirs")[0])
ns=NOMES['sA']+NOMES['sB']+NOMES['sC'];C=224
at=Image.new('RGBA',(8*C,6*C))
for k,n in enumerate(ns):
    i=Image.open(f'sp/{n}.png');f=(C-8)/max(i.size);i=i.resize((round(i.width*f),round(i.height*f)),Image.LANCZOS)
    at.paste(i,(k%8*C+(C-i.width)//2,k//8*C+(C-i.height)//2))
at.save(O+'/ingredientes.webp',quality=82,method=6);json.dump(ns,open('nomes.json','w'))
# bases: mesmo recorte quadrado, disco ocupando 98%
box=(1024-888+0,1027-888,1024+888,1027+888)
B={b:Image.open(b+'.png').convert('RGBA').crop(box) for b in ('mussa','molho','choco')}
a=[np.asarray(B[b].convert('RGB')).astype(float) for b in ('mussa','molho','choco')]
d=np.abs(a[0]-a[2]).max(-1)
m=Image.fromarray(np.where(d>46,255,0).astype('uint8')).filter(ImageFilter.MaxFilter(15)).filter(ImageFilter.MinFilter(15))
y,x=np.mgrid[0:1776,0:1776];r=np.hypot(x-888,y-888)/888
m=np.asarray(m).astype(float)*(r<.86);m[r<.66]=255
m=np.asarray(Image.fromarray(m.astype('uint8')).filter(ImageFilter.GaussianBlur(5))).astype(float)[...,None]/255
L=a[2].mean(-1,keepdims=True);n=np.clip((L-60)/110,0,1)
def tinge(esc,cla):
    esc,cla=np.array(esc),np.array(cla);return Image.fromarray(np.concatenate([np.clip(a[2]*(1-m)+(esc+(cla-esc)*n**.75)*m,0,255),np.asarray(B['choco'])[...,3:]],-1).astype('uint8'))
B['creme']=tinge((205,176,122),(255,246,222));B['doce']=tinge((150,78,22),(238,172,92))
for b,i in B.items(): i.resize((880,880),Image.LANCZOS).save(f'{O}/base-{b}.webp',quality=80,method=6);i.resize((1200,1200),Image.LANCZOS).save(f'base-{b}.png')
