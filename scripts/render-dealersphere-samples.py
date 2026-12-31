"""Render the captured DealerSphere print document tree to public, fictional A4 PDFs.

Usage: python scripts/render-dealersphere-samples.py /tmp/tree.json dealersphere/samples
Requires reportlab, PyMuPDF and Pillow; no production API or credentials.
This is a layout adaptation, not Chromium/browser print output.
"""
import io, json, sys
from pathlib import Path
from reportlab.pdfgen import canvas
from reportlab.lib.pagesizes import A4
from reportlab.lib.colors import HexColor, Color, white
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
import fitz
from PIL import Image

src, dest = Path(sys.argv[1]), Path(sys.argv[2])
dest.mkdir(parents=True, exist_ok=True)
docs=json.loads(src.read_text())
fontdir=Path("/usr/share/fonts/truetype/dejavu")
pdfmetrics.registerFont(TTFont("DemoSans",str(fontdir/"DejaVuSans.ttf")))
pdfmetrics.registerFont(TTFont("DemoSansBold",str(fontdir/"DejaVuSans-Bold.ttf")))
W,H=A4
M=33
CW=W-2*M
INK=HexColor("#252525")
MUTED=HexColor("#545454")
GOLD=HexColor("#86651e")
LINE=HexColor("#d8d3c7")
PALE=HexColor("#f5f1e6")
def kids(node): return node["children"]
def flatten(node): return node["text"]+"".join(flatten(x) for x in kids(node))
def font(bold): return "DemoSansBold" if bold else "DemoSans"
def size(text,sz,bold=False): return pdfmetrics.stringWidth(str(text),font(bold),sz)
def wrap(text,sz,width,bold=False):
    result=[]
    for para in str(text).split("\n"):
        line=""
        for word in para.split(" "):
            if size((line+" "+word).strip(),sz,bold)<=width:
                line=(line+" "+word).strip()
            else:
                if line: result.append(line)
                line=word
                while size(line,sz,bold)>width:
                    i=1
                    while i<len(line) and size(line[:i+1],sz,bold)<=width:i+=1
                    result.append(line[:i]); line=line[i:]
        result.append(line)
    return result

class Layout:
    def __init__(self, output, scale=1.0):
        self.c=canvas.Canvas(output,pagesize=A4,pageCompression=1)
        self.y=H-M;self.s=scale
    def draw(self,text,x,y,sz=10,bold=False,color=INK,align="left"):
        c=self.c;c.setFont(font(bold),sz);c.setFillColor(color)
        (c.drawRightString if align=="right" else c.drawCentredString if align=="center" else c.drawString)(x,y,str(text))
    def text(self,text,x,y,width,sz=10,bold=False,color=INK,align="left",leading=None):
        leading=leading or sz*1.28
        lines=wrap(text,sz,width,bold)
        for line in lines:
            self.draw(line,x,y,sz,bold,color,align);y-=leading
        return y
    def line(self,x0,y,x1,color=LINE,width=.65):
        self.c.setStrokeColor(color);self.c.setLineWidth(width);self.c.line(x0,y,x1,y)
    def rect(self,x,y,w,h,fill=PALE,stroke=None):
        self.c.setFillColor(fill)
        if stroke:self.c.setStrokeColor(stroke);self.c.setLineWidth(.6)
        self.c.rect(x,y,w,h,fill=1,stroke=int(stroke is not None))
    def header(self,n):
        identity,meta=kids(n)
        left=M;top=self.y
        self.draw("DEMO / SAMPLE DOCUMENT",left,top,8,True,GOLD)
        top-=20
        y=self.text(flatten(kids(identity)[0]),left,top,CW*.62,16,True)
        y=self.text(flatten(kids(identity)[1]),left,y-3,CW*.62,9,color=MUTED)
        r=top
        for idx,item in enumerate(kids(meta)):
            r=self.text(flatten(item).upper() if idx==0 else flatten(item),W-M,r,CW*.34,9 if idx else 10,idx<2,GOLD if idx==0 else INK,"right")
        self.y=min(y,r)-7
        self.line(M,self.y,W-M,GOLD,1.6)
        self.y-=21
    def grid(self,n):
        cols=2 if "transfer-fields" in n["cls"] else 3
        width=(CW-(cols-1)*14)/cols
        row=[]
        def flush():
            if not row:return
            start=self.y;bottom=start
            for i,(cell,wide) in enumerate(row):
                x=M+i*(width+14);cw=CW if wide else width
                label,value=kids(cell)
                yy=self.text(flatten(label).upper(),x,start,cw,7.5*self.s,color=MUTED)
                yy=self.text(flatten(value),x,yy-1,cw,9.3*self.s,True)
                bottom=min(bottom,yy)
            self.y=bottom-5*self.s
            row.clear()
        for cell in kids(n):
            wide="wide" in cell["cls"]
            if wide:flush()
            row.append((cell,wide))
            if wide or len(row)==cols:flush()
        flush()
    def table(self,n):
        ratio=[.31,.19,.31,.19] if "price-table" in n["cls"] else [.25,.21,.32,.22] if "booking-table" in n["cls"] else ([.15,.20,.16,.27,.22] if len(kids(kids(kids(n)[0])[0]))==5 else [.17,.61,.22])
        widths=[r*CW for r in ratio]
        rows=[("head",kids(kids(n)[0])[0])]+[("body",r) for r in kids(kids(n)[1])]
        for group in kids(n)[2:]:
            if group["tag"]=="tfoot": rows.extend(("foot",r) for r in kids(group))
        for kind,row in rows:
            cells=kids(row)
            head=kind=="head"; foot=kind=="foot"
            spans=[int(cell.get("colSpan",1)) for cell in cells]
            assert sum(spans)==len(widths),(n["cls"],spans)
            cell_widths=[];col=0
            for span in spans:
                cell_widths.append(sum(widths[col:col+span]));col+=span
            sz=(8.1 if head else 9.1)*self.s
            all_lines=[wrap(flatten(cell),sz,cell_widths[j]-10,head or foot or "docket-amount" in cell["cls"]) for j,cell in enumerate(cells)]
            height=max(len(l) for l in all_lines)*sz*1.23+9*self.s
            x=M
            for j,cell in enumerate(cells):
                width=cell_widths[j]
                self.rect(x,self.y-height,width,height,PALE if head or foot else white,LINE)
                isnum="docket-amount" in cell["cls"]
                for k,line in enumerate(all_lines[j]):
                    self.draw(line,x+width-5 if isnum else x+5,self.y-5-sz-k*sz*1.23,sz,head or foot or isnum,GOLD if head else INK,"right" if isnum else "left")
                x+=width
            self.y-=height
        self.y-=11*self.s
    def total(self,n):
        left,right=kids(n); height=25*self.s
        self.rect(M,self.y-height,CW,height,PALE,LINE)
        self.rect(M,self.y-height,3,height,HexColor("#b58e36"))
        self.draw(flatten(left),M+10,self.y-height+height*.34,11*self.s,True)
        self.draw(flatten(right),W-M-10,self.y-height+height*.31,13*self.s,True,INK,"right")
        self.y-=height+13*self.s
    def node(self,n):
        cls=n["cls"]
        if "docket-fields" in cls:self.grid(n)
        elif n["tag"]=="table":self.table(n)
        elif cls=="docket-total":self.total(n)
        elif cls in ("docket-note","docket-amount-words"):
            self.y=self.text(flatten(n),M,self.y,CW,8.4*self.s,cls=="docket-amount-words",MUTED)-5*self.s
    def section(self,n):
        title,*contents=kids(n)
        self.y-=7*self.s
        self.draw(flatten(title).upper(),M,self.y,9*self.s,True,GOLD)
        self.y-=5*self.s
        self.line(M,self.y,W-M,HexColor("#baa87c"))
        self.y-=13*self.s
        for item in contents:self.node(item)
    def signatures(self,n):
        gap=22;count=len(kids(n));width=(CW-(count-1)*gap)/count
        self.y-=23*self.s
        for i,label in enumerate(kids(n)):
            x=M+i*(width+gap);self.line(x,self.y,x+width,MUTED)
            self.text(flatten(label),x+width/2,self.y-13,width,8.3*self.s,color=MUTED,align="center")
        self.y-=22
    def render(self,tree):
        for n in kids(tree):
            cls=n["cls"]
            if n["tag"]=="header":self.header(n)
            elif cls=="docket-title":
                self.y=self.text(flatten(n),M,self.y,CW,16,True)-2
            elif cls=="docket-meta":
                self.y=self.text(flatten(n),M,self.y,CW,9,color=MUTED)-5
            elif cls=="docket-badges":
                x=M
                for b in kids(n):
                    t=flatten(b);w=size(t,8,True)+14
                    self.rect(x,self.y-9,w,15,PALE,HexColor("#c1ab74"));self.draw(t,x+7,self.y-4,8,True,GOLD);x+=w+7
                self.y-=18
            elif n["tag"]=="section":self.section(n)
            elif "docket-signatures" in cls:self.signatures(n)
            else:self.node(n)
        if self.y<54:return False
        self.c.saveState()
        self.c.setFillColor(Color(.6,.48,.24,alpha=.075));self.c.setFont("DemoSansBold",55)
        self.c.translate(W/2,H/2);self.c.rotate(34);self.c.drawCentredString(0,0,"DEMO ONLY");self.c.restoreState()
        self.line(M,44,W-M,LINE)
        self.draw("Illustrative sample • fictitious data • not valid for transactions",M,31,8,False,MUTED)
        self.draw("DealerSphere ERP",W-M,31,8,True,GOLD,"right")
        self.c.showPage();self.c.save();return True

for slug,tree in docs.items():
    if len(sys.argv)>3 and slug not in sys.argv[3:]:continue
    path=dest/(slug+".pdf")
    for scale in (1.0,.96,.92,.88,.84,.80):
        out=io.BytesIO();renderer=Layout(out,scale)
        renderer.c.setTitle("DealerSphere demo - "+slug.replace("-"," ").title())
        renderer.c.setAuthor("Next Dimension Customs")
        if renderer.render(tree):
            path.write_bytes(out.getvalue());break
    else: raise RuntimeError("Could not fit "+slug+" onto one A4 page")
    with fitz.open(path) as pdf:
        assert len(pdf)==1
        page=pdf[0];text=page.get_text()
        assert "DEMO ONLY" in text and "not valid for transactions" in text and "NOT REGISTERED" in text
        if slug=="sale-docket":
            for expected in ("Payment date","Receipt / transaction","REC0000001","TRAN0000001","REC0000002","REC0000003","Advance Booking","28/12/2026","30/12/2026","Total received","₹91,736.00","₹5,000.00","₹43,368.00","₹0.00"):
                assert expected in " ".join(text.split()),(slug,expected)
            assert text.count("₹91,736.00")>=3, "Final sale price, actually received and receipt total must reconcile"
        for word in page.get_text("words"):
            assert 0<=word[0] and 0<=word[1] and word[2]<=page.rect.width and word[3]<=page.rect.height,(slug,word)
        pix=page.get_pixmap(matrix=fitz.Matrix(1.65,1.65),alpha=False)
        img=Image.frombytes("RGB",(pix.width,pix.height),pix.samples)
        img.save(dest/(slug+".webp"),quality=88,method=6)
        print(f"{slug}: one page, scale={scale}, {path.stat().st_size} bytes")
