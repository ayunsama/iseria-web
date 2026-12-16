"""Run with python tests/card-audit.py /path/to/iseria-card. Requires Pillow and PyYAML."""
import base64, json, sys
from pathlib import Path
from collections import Counter
import yaml
from PIL import Image

src = Path(sys.argv[1])
data = Path(__file__).resolve().parents[1] / 'adventure/data'
def read(p):
    return json.loads(p.read_text(encoding='utf-8-sig'))
im=Image.open(src/'伊瑟利亚大陆3.9.png')
im.load()
card=json.loads(base64.b64decode(im.info['ccv3']))['data']
entries=card['character_book']['entries']
web=list(read(data/'card39.json')['entries'].values())
def book(rows,convert=False):
    def text(x):
        s=x['content']
        if convert and x['comment'] in ['[奥义获取]','[权能获取]']:
            s=s.replace('var top =','var primaryAttr =').replace('${top}','${primaryAttr}')
        return x['comment'],s
    return Counter(map(text,rows))
assert book(entries,True)==book(web)
print('世界书标题与正文',len(entries),'原样一致',sum((book(entries)&book(web)).values()))
assert card['first_mes'].strip()=='<首页>'
opens=read(data/'openings39.json')
assert len(opens)==len(card['alternate_greetings'])==9
for row,s in zip(opens,card['alternate_greetings']):
    assert row['initial']==yaml.safe_load(s.split('<initvar>')[1].split('</initvar>')[0])
    assert row['text']==s.split('<content>')[1].split('</content>')[0].strip()
print('首页标记 1，剧情和初始数据 9')
preset=read(data/'preset51.json')
assert preset==read(src/'伊瑟利亚专属预设5.1.json')
print('5.1 预设全文一致，提示词',len(preset['prompts']))
audit=(Path(__file__).parent/'card-audit.md').read_text()
for label,rows,key in [('正则',card['extensions']['regex_scripts'],'scriptName'),('脚本',card['extensions']['tavern_helper']['scripts'],'name')]:
    for row in rows:
        assert '| '+row[key]+' |' in audit,row[key]
    print(label,'对照表包含',len(rows),'项')
