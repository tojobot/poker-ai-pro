const $ = (id) => document.getElementById(id);

function formatPct(v) { return `${v.toFixed(1)}%`; }
function formatMoney(v) { return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'EUR' }).format(v); }

function updatePotOdds() {
  const call = Number($('callAmount').value || 0);
  const pot = Number($('potSize').value || 0);
  const total = pot + call;
  const required = total > 0 ? (call / total) * 100 : 0;
  $('potOddsResult').innerHTML = `You need <strong>${formatPct(required)}</strong> equity to continue. Pot odds: <strong>1 : ${(pot / Math.max(call, 0.01)).toFixed(2)}</strong>.`;
}

function updateOuts() {
  const outs = Number($('outs').value || 0);
  const streets = Number($('streetsLeft').value || 2);
  const approx = streets === 2 ? Math.min(outs * 4, 100) : Math.min(outs * 2, 100);
  $('outsResult').innerHTML = `Rule-of-${streets === 2 ? '4' : '2'} estimate: <strong>${formatPct(approx)}</strong> equity.`;
}

function updateBankroll() {
  const bankroll = Number($('bankroll').value || 0);
  const buyin = Number($('buyin').value || 1);
  const bullets = bankroll / Math.max(buyin, 1);
  let tier = 'Aggressive';
  if (bullets >= 100) tier = 'Very safe';
  else if (bullets >= 50) tier = 'Solid';
  else if (bullets >= 30) tier = 'Swingy';
  $('bankrollResult').innerHTML = `You have <strong>${bullets.toFixed(1)}</strong> buy-ins. Risk profile: <strong>${tier}</strong>.`;
}

function updateEV() {
  const hands = Number($('handsPlayed').value || 0);
  const bb100 = Number($('bb100').value || 0);
  const bb = Number($('bigBlind').value || 0);
  const expected = (hands / 100) * bb100 * bb;
  $('evResult').innerHTML = `Expected profit at this pace: <strong>${formatMoney(expected)}</strong>.`;
}

function buildRangeMatrix() {
  const ranks = ['A','K','Q','J','T','9','8','7','6','5','4','3','2'];
  const premium = new Set(['AA','KK','QQ','JJ','AKs']);
  const strong = new Set(['TT','99','AQs','AJs','KQs','AKo','AQo']);
  const spec = new Set(['JTs','T9s','98s','87s','76s','A5s','KJs','QJs']);
  const matrix = $('rangeMatrix');
  matrix.innerHTML = '';
  ranks.forEach((r1, i) => {
    ranks.forEach((r2, j) => {
      const hand = i === j ? `${r1}${r2}` : i < j ? `${r1}${r2}s` : `${r2}${r1}o`;
      const div = document.createElement('div');
      div.className = 'cell fold';
      if (premium.has(hand)) div.className = 'cell premium';
      else if (strong.has(hand)) div.className = 'cell strong';
      else if (spec.has(hand)) div.className = 'cell spec';
      div.textContent = hand;
      matrix.appendChild(div);
    });
  });
}

function loadNotes() {
  $('studyNotes').value = localStorage.getItem('poker-ai-pro-notes') || '';
}

$('saveNotes').addEventListener('click', () => {
  localStorage.setItem('poker-ai-pro-notes', $('studyNotes').value);
  $('notesStatus').textContent = 'Notes saved locally in this browser.';
  window.posthog?.capture?.('notes_saved');
});
$('clearNotes').addEventListener('click', () => {
  localStorage.removeItem('poker-ai-pro-notes');
  $('studyNotes').value = '';
  $('notesStatus').textContent = 'Notes cleared.';
});

const inputs = ['callAmount','potSize','outs','streetsLeft','bankroll','buyin','handsPlayed','bb100','bigBlind'];
inputs.forEach((id) => $(id).addEventListener('input', () => {
  updatePotOdds(); updateOuts(); updateBankroll(); updateEV();
}));

$('demoBtn').addEventListener('click', () => {
  $('handInput').value = `100bb cash game\nBTN opens 2.5bb, Hero BB calls with A♠ J♠\nFlop: J♦ 8♠ 4♠\nHero checks, BTN c-bets 2bb into 5.5bb, Hero raises to 7.5bb, BTN calls\nTurn: 2♥\nHero bets 11bb into 20.5bb, BTN jams 38bb effective`; 
});

$('analyzeBtn').addEventListener('click', async () => {
  const key = $('apiKey').value.trim();
  const model = $('model').value.trim() || 'gpt-4o-mini';
  const hand = $('handInput').value.trim();
  const focus = $('analysisFocus').value;
  const output = $('coachOutput');
  if (!hand) {
    output.textContent = 'Paste a hand first.';
    return;
  }
  if (!key) {
    output.textContent = `No API key entered.\n\nQuick take:\n- Define positions, stacks, and sizings clearly\n- Compare your line against required equity and range advantage\n- Ask whether your action wins by value, fold equity, or denial\n- Mark the node where the EV swing likely happened`;
    return;
  }

  output.textContent = 'Analyzing...';
  try {
    const res = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${key}`,
      },
      body: JSON.stringify({
        model,
        messages: [
          {
            role: 'system',
            content: 'You are a sharp poker strategy coach. Analyze hand histories clearly. Give: 1) likely range-vs-range view, 2) street-by-street critique, 3) better line if applicable, 4) exploit note, 5) one drill for improvement. Be concise but specific.'
          },
          {
            role: 'user',
            content: `Focus: ${focus}\n\nHand:\n${hand}`
          }
        ],
        temperature: 0.5
      })
    });
    if (!res.ok) {
      const err = await res.text();
      throw new Error(err || 'AI request failed');
    }
    const data = await res.json();
    const text = data.choices?.[0]?.message?.content || 'No response.';
    output.textContent = text;
    window.posthog?.capture?.('hand_analyzed', { focus, model });
  } catch (error) {
    output.textContent = `Analysis failed. ${error.message}`;
  }
});

buildRangeMatrix();
loadNotes();
updatePotOdds();
updateOuts();
updateBankroll();
updateEV();
window.posthog?.capture?.('site_loaded');
