from PIL import Image
import numpy as np, json, os
NOMES=dict(sA='calabresa pepperoni salame presunto bacon cebola tomate manjericao alho champignon ovo palmito ervilha milho brocolis escarola'.split(),
 sB='camarao aliche frango carneseca atum lombo peru hamburguer calabresamoida bolonhesa batata pimenta gorgonzola parmesao provolone catupiry'.split(),
 sC='banana morango goiabada coco granulado chocolate chocobranco doceleite condensado canela barbecue derretida ralada oregano tomateiro massa'.split())
os.makedirs('sp',exist_ok=True)
for s,ns in NOMES.items():
    i=Image.open(s+'.png').convert('RGBA')
    for k,n in enumerate(ns):
        c=i.crop((k%4*512,k//4*512,k%4*512+512,k//4*512+512));a=np.array(c.getchannel('A'));m=a>24
        # borda da celula tem de estar vazia, senao vazou
        v=int(m[0].sum()+m[-1].sum()+m[:,0].sum()+m[:,-1].sum())
        ys,xs=np.where(m);bb=(xs.min(),ys.min(),xs.max()+1,ys.max()+1);c=c.crop(bb);c.save(f'sp/{n}.png');print(n,c.size,'VAZOU' if v else '',end=' | ')
for b in ('mussa','molho','choco'):
    i=Image.open(b+'.png').convert('RGBA');m=np.array(i.getchannel('A'))>128;ys,xs=np.where(m);print(b,xs.min(),xs.max(),ys.min(),ys.max())
