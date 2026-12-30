import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read = path => readFileSync(new URL('../'+path, import.meta.url),'utf8');
for (const page of ['index.html','iphone/index.html']) {
  test(page+' has current World Flight controls and one-off pricing',()=>{
    const copy = read(page).split('<section id="world-flight"')[1].split('</section>')[0];
    for (const label of ['Fly anywhere → Oxford → Final approach','Fly anywhere → New York → Final approach',
      '£4.99 UK or $4.99 US, paid once.', 'No subscription', 'EGTK EGBB', 'EGTK EGPH', 'EGTK EGGD', 'Find → Arrival']) {
      assert.ok(copy.includes(label),label);
    }
    assert.ok(!copy.includes('World flight →'));
    assert.match(copy, /id="wf-store"[^>]+https:\/\/apps\.apple\.com\/app\/apple-store\/id6847284000\?pt=120290037&amp;ct=web-wf-(home|phone)&amp;mt=8/);
  });
}
test('Touchdown result keeps the free flight and links to the optional route guide',()=>{
  const html=read('touchdown/index.html');
  const result=html.split('<div id="results" hidden>')[1].split('</div>')[0];
  assert.ok(result.includes('Fly this 747 free'));
  assert.ok(result.includes('../iphone/?ct=web-touchdown#world-flight'));
  assert.ok(result.includes('£4.99 UK or $4.99 US once.'));
  assert.ok(read('campaign.js').includes(' web-touchdown '));
  assert.ok(!html.includes('<style>'), 'Respect the game content security policy');
});
