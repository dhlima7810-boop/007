from PIL import Image
import numpy as np
O='../assets/img/pizza/'
r=Image.open(O+'f-refri.webp').convert('RGBA');a=np.asarray(r).astype(float);rgb=a[...,:3];L=rgb.mean(-1)
# so o liquido: mede quanto o pixel e escuro e quente
w=np.clip((150-L)/60,0,1)[...,None]
yy=np.arange(a.shape[0])/a.shape[0]
def cor(n,esc,cla,f=1.):
    g=np.clip(L/150,0,1)[...,None]**.55
    novo=np.array(esc)+(np.array(cla)-np.array(esc))*g
    # tira o tom ambar que sobra nos gelos
    cinza=L[...,None]*.55+novo*.45
    out=novo*w+(cinza*.45+rgb*.55)*(1-w)
    Image.fromarray(np.concatenate([np.clip(out,0,255),a[...,3:]],-1).astype('uint8')).save(O+f'f-{n}.webp',quality=82,method=6)
cor('guarana',(120,52,4),(246,176,58));cor('laranja',(196,74,0),(255,160,40));cor('uva',(46,8,66),(160,70,190));cor('agua',(120,150,165),(240,250,255))
o=Image.new('RGB',(1000,420),(59,6,12))
for i,n in enumerate(('refri','guarana','laranja','uva','agua')):
    m=Image.open(O+f'f-{n}.webp').convert('RGBA').resize((200,343));o.paste(m,(i*200,40),m)
o.save('v.jpg')
