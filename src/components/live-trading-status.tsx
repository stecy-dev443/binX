export function LiveTradingStatus() {
 return <section className="live-trading-status">
  <div className="live-trading-head"><div><span className="live-lock-dot"/> LIVE MODE</div><span className="live-locked-pill">LOCKED</span></div>
  <h3>Real-money trading</h3>
  <p className="live-trading-summary">The live execution foundation is being prepared separately. Customer wallets and live orders remain protected.</p>
  <div className="live-control-state"><strong>Execution controls: OFF</strong><span>0 live markets · 0 live orders · 0 live fills</span></div>
  <div className="live-gates">
   <strong>Activation gates</strong>
   <ul>
    <li>Licensed custody and liquidity provider</li>
    <li>Atomic order entry and balance reservation</li>
    <li>Persistent matching and double-entry settlement</li>
    <li>Cancellation, reconciliation and recovery</li>
    <li>Security, concurrency and sandbox certification</li>
    <li>Regulatory clearance and Super Admin approval</li>
   </ul>
  </div>
  <p className="live-trading-foot">Public market prices are reference data only — never treated as BinX executable liquidity.</p>
 </section>;
}
