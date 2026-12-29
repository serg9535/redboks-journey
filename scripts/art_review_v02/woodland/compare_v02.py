"""Palette review using the exact same setup and mock as V01; never rewrite V01."""
from pathlib import Path
src=Path(__file__).with_name('compare.py')
exec(compile(src.read_text(encoding='utf-8-sig').split('old=mock(',1)[0],str(src),'exec'))
old=mock(OUT/'forest-arena.png')
new=mock(OUT/'forest-arena-v02.png')
new.save(OUT/'woodland-layout-mock-v02.png')
w=2024;h=780;sheet=Image.new('RGB',(w,h),(249,247,237));d=ImageDraw.Draw(sheet)
d.text((24,12),'Redbok  |  \u0434\u0432\u0435 \u043f\u0430\u043b\u0438\u0442\u0440\u044b \u043b\u0435\u0441\u043d\u043e\u0439 \u0430\u0440\u0435\u043d\u044b',font=font(35,True),fill=ink)
d.text((24,58),'\u041e\u0434\u043d\u0430 \u0433\u0435\u043e\u043c\u0435\u0442\u0440\u0438\u044f, \u043c\u0430\u0441\u0448\u0442\u0430\u0431 \u0438 \u0442\u0435 \u0436\u0435 \u0433\u0435\u0440\u043e\u0438. \u041c\u0430\u043a\u0435\u0442, \u043d\u0435 \u0441\u043a\u0440\u0438\u043d\u0448\u043e\u0442.',font=font(22),fill=(76,84,66))
for left,label,image in [(24,'V01  |  \u041c\u042f\u0413\u041a\u0410\u042f \u041e\u041b\u0418\u0412\u041a\u041e\u0412\u0410\u042f \u041f\u0410\u041b\u0418\u0422\u0420\u0410',old),(1040,'V02  |  \u0421\u041e\u041b\u041d\u0415\u0427\u041d\u0410\u042f \u041b\u0415\u0421\u041d\u0410\u042f \u041f\u041e\u041b\u042f\u041d\u0410',new)]:
    d.text((left,94),label,font=font(24,True),fill=(58,72,48));sheet.paste(image,(left,130));d.rectangle((left-1,129,left+960,770),outline=(189,193,166),width=2)
sheet.save(OUT/'forest-palette-comparison.png')
print('PNG dimensions:',Image.open(OUT/'forest-arena-v02.png').size,sheet.size)
