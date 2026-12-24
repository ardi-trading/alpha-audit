controls(select('Ledger', 'Contaminated|Clean') + select('Cost', '0 bp|5 bp|15 bp|30 bp', 1) + button('Export sample', () => download({
    market: data.market,
    trades: current.trades
})))
let current
const sampleBar = data.market[100]
const exercise = document.createElement('section')
exercise.innerHTML = '<h2>Check one trade yourself • day 100</h2><p>This separate exercise uses a buy at the open. A signal dated 100 needs that day’s close. Set the last training day to 100 to overlap the test. Try a price below the day’s low.</p><div class="stats">' +
    input('Signal', 99, 0, 219) + input('Training', 99, 0, 219) + input('Fill', Number(sampleBar.open.toFixed(2)), .01, 1000, .01) + input('Fee', 5, 0, 1000) + '</div><p id="finding" role="status"></p>'
by('view').after(exercise)

function diagnose() {
    const flags = []
    if (num('Signal') >= 100) flags.push('Future signal')
    if (num('Training') >= 100) flags.push('Training overlaps test')
    if (num('Fill') < sampleBar.low || num('Fill') > sampleBar.high) flags.push('Impossible price')
    if (!num('Fee')) flags.push('Review zero cost')
    by('finding').textContent = 'Range ' + sampleBar.low.toFixed(4) + ' to ' + sampleBar.high.toFixed(4) + ' · ' + (flags.join(' / ') || 'No flags on this practice trade')
}
exercise.addEventListener('input', () => {
    try {
        diagnose()
    } catch (e) {
        by('finding').textContent = e.message
    }
})
diagnose()

function render() {
    by('view').after(exercise)
    const r = current = data.reports[(idx('Ledger') ? 0 : 4) + idx('Cost')],
        a = r.audit
    const issues = [...new Set(r.trades.flatMap(t => t.issues))]
    const positive = r.folds.filter(row => row[2] > 0).length
    const evidence = issues.map(s => {
        const hits = r.trades.filter(t => t.issues.includes(s)),
            t = hits[0],
            bar = data.market[t.day]
        const why = s.startsWith('Look') ? 'The signal needs the close of day ' + t.signal + ', after the order at the open.' :
            s.startsWith('Leak') ? 'Training runs through day ' + t.train_end + ', overlapping this test.' :
            s.startsWith('Impossible') ? 'The entry of ' + f(t.fill) + ' is outside the range ' + f(bar.low) + ' to ' + f(bar.high) + '.' :
            'The ledger charges nothing. Confirm that this assumption is realistic.'
        return '<details><summary>' + s + ' · ' + hits.length + '</summary><p>Day ' + t.day + ' — ' + why + '</p></details>'
    }).join('')
    const verdict = issues.some(s => !s.startsWith('Zero')) ? 'Reject the reported result' : issues.length ? 'Review the zero-cost assumption' : 'No violations found in the recorded fields'
    view('<article><span class="tag">Research decision / 01</span><h2>' + verdict + '</h2><p>' + (idx('Ledger') ? 'The clean ledger follows the same rule as the independent test. Passing these checks cannot rule out hidden errors.' : 'The contaminated ledger picks winning days after seeing the close. The independent test buys only when prices rose over a prior window. These are different rules. Their return gap cannot measure a single error.') + '</p></article>' + stats({
            'Reported': pct(r.claimed.total),
            'Walk-forward': pct(a.total),
            'Test Sharpe': f(a.sharpe),
            'Test Sortino': f(a.sortino),
            'Max drawdown': pct(a.draw),
            'Profit factor': f(a.factor)
        }) +
        grid(panel('Growth of 100 • 140 test days', chart(a.curve, r.claimed.curve) + '<p>Teal · independent test &nbsp; / &nbsp; Amber · ledger</p>') +
            panel('Evidence • ' + issues.length + ' flags', evidence || 'No violations in the supplied fields. Hidden leaks remain possible.')) +
        grid(panel('Same trades, different fees', table(['Round trip', 'Ledger return'], r.fixed.map(([bp, v]) => [bp + ' bp', pct(v)])) + '<p>Only fees change here. One basis point is 0.01%. The Cost control above also refits the independent rule.</p>') +
            panel('How often did the test win?', '<h2>' + positive + ' of 7 periods</h2><p>Choose a lookback using 60 past days. Keep it unchanged for the next 20 days. Repeat seven times. A single strong period can hide several losses.</p>' + r.folds.map(row => '<b class="fold ' + (row[2] < 0 ? 'loss' : '') + '">' + pct(row[2]) + '</b>').join(''))) +
        grid(panel('Window sensitivity', table(['Lookback', 'Net return'], r.sensitivity.map(([k, x]) => [k, pct(x)])) +
                (Math.max(...r.sensitivity.map(x => x[1])) - Math.min(...r.sensitivity.map(x => x[1])) > 10 ? 'Spread exceeds 10 pp. Check for parameter selection bias.' : 'A narrow spread cannot exclude overfitting.')) +
            panel('Walk-forward • 60 train / 20 test', table(['Start', 'Window', 'Test'], r.folds.map(([s, k, x]) => [s, k, pct(x)])))) +
        panel('500 bootstrap paths • P05 / median / P95', r.bootstrap.map(pct).join('　/　') + '<p>Resample individual test days 500 times. These are the low, middle and high return estimates. This ignores runs of similar days and cannot predict future profits.</p><h2>Distance below the previous peak</h2>' + chart(a.dd) + 'Drawdown (%)') +
        panel('Reading the independent test', 'Sharpe compares average gains with overall variability. Sortino counts only downside for its risk measure. Drawdown is the biggest fall from a previous high. Profit factor divides summed positive returns by absolute losses. A dash means the ratio cannot be calculated.') +
        panel('Imported synthetic ledger • ' + r.trades.length + ' trades', table(['Day', 'Signal', 'Training end', 'Entry', 'Fee bp', 'Flags'], r.trades.map(t => [t.day, t.signal, t.train_end, f(t.fill), t.fee, t.issues.length]))));
    by('view').querySelector('.grid').after(exercise)
}
render()
exercise.addEventListener('change', event => event.stopPropagation())
