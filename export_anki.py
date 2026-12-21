"""Optional Anki package export. Run node pack.cjs --standard cards.json first."""
import json
import sys
from html import escape
from pathlib import Path
import genanki

STYLE = """
.card{font-family:system-ui,sans-serif;color:#143936;background:#f4f8f4;font-size:19px;
line-height:1.7;padding:21px;margin:auto;max-width:600px;text-align:left;overflow-wrap:anywhere}
small{color:#156960;font-weight:700;font-size:.78em;letter-spacing:.06em}
article{background:#fff;padding:22px;margin:12px 0;border-radius:15px;border:1px solid #d3e3da}
strong{display:block;font-size:1.28em;color:#086359}p{margin:6px 0 16px}
.nightMode article{background:#153733;color:#edf6ed}.nightMode small,.nightMode strong{color:#98e6c9}
"""
FRONT = '<small>{{Unit}}　·　{{ID}}</small><article>{{Cue}}</article>'
BACK = '{{FrontSide}}<article id="answer"><strong>{{Term}}</strong><p>{{Scene}}</p><small>見分け方</small><p>{{Contrast}}</p></article>'


def export(source, target, series):
    if target.suffix != '.apkg' or target.exists():
        raise ValueError('Choose an unused .apkg path')
    if not series or len(series) > 60 or any(c in series for c in '<>\n\r\t:'):
        raise ValueError('Use a short, distinct series name')
    with source.open(encoding='utf-8') as handle:
        cards = json.load(handle)
    if not isinstance(cards, list) or not 1 <= len(cards) <= 240:
        raise ValueError('Pass the JSON output from pack.cjs')
    model = genanki.Model(1835274093, 'Sukima Recall v1',
        fields=[{'name': x} for x in ('ID','Unit','Cue','Term','Scene','Contrast')],
        templates=[{'name': '用語を思い出す', 'qfmt': FRONT, 'afmt': BACK}], css=STYLE)
    names = {'alg':'基礎理論','sys':'システム','net':'ネットワーク','db':'データベース',
             'sec':'情報セキュリティ','pm':'マネジメント','biz':'ストラテジ'}
    decks = {}
    seen = set()
    for c in cards:
        group = c['group']
        values = [c[k] for k in ('id','title','cue','term','scene','contrast')]
        if not all(isinstance(v,str) and v.strip() and len(v)<=240 and '\x1f' not in v for v in values):
            raise ValueError('Invalid fields')
        if c['id'] in seen or c['term'].lower() in c['cue'].lower():
            raise ValueError('Duplicate ID or revealed answer')
        seen.add(c['id'])
        deck_name = 'すきまAP::'+series+'::'+names[group]
        if group not in decks:
            # A stable per-series identifier keeps local editions separate.
            import zlib
            number = 1000000000 + zlib.crc32(deck_name.encode()) % 1000000000
            decks[group] = genanki.Deck(number, deck_name)
        guid = genanki.guid_for('sukima-recall-v1', series, group, c['term'])
        decks[group].add_note(genanki.Note(model=model, fields=[escape(v) for v in values],
                                          tags=['sukima::'+group], guid=guid))
    genanki.Package(list(decks.values())).write_to_file(str(target))
    print(len(seen), 'cards in', len(decks), 'subdecks')


if __name__ == '__main__':
    if len(sys.argv) != 4:
        raise SystemExit('python export_anki.py cards.json output.apkg series-name')
    export(Path(sys.argv[1]), Path(sys.argv[2]), sys.argv[3])
