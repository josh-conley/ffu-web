import sys, zipfile, re, json
import xml.etree.ElementTree as ET
NS={'m':'http://schemas.openxmlformats.org/spreadsheetml/2006/main','r':'http://schemas.openxmlformats.org/officeDocument/2006/relationships'}
def col(ref):
    n=0
    for ch in re.match(r'[A-Z]+',ref).group(): n=n*26+ord(ch)-64
    return n-1
def read(path):
    z=zipfile.ZipFile(path)
    shared=[]
    if 'xl/sharedStrings.xml' in z.namelist():
        for si in ET.fromstring(z.read('xl/sharedStrings.xml')).findall('m:si',NS):
            shared.append(''.join(t.text or '' for t in si.iter('{%s}t'%NS['m'])))
    wb=ET.fromstring(z.read('xl/workbook.xml'))
    rels=ET.fromstring(z.read('xl/_rels/workbook.xml.rels'))
    target={r.get('Id'):r.get('Target') for r in rels}
    out={}
    for s in wb.find('m:sheets',NS):
        name=s.get('name'); rid=s.get('{%s}id'%NS['r'])
        t=target[rid]; t=t if t.startswith('xl/') else 'xl/'+t.lstrip('/')
        root=ET.fromstring(z.read(t)); rows=[]
        for row in root.iter('{%s}row'%NS['m']):
            cells={}
            for c in row.findall('m:c',NS):
                v=c.find('m:v',NS); typ=c.get('t')
                if typ=='inlineStr':
                    val=''.join(x.text or '' for x in c.iter('{%s}t'%NS['m']))
                elif v is None: continue
                elif typ=='s': val=shared[int(v.text)]
                else: val=v.text
                cells[col(c.get('r'))]=val
            if cells:
                w=max(cells)+1; rows.append([cells.get(i,'') for i in range(w)])
        out[name]=rows
    return out
if __name__=='__main__':
    data=read(sys.argv[1])
    json.dump(data, sys.stdout)
