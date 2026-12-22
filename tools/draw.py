"""Draws the first letter: 256 dots wide, black and white. Writes letters/first.png."""
import math,sys
from PIL import Image,ImageDraw,ImageFont
S=6;W=256;FONT=sys.argv[1] if len(sys.argv)>1 else '/tmp/f.ttf'
parts=[]
def part(h,draw):
    im=Image.new('L',(W*S,h*S),0); d=ImageDraw.Draw(im); draw(d,lambda *a:[x*S for x in a]); parts.append(im.resize((W,h),Image.BOX).point(lambda v:255 if v>118 else 0))
def text(lines,size,lead,x=16,top=8):
    f=ImageFont.truetype(FONT,size*S)
    part(top*2+lead*len(lines),lambda d,s:[d.text((x*S,(top+i*lead)*S),l,font=f,fill=255) for i,l in enumerate(lines)])
def line(d,p,w): d.line([(x*S,y*S) for x,y in p],fill=255,width=int(w*S),joint='curve'); [d.ellipse([(x-w/2)*S,(y-w/2)*S,(x+w/2)*S,(y+w/2)*S],fill=255) for x,y in (p[0],p[-1])]
def disc(d,x,y,r,fill=255,ring=0): d.ellipse([(x-r)*S,(y-r)*S,(x+r)*S,(y+r)*S],fill=fill,outline=255 if ring else None,width=int(ring*S))
text(['Dear stranger,'],31,32,top=12)
def sky(d,s):
    disc(d,-20,48,46)
    xs=[(44,1.5),(58,2.4),(74,2.6),(90,2),(120,11),(156,9),(188,5.5),(216,5.3)]
    for i,(x,r) in enumerate(xs):
        disc(d,x,48,r)
        if i==5: line(d,[(x-16,53),(x+16,43)],1.5)
    line(d,[(74,58),(74,76)],1.5); line(d,[(74,57),(70,63)],1.5); line(d,[(74,57),(78,63)],1.5)
part(84,sky); text(['We lived on the third one.'],15,18,top=3)
def person(d,x,y,h,arms):
    r=h*.13; disc(d,x,y-h+r,r); w=max(2.2,h*.075); hip=y-h*.42; neck=y-h*.72
    line(d,[(x,neck),(x,hip)],w*1.5); line(d,[(x,hip),(x-h*.13,y)],w); line(d,[(x,hip),(x+h*.13,y)],w)
    for ax,ay in arms: line(d,[(x,neck+h*.03),(ax,ay)],w)
def people(d,s):
    g=112; line(d,[(16,g+3),(240,g+3)],2.5)
    a,b,c=(92,72),(152,66),(122,40)
    person(d,a[0],g,a[1],[(107,83),(68,52)]); person(d,b[0],g,b[1],[(137,83),(172,82)]); person(d,c[0],g,c[1],[(107,83),(137,83)])
    line(d,[(206,g),(206,62)],6)
    for x,y,r in ((206,42,20),(192,54,13),(221,54,13),(206,26,12)): disc(d,x,y,r)
    disc(d,36,g-9,7); disc(d,49,g-19,5); line(d,[(36,g-8),(49,g-19)],5); line(d,[(33,g-6),(32,g)],2.4); line(d,[(41,g-6),(42,g)],2.4); line(d,[(29,g-11),(20,g-22)],2.4); line(d,[(46,g-23),(45,g-28)],2.4); line(d,[(51,g-23),(52,g-28)],2.4)
part(126,people); text(['We looked after each other,','most of the time.'],15,18,top=3)
def helix(d,s):
    P=lambda x,ph:30+18*math.sin(x/256*math.pi*6+ph)
    for x in range(20,238,7):
        a,b=P(x,0),P(x,math.pi*.8)
        if abs(a-b)>7: line(d,[(x,a),(x,b)],1.6)
    for ph in (0,math.pi*.8): line(d,[(x,P(x,ph)) for x in range(16,241,1)],3.4)
part(60,helix); text(['This is how life was written here.'],15,18,top=3)
def wave(d,s):
    for i,x in enumerate(range(20,238,6)):
        h=4+22*abs(math.sin(i*.41)*math.cos(i*.13+.6)); line(d,[(x,32-h),(x,32+h)],2.6)
part(64,wave); text(['We made music. It had no use,','and we could not do without it.'],15,18,top=3)
text(['You had no one to ask.','You worked this out yourself,','from nothing but marks.','So whoever you are,','we already have','something in common.','','We were here. Now it is your turn.'],15,19,top=16)
text(['Made by a person and an AI,','December 2026'],11,14,top=8)
H=sum(p.height for p in parts)+8; out=Image.new('L',(W,H),0); y=4
for p in parts: out.paste(p,(0,y)); y+=p.height
d=ImageDraw.Draw(out); d.rectangle([0,0,W-1,H-1],outline=255,width=3); out=out.convert('1'); out.save('letters/first.png'); print(out.size)
