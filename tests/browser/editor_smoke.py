from playwright.sync_api import sync_playwright, expect
from pathlib import Path
import json, sys, tempfile, os
f=Path(sys.argv[1]).resolve(); out=Path(tempfile.mkdtemp(prefix='opencarriers-browser-')); print('Test output:',out)
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),headless=True,args=['--no-sandbox'],timeout=10000)
 page=b.new_page(viewport={'width':1440,'height':1000},accept_downloads=True)
 errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
 page.set_content(f.read_text());page.get_by_role('heading',name='Label Studio').wait_for(timeout=10000)
 page.locator('img[alt*="Shipping label preview"]').wait_for();print('React mounted')
 page.get_by_label('Choose a template').select_option('parcelpoint.returns');page.get_by_role('button',name='Load template').click();page.get_by_text('Preview template loaded.',exact=False).wait_for();assert page.get_by_text('Returns — preview',exact=True).count()>=1
 page.get_by_role('button',name='Undo').click();assert page.get_by_text('Standard parcel preview',exact=True).count()>=1
 page.get_by_role('button',name='Redo').click();assert page.get_by_text('Returns — preview',exact=True).count()>=1
 page.get_by_label('Choose a template').select_option('australia-post.parcel-post.a6');page.get_by_role('button',name='Load template').click();assert page.get_by_text('Parcel Post — A6',exact=True).count()>=1
 page.get_by_label('Choose a template').select_option('generic.4x6');page.get_by_role('button',name='Load template').click()
 page.get_by_role('button',name='Select recipient',exact=True).click();page.get_by_label('x (mm)',exact=True).fill('8');page.get_by_label('x (mm)',exact=True).press('Enter');expect(page.get_by_label('x (mm)',exact=True)).to_have_value('8')
 page.get_by_role('button',name='Duplicate',exact=True).click();page.get_by_role('button',name='Delete',exact=True).click();page.get_by_role('button',name='Select recipient',exact=True).click();
 # actual pointer drag and resize
 h=page.get_by_role('button',name='Select recipient',exact=True).bounding_box();page.mouse.move(h['x']+h['width']/2,h['y']+h['height']/2);page.mouse.down();page.mouse.move(h['x']+h['width']/2+8,h['y']+h['height']/2+12,steps=4);page.mouse.up();assert float(page.get_by_label('y (mm)',exact=True).input_value())>27
 handle=page.get_by_role('button',name='Resize recipient s',exact=True).bounding_box();page.mouse.move(handle['x']+5,handle['y']+5);page.mouse.down();page.mouse.move(handle['x']+5,handle['y']+13,steps=4);page.mouse.up();assert float(page.get_by_label('height (mm)',exact=True).input_value())>6
 page.get_by_role('button',name='Undo').click();page.get_by_role('button',name='Undo').click()
 # apply JSON, export all formats, inspect data
 data={'sender':{'name':'Example Warehouse','address':'42 Example Street\nMELBOURNE VIC 3000'},'recipient':{'name':'Taylor Example','address':'123 Example Avenue\nSYDNEY NSW 2000'},'shipment':{'reference':'DEMO-001','tracking':'TEST-12345','service':'STANDARD PARCEL'}}
 page.get_by_label('JSON bindings').fill(json.dumps(data,indent=2));page.get_by_role('button',name='Apply sample data').click();page.wait_for_timeout(200)
 assert 'Taylor%20Example' in page.locator('img[alt*="Shipping label preview"]').get_attribute('src')
 for fmt in ['svg','png','pdf','zpl']:
  page.get_by_label('Export format').select_option(fmt)
  with page.expect_download(timeout=12000) as d: page.get_by_role('button',name='Export preview').click()
  d.value.save_as(str(out/f'_label_test.{fmt}'))
  print(fmt, (out/f'_label_test.{fmt}').stat().st_size)
 with page.expect_download() as d:page.get_by_role('button',name='Export JSON').click()
 d.value.save_as(str(out/'_label_test.json'));assert 'Taylor' not in (out/'_label_test.json').read_text()
 page.locator('input[type=file]').set_input_files(str(out/'_label_test.json'));page.get_by_text('Template imported.').wait_for()
 page.get_by_label('Toggle dark mode').click();assert page.locator('.os-dark').count()==1;page.get_by_label('Toggle dark mode').click()
 page.get_by_role('button',name='Select recipient',exact=True).click();page.screenshot(path=str(out/'opencarriers-label-studio-full-ui.png'),full_page=True)
 print('errors',errors);assert not errors;b.close()
