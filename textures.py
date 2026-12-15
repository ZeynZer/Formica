import numpy as np
from scipy.ndimage import gaussian_filter,zoom
from PIL import Image,ImageDraw,ImageFilter
import random as r
np.random.seed(2)
r.seed(2)
n=1024
def noise(k):
 a=gaussian_filter(np.random.randn(n,n),k,mode='wrap')
 return a/a.std()
def save(a,name):
 Image.fromarray(np.uint8(np.clip(a,0,255))).save('public/'+name+'.jpg',quality=94)
y,x=np.mgrid[0:n,0:n]/n
a=noise(1)*.12+noise(4)*.11+noise(17)*.12+noise(51)*.13+noise(0)*.05
d=np.zeros((n,n))
for i in range(16500):
 j,k=r.randrange(n),r.randrange(n)
 R=int(r.paretovariate(1.7)*2)%19+1
 v,u=np.mgrid[-R:R+1,-R:R+1]
 b=np.sqrt(np.clip(1-(u*u+v*v)/(R*R)+np.random.randn(*u.shape)*.1,0,1))
 d[(v+j)%n,(u+k)%n]+=b*r.uniform(.1,.8)
a+=d*.45
save((1+a[...,None])*[122,83,56]+(d-gaussian_filter(d,3,mode='wrap'))[...,None]*50,'earth')
save(90+a*90+d*58,'height')
t=abs(x-.5)
z=(y-t*.45-t**2*.46+.009*noise(38))*10
a=1+noise(6)*.03+noise(1)*.03+.22*np.sin(y*4)+.43*np.exp(-t*100)+.19*np.exp(-abs(z-np.round(z))*22)+.04*np.sin(z*45)
save(a[...,None]*[122,170,41]+y[...,None]*[27,16,5],'leaf')
W,H=4096,1024
a=np.zeros((H,W,3))
for j in range(H):
 a[j,:,:]=[45,77,47] if j>512 else [136,154,88]
im=Image.fromarray(np.uint8(a))
D=ImageDraw.Draw(im,'RGBA')
for i in range(100):
 j=r.randrange(W)
 D.line((j,650,j+r.randint(-180,180),-50),(r.randint(26,80),65,37,190),r.randint(24,118))
for i in range(8600):
 j,k=r.randrange(W),r.randrange(650)
 R=r.randrange(7,70)
 D.ellipse((j-R,k-R,j+R,k+R),r.choice([(26,53,33,150),(84,123,26,100),(195,210,60,55),(24,49,28,185),(239,240,136,35)]))
for i in range(900):
 j,k=r.randrange(W),r.randrange(540)
 R=r.randrange(3,24)
 D.ellipse((j-R,k-R,j+R,k+R),(255,255,190,r.randrange(22,155)))
a=np.asarray(im.filter(ImageFilter.GaussianBlur(7))).astype(float)
y,x=np.mgrid[:H,:W]
l=((x-2340)/290)**2+((y-280)/220)**2
save(a+np.exp(-l[...,None])*[220,168,97]+np.exp(-l[...,None]*8)*160,'woods')
