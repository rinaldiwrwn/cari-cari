# menandai suku cadang/aksesori (z=1) di seiko.json; lot jam utuh berlabel "部品取り" sengaja dipertahankan
import json,re,unicodedata
p='/home/user/cari-cari/simulasi/seiko.json';O=json.load(open(p))
suku=re.compile(r'888001|リューズ.*(セット|まとめ)|竜頭 *(SS|\d+個)|純正 *尾錠|腕時計 尾錠|純正風防|専用ブレス|(パーツ|部品) *(まとめ|$)|部品.*まとめ|まとめ.*パーツ|パーツ *(大量)?まとめ|地板|関連まとめ|コーラス用|長針|剣まとめ|カットガラス.*互換|ネコポス送料無料|ベルト/ブレスセット|温度計|時計BOX|プライスタグ|ムーブメント.*(個|点|まとめ)|SEIKO ベルト$|ブレス ベルト +SEIKO$|純正金属バンド|クロコダイル ベルト|高級メッシュバンド|扇子|歯車.*部品|キチ車',re.I)
for o in O:
    o.pop('z',None);t=re.sub(r'(部品|パーツ) ?取り?','',unicodedata.normalize('NFKC',o['t']))
    if not suku.search(t):continue
    jam_utuh=re.search(r'\d本|大量まとめ売り|大量 セット|箱付き 付属パーツ|計20点|12点 腕時計|S088$',t) or (re.search(r'\d[0-9A-Z]{3}-\d',t) and not re.search(r'用|竜頭|個|BOX',t))
    if jam_utuh and not re.search('434点|ムーブメント 文字盤|時計BOX',t):print('TETAP',t[:80]);continue
    o['z']=1;print('buang',t[:80])
open(p,'w').write('[\n'+',\n'.join(json.dumps(o,ensure_ascii=False,separators=(',',':')) for o in O)+'\n]\n')
print(sum('z' in o for o in O),'dibuang, borongan',sum('z' in o and o['b'] for o in O))
