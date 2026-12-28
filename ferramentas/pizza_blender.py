"""python pizza.py textura.png ini fim passo total largura amostras saida
p 0..0.55: pizza de frente, gira e deita. 0.58..1: a fatia sobe e o queijo estica."""
import bpy,math,sys,os,time
import numpy as np
from mathutils import Vector,Euler,Matrix
tex,ini,fim,passo,tot,w,am,out=sys.argv[1],*map(int,sys.argv[2:8]),sys.argv[8]
os.makedirs(out,exist_ok=True)
S=lambda a,b,x:(lambda t:t*t*(3-2*t))(max(0,min(1,(x-a)/(b-a))))
bpy.ops.wm.read_factory_settings(use_empty=True); sc=bpy.context.scene; col=sc.collection
img=bpy.data.images.load(os.path.abspath(tex)); TW,TH=img.size
px=np.array(img.pixels[:],dtype=np.float32).reshape(TH,TW,4)
if True:
    al=px[...,3:];px[...,:3]=px[...,:3]*al+np.array([.55,.33,.14],dtype=np.float32)*(1-al)
lum=px[...,:3]@np.array([.3,.55,.15],dtype=np.float32)
def borra(a,k):
    c=np.cumsum(np.pad(a,((k,k),(0,0)),'edge'),0);a=(c[2*k-1:]-np.vstack([np.zeros((1,a.shape[1])),c[:-2*k]]))[:a.shape[0]]/(2*k)
    c=np.cumsum(np.pad(a,((0,0),(k,k)),'edge'),1);return (c[:,2*k-1:]-np.hstack([np.zeros((a.shape[0],1)),c[:,:-2*k]]))[:,:a.shape[1]]/(2*k)
det=borra(lum,3)-borra(lum,40); alto=os.path.splitext(tex)[0]+'_h.png'
if os.path.exists(alto):
    h=bpy.data.images.load(os.path.abspath(alto)); H=borra(np.array(h.pixels[:],dtype=np.float32).reshape(h.size[1],h.size[0],4)[...,0],5)
else: H=None
def amostra(a,x,y): return a[np.clip(((y+1)/2*(a.shape[0]-1)).astype(int),0,a.shape[0]-1),np.clip(((x+1)/2*(a.shape[1]-1)).astype(int),0,a.shape[1]-1)]
def principled(nome,cor,r=.5,sss=0,coat=0,tx=None,bump=0):
    m=bpy.data.materials.new(nome);m.use_nodes=True;n=m.node_tree;b=n.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value=(*cor,1);b.inputs['Roughness'].default_value=r;b.inputs['Subsurface Weight'].default_value=sss
    b.inputs['Subsurface Radius'].default_value=(.9,.5,.2);b.inputs['Subsurface Scale'].default_value=.05;b.inputs['Coat Weight'].default_value=coat;b.inputs['Coat Roughness'].default_value=.18
    if tx: 
        t=n.nodes.new('ShaderNodeTexImage');t.image=tx;n.links.new(t.outputs['Color'],b.inputs['Base Color'])
        if bump:
            bw=n.nodes.new('ShaderNodeBump');bw.inputs['Strength'].default_value=bump;bw.inputs['Distance'].default_value=.02
            n.links.new(t.outputs['Color'],bw.inputs['Height']);n.links.new(bw.outputs['Normal'],b.inputs['Normal'])
    return m
mt=principled('topo',(1,1,1),.38,.06,.28,img,.35);mm=principled('massa',(.72,.42,.17),.75,.1);mi=principled('miolo',(.9,.72,.42),.8,.2);mq=principled('queijo',(.16,.05,.02) if 'sensacao' in tex else (1,.86,.52),.22,.25,.6)
mq.node_tree.nodes['Principled BSDF'].inputs['Emission Color'].default_value=(1,.7,.3,1);mq.node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value=0 if 'sensacao' in tex else .22
R=1.;K=230;A=720;F=A//8;a0=int(A*(1.0-.0625)) # fatia centrada em -90 graus (para a camera)
off=-math.pi/2-math.pi*2/16
def perfil(r):
    u=np.clip((r-.77)/.225,0,1)
    return .05+.115*np.sin(u*math.pi)**.75*np.where(u>.0,1,0)
def setor(nome,i0,i1):
    idx=np.arange(i0,i1+1);n=len(idx);t=off+idx*2*math.pi/A;r=np.linspace(0,1,K+1)
    rr,tt=np.meshgrid(r,t,indexing='ij');x=rr*np.cos(tt);y=rr*np.sin(tt)
    on=1+.012*np.sin(tt*5+1)+.008*np.sin(tt*11);z=perfil(rr)*(1+.09*np.sin(tt*9)*np.sin(np.clip((rr-.77)/.23,0,1)*math.pi))+.05*amostra(det,x,y)*np.clip((.99-rr)/.05,0,1)
    if H is not None: z=z+.038*amostra(H,x,y)*(rr<.9)
    X,Y=x*on*R,y*on*R
    vs=np.stack([X,Y,z],-1).reshape(-1,3).tolist();uv=np.stack([(x*.972+1)/2,(y*.972+1)/2],-1).reshape(-1,2)
    fs=[];mats=[]
    for k in range(K):
        for j in range(n-1): fs.append((k*n+j,(k+1)*n+j,(k+1)*n+j+1,k*n+j+1));mats.append(0)
    b=len(vs)
    for j in range(n): vs.append((X[K,j]*.985,Y[K,j]*.985,.0));
    c=len(vs);vs.append((0,0,0))
    for j in range(n-1): fs.append((K*n+j,b+j,b+j+1,K*n+j+1));mats.append(1);fs.append((c,b+j+1,b+j));mats.append(1)
    full=(i1-i0)==A
    if not full:
        for j,s in ((0,1),(n-1,-1)):
            e=len(vs)
            for k in range(K+1): vs.append((X[k,j]*.985,Y[k,j]*.985,0))
            for k in range(K): 
                f=(k*n+j,e+k,e+k+1,(k+1)*n+j);fs.append(f if s>0 else f[::-1]);mats.append(2)
    me=bpy.data.meshes.new(nome);me.from_pydata(vs,[],fs);me.update();l=me.uv_layers.new();uvv=np.zeros((len(vs),2));uvv[:len(uv)]=uv
    li=np.zeros(len(me.loops),dtype=int);me.loops.foreach_get('vertex_index',li);l.data.foreach_set('uv',uvv[li].ravel())
    for m in (mt,mm,mi): me.materials.append(m)
    me.polygons.foreach_set('material_index',mats);me.polygons.foreach_set('use_smooth',[m<2 for m in mats]);me.update()
    o=bpy.data.objects.new(nome,me);col.objects.link(o);return o
pai=bpy.data.objects.new('pai',None);giro=bpy.data.objects.new('giro',None);col.objects.link(pai);col.objects.link(giro);giro.parent=pai
resto=setor('resto',F,A);fatia=setor('fatia',0,F)
for o in (resto,fatia):o.parent=giro
rng=np.random.default_rng(7);FIOS=[]
for lado,ang in ((0,off),(1,off+2*math.pi/8)):
    Q=15 if lado==0 else 5
    for q in range(Q): FIOS.append((ang,.10+.74*(q+rng.uniform(-.42,.42)*(Q>5))/(Q-1),rng.uniform(.010,.034)*(1 if Q>5 else .5),rng.uniform(.75,1.15)))
def fios(p,mf):
    if p<=.01:return None
    vs=[];fs=[];N=12;M=26
    for ang,r,g,res in FIOS:
        q=p/res
        if q>1: q=1
        a=Vector((r*math.cos(ang),r*math.sin(ang),.085));b=mf@a
        d=(b-a).length;ro=g*(1/(1+2.2*d))+.002;quebra=S(.86,1.0,p)*(res<.95)
        base=len(vs);t=(b-a).normalized();u=t.orthogonal().normalized();v=t.cross(u)
        for k in range(M+1):
            s=k/M;c=a.lerp(b,s)-Vector((0,0,1))*(.11*d*math.sin(math.pi*s))
            rr=ro*(1+1.7*math.exp(-s*M/3.4)+1.7*math.exp(-(1-s)*M/3.4))*(1-quebra*math.exp(-((s-.5)/.22)**2)*.98)
            for i in range(N):
                an=2*math.pi*i/N;vs.append(c+u*rr*math.cos(an)+v*rr*math.sin(an))
        for k in range(M):
            for i in range(N):
                j=(i+1)%N;fs.append((base+k*N+i,base+k*N+j,base+(k+1)*N+j,base+(k+1)*N+i))
    me=bpy.data.meshes.new('fios');me.from_pydata([tuple(v) for v in vs],[],fs);me.materials.append(mq)
    me.polygons.foreach_set('use_smooth',[True]*len(fs));o=bpy.data.objects.new('fios',me);col.objects.link(o);o.parent=giro;return o
def luz(loc,tam,e,cor=(1,1,1)):
    l=bpy.data.lights.new('l','AREA');l.energy=e;l.size=tam;l.color=cor;o=bpy.data.objects.new('l',l);o.location=loc
    o.rotation_euler=(-Vector(loc)).to_track_quat('-Z','Y').to_euler();col.objects.link(o)
luz((-3,-3.2,4.2),1.6,210,(1,.95,.86));luz((3.5,-1,2),1.2,60,(1,.75,.5));luz((1,3.6,2.6),2,150,(1,.86,.7))
s=sc;s.render.engine='CYCLES';s.cycles.samples=am;s.cycles.use_denoising=True;s.cycles.max_bounces=5;s.render.film_transparent=True
s.render.resolution_x=w;s.render.resolution_y=int(w*.8);s.render.image_settings.file_format='PNG';s.render.image_settings.color_mode='RGBA';s.view_settings.view_transform='Standard';s.render.use_persistent_data=True
wd=bpy.data.worlds.new('w');s.world=wd;wd.use_nodes=True;wd.node_tree.nodes['Background'].inputs[0].default_value=(1,.94,.86,1);wd.node_tree.nodes['Background'].inputs[1].default_value=.5
c=bpy.data.cameras.new('c');c.lens=56;co=bpy.data.objects.new('c',c);col.objects.link(co);co.location=(0,-5.05,0);co.rotation_euler=(math.pi/2,0,0);s.camera=co
ef=None
for q in range(ini,fim,passo):
    p=q/(tot-1);t0=time.time()
    if ef: bpy.data.objects.remove(ef,do_unlink=True)
    a=S(0,.58,p);f=S(.58,1,p)
    # inclinacao: 78 graus (quase de frente) -> 40 graus (deitada na mesa)
    pai.rotation_euler=(math.radians(80-38*a),math.radians(-12+12*a),0);pai.location=(0,0,.02-.06*f)
    giro.rotation_euler=(0,0,-math.radians(52)+math.radians(360+104)*a)
    mf=Matrix.Translation((-.05*f,-.50*f,.40*f))@Euler((math.radians(-15*f),math.radians(-6*f),math.radians(-5*f))).to_matrix().to_4x4()
    fatia.matrix_local=mf;ef=fios(f,mf)
    s.render.filepath=os.path.abspath(f'{out}/{q:03d}.png');bpy.ops.render.render(write_still=True);print('Q',q,round(time.time()-t0,1),flush=True)
