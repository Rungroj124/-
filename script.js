let history = [];

document.getElementById('btnPlayer').addEventListener('click', () => addResult('P'));
document.getElementById('btnBanker').addEventListener('click', () => addResult('B'));
document.getElementById('btnTie').addEventListener('click', () => addResult('T'));
document.getElementById('btnUndo').addEventListener('click', undo);
document.getElementById('btnCalc').addEventListener('click', calculate);

function addResult(result) {
  history.push(result);
  renderHistory();
  updateStats();
  clearPrediction();
}

function undo() {
  history.pop();
  renderHistory();
  updateStats();
  clearPrediction();
}

function renderHistory() {
  const historyDiv = document.getElementById('history');
  historyDiv.innerHTML = "";
  history.forEach(r => {
    const circle = document.createElement('div');
    circle.classList.add('circle');
    if (r === 'P') {
      circle.classList.add('player-circle');
      circle.textContent = "P";
    } else if (r === 'B') {
      circle.classList.add('banker-circle');
      circle.textContent = "B";
    } else {
      circle.classList.add('tie-circle');
      circle.textContent = "T";
    }
    historyDiv.appendChild(circle);
  });
}

function updateStats() {
  const pCount = history.filter(r => r === 'P').length;
  const bCount = history.filter(r => r === 'B').length;
  const tCount = history.filter(r => r === 'T').length;
  const total = history.length;
  document.getElementById('stats').innerHTML = `
    <b>Player:</b> ${pCount} (${percent(pCount, total)}%) | 
    <b>Banker:</b> ${bCount} (${percent(bCount, total)}%) | 
    <b>Tie:</b> ${tCount} (${percent(tCount, total)}%)
  `;
}

function percent(a, b) { return b ? ((a / b) * 100).toFixed(1) : 0; }

function clearPrediction() {
  document.getElementById('nextResult').innerText = "-";
  document.getElementById('confidence').innerText = "ความมั่นใจ: -";
  document.getElementById('streakInfo').innerText = "";
  const pc = document.getElementById('predCircle');
  pc.className = "circle pred-circle";
  pc.textContent = "-";
}

function calculate() {
  const prediction = predictNext(history);
  const nextText = document.getElementById('nextResult');
  const confidence = document.getElementById('confidence');
  const predCircle = document.getElementById('predCircle');

  nextText.innerText =
    prediction.best === 'P' ? 'Player' :
    prediction.best === 'B' ? 'Banker' :
    prediction.best === 'T' ? 'Tie' : '-';

  confidence.innerText = `ความมั่นใจ: ${(prediction.confidence * 100).toFixed(1)}%`;

  predCircle.className = "circle pred-circle";
  if (prediction.best === 'P') {
    predCircle.classList.add('player-circle');
    predCircle.textContent = "P";
  } else if (prediction.best === 'B') {
    predCircle.classList.add('banker-circle');
    predCircle.textContent = "B";
  } else if (prediction.best === 'T') {
    predCircle.classList.add('tie-circle');
    predCircle.textContent = "T";
  } else {
    predCircle.textContent = "-";
  }

  const streak = getStreak(history);
  const streakInfo = document.getElementById('streakInfo');
  if (streak.count > 1) {
    const opposite = streak.last === 'P' ? 'Banker' : streak.last === 'B' ? 'Player' : 'Tie';
    streakInfo.innerText = `แพ้ติด ${streak.count} ตา (${streak.last}) → แนะนำแทงสวน: ${opposite}`;
  } else {
    streakInfo.innerText = '';
  }
}

function getStreak(hist) {
  if (!hist.length) return { last: null, count: 0 };
  let last = hist[hist.length - 1];
  let count = 1;
  for (let i = hist.length - 2; i >= 0; i--) {
    if (hist[i] === last) count++;
    else break;
  }
  return { last, count };
}

function predictNext(hist) {
  if (hist.length < 3) return { best: '-', confidence: 0 };

  const freq = { P: 0, B: 0, T: 0 };
  hist.forEach(h => freq[h]++);

  const n = hist.length;
  const probFreq = { P: freq.P / n, B: freq.B / n, T: freq.T / n };

  const patternLen = 3;
  const recent = hist.slice(-patternLen).join('');
  const counts = { P: 0, B: 0, T: 0 };
  for (let i = 0; i < n - patternLen; i++) {
    const seq = hist.slice(i, i + patternLen).join('');
    const next = hist[i + patternLen];
    if (seq === recent && next) counts[next]++;
  }
  const patternTotal = counts.P + counts.B + counts.T || 1;
  const probPattern = { P: counts.P / patternTotal, B: counts.B / patternTotal, T: counts.T / patternTotal };

  let streak = 1;
  for (let i = hist.length - 2; i >= 0; i--) {
    if (hist[i] === hist[hist.length - 1]) streak++;
    else break;
  }
  const streakBoost = Math.min(streak / 10, 0.3);

  const combined = {
    P: probFreq.P * 0.3 + probPattern.P * 0.5 + (hist.at(-1) === 'P' ? streakBoost : 0),
    B: probFreq.B * 0.3 + probPattern.B * 0.5 + (hist.at(-1) === 'B' ? streakBoost : 0),
    T: probFreq.T * 0.3 + probPattern.T * 0.5 + (hist.at(-1) === 'T' ? streakBoost : 0)
  };

  const best = Object.keys(combined).reduce((a, b) => combined[a] > combined[b] ? a : b);
  const confidence = combined[best] / (combined.P + combined.B + combined.T);

  return { best, confidence };
}
