controls(select('Ledger', 'Contaminated|Clean') + select('Cost', '0 bp|5 bp|15 bp|30 bp', 1) + button('Export sample', () => download({
    market: data.market,
    trades: current.trades
})))
let current

function render() {
    const r = current = data.reports[(idx('Ledger') ? 0 : 4) + idx('Cost')],
        a = r.audit
    const issues = [...new Set(r.trades.flatMap(t => t.issues))]
    view(stats({
            'Reported': pct(r.claimed.total),
            'Walk-forward': pct(a.total),
            Sharpe: f(a.sharpe),
            Sortino: f(a.sortino),
            'Max drawdown': pct(a.draw),
            'Profit factor': f(a.factor)
        }) +
        grid(panel('Growth of 100', chart(a.curve, r.claimed.curve) + '<p>Mint · held out &nbsp; / &nbsp; Gold · reported</p>') +
            panel('Evidence • ' + issues.length + ' flags', issues.map(s => '<p class="warn">' + s + ' · ' + r.trades.filter(t => t.issues.includes(s)).length + '</p>').join('') || 'No violations in the supplied fields. Hidden leaks remain possible.')) +
        grid(panel('Window sensitivity', table(['Lookback', 'Net return'], r.sensitivity.map(([k, x]) => [k, pct(x)])) +
                (Math.max(...r.sensitivity.map(x => x[1])) - Math.min(...r.sensitivity.map(x => x[1])) > 10 ? 'Spread exceeds 10 pp. Check for parameter selection bias.' : 'A narrow spread cannot exclude overfitting.')) +
            panel('Walk-forward • 60 train / 20 test', table(['Start', 'Window', 'Test'], r.folds.map(([s, k, x]) => [s, k, pct(x)])))) +
        panel('500 bootstrap paths • P05 / median / P95', r.bootstrap.map(pct).join('　/　') + chart(a.dd) + 'Drawdown (%)') +
        panel('Imported synthetic ledger • ' + r.trades.length + ' trades', table(['Day', 'Signal', 'Training end', 'Entry', 'Fee bp', 'Flags'], r.trades.map(t => [t.day, t.signal, t.train_end, f(t.fill), t.fee, t.issues.length]))))
}
render()
