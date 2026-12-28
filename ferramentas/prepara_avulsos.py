from PIL import Image
import numpy as np, os
O='../assets/img/pizza/'
def trim(i,t=24):
    b=i.getchannel('A').point(lambda v:255*(v>t)).getbbox();return i.crop(b)
def salva(i,n,w,q=80):
    i=i.resize((w,round(w*i.height/i.width)),Image.LANCZOS);i.save(O+n+'.webp',quality=q,method=6);print(n,i.size,os.path.getsize(O+n+'.webp')//1024,'KB')
salva(trim(Image.open('letra.png').convert('RGBA')),'letreiro',1800)
salva(trim(Image.open('faixa.png').convert('RGBA')),'queijo',2000,76)
d=Image.open('sD.png').convert('RGBA');c=2048/3
for k,n in enumerate('esfiha-carne esfiha-queijo refri chopp caixa fatia tomate manjericao mussarela'.split()):
    i=trim(d.crop((int(k%3*c)+4,int(k//3*c)+4,int((k%3+1)*c)-4,int((k//3+1)*c)-4)));salva(i,'f-'+n,min(420,i.width))
for n in 'calabresa ralada cebola ovo presunto morango chocolate'.split():
    salva(Image.open(f'sp/{n}.png'),'f-'+n,300)
