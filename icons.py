from PIL import Image,ImageDraw
im=Image.new('RGB',(1024,1024),'#212010')
d=ImageDraw.Draw(im)
d.ellipse((122,122,902,902),fill='#302210',outline='#fcc966',width=22)
g='#ffdc8d'
for y,a,b in [(269,84,66),(432,62,81),(650,91,134)]:
 d.ellipse((512-a,y-b,512+a,y+b),fill=g)
for s in [-1,1]:
 for pts in [[(42,233),(98,175),(116,175)],[(28,380),(164,346),(201,258)],[(32,417),(211,442),(242,533)],[(26,478),(161,546),(191,704)]]:
  d.line([(512+s*x,y) for x,y in pts],g,28,joint='curve')
im=im.rotate(-32,resample=Image.Resampling.BICUBIC,fillcolor='#212010')
for n in [192,512]:im.resize((n,n),Image.Resampling.LANCZOS).save('public/icon-%s.png'%n)
