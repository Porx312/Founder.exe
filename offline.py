import re,base64,pathlib as p
import os,subprocess,tempfile
tmp=tempfile.TemporaryDirectory()
root=p.Path(tmp.name)
subprocess.run(["node","node_modules/vite/bin/vite.js","build","--outDir",str(root)],env={**os.environ,"FOUNDER_SINGLE":"1","FOUNDER_OFFLINE":"1"},check=True)
html=(root/'index.html').read_text()
css=next(root.glob('assets/index*.css')).read_text()
js=next(root.glob('assets/index*.js')).read_text()
html=re.sub('<script.*?</script>|<link rel="stylesheet".*?>','',html)
html=html.replace('</head>','<style>'+css+'</style></head>').replace('</body>','<script type="module">'+js+'</script></body>')
for key in ('room','sky'):
 html=re.sub(r'(?:\./|/|\.\./)'+key+r'\.webp','data:image/webp;base64,'+base64.b64encode((root/(key+'.webp')).read_bytes()).decode(),html)
p.Path('/mnt/data/Founder.html').write_text(html)
