(() => {
  const display = document.querySelector('#display');
  const memoryFlag = document.querySelector('#memoryFlag');
  const gtFlag = document.querySelector('#gtFlag');
  const operatorFlag = document.querySelector('#operatorFlag');
  const roundMode = document.querySelector('#roundMode');
  const decimalMode = document.querySelector('#decimalMode');
  let state;

  const reset = (keepMemory = true) => {
    const memory = keepMemory && state ? state.memory : 0;
    const gt = keepMemory && state ? state.gt : 0;
    state = { input: '0', accumulator: null, operator: null, waiting: false, lastOperand: null, memory, gt, showingGT: false, powered: true, error: false };
    render();
  };

  const fixedDigits = () => decimalMode.value === 'F' ? null : decimalMode.value === 'ADD2' ? 2 : Number(decimalMode.value);
  const roundValue = (value) => {
    const digits = fixedDigits();
    if (digits === null || !Number.isFinite(value)) return value;
    const factor = 10 ** digits;
    if (roundMode.value === 'cut') return Math.trunc(value * factor) / factor;
    if (roundMode.value === 'up') return (value < 0 ? Math.floor(value * factor) : Math.ceil(value * factor)) / factor;
    return Math.round((value + Number.EPSILON) * factor) / factor;
  };
  const current = () => Number(state.input);
  const setValue = (value, final = false) => {
    value = final ? roundValue(value) : value;
    if (!Number.isFinite(value) || Math.abs(value) >= 1e12) { state.error = true; state.input = '0'; render(); return false; }
    state.input = String(Object.is(value, -0) ? 0 : value);
    return true;
  };
  const calculate = (a, op, b) => ({ '+': a + b, '-': a - b, '*': a * b, '/': b === 0 ? NaN : a / b, 'mu': b === 100 ? NaN : a / (1 - b / 100) }[op]);
  const format = () => {
    if (!state.powered) return '';
    if (state.error) return 'E';
    let n = Number(state.input);
    const digits = fixedDigits();
    let text;
    if (digits !== null && state.waiting) text = roundValue(n).toFixed(digits);
    else if (state.input.endsWith('.')) text = Number(n).toLocaleString('en-US',{maximumFractionDigits:11}) + '.';
    else text = n.toLocaleString('en-US',{maximumFractionDigits:11,useGrouping:true});
    if (text.replace(/[-,.]/g,'').length > 12) text = n.toExponential(6);
    return text.includes('.') ? text : text + '.';
  };
  const render = () => {
    display.textContent = format();
    memoryFlag.textContent = state?.powered && state.memory !== 0 ? 'M' : '';
    gtFlag.textContent = state?.powered && state.gt !== 0 ? 'GT' : '';
    operatorFlag.textContent = state?.powered && state.operator ? ({'*':'×','/':'÷','mu':'MU'}[state.operator] || state.operator) : '';
  };
  const inputDigit = (digit) => {
    state.showingGT = false;
    if (state.waiting || state.error) { state.input = digit; state.waiting = false; state.error = false; }
    else if (state.input.replace(/[-.]/g,'').length < 12) state.input = state.input === '0' ? digit : state.input + digit;
  };
  const operate = (op) => {
    state.showingGT = false;
    const value = current();
    if (state.operator && !state.waiting) {
      const result = calculate(state.accumulator, state.operator, value);
      if (!setValue(result, true)) return;
      state.accumulator = Number(state.input);
    } else state.accumulator = value;
    state.operator = op; state.waiting = true;
  };
  const equals = () => {
    if (!state.operator && state.lastOperand === null) return;
    const op = state.operator || state.lastOperator;
    const b = state.operator ? current() : state.lastOperand;
    const a = state.operator ? state.accumulator : current();
    const result = calculate(a, op, b);
    if (!setValue(result, true)) return;
    state.lastOperand = b; state.lastOperator = op; state.operator = null; state.accumulator = null; state.waiting = true; state.gt += Number(state.input);
  };
  const percent = () => {
    const n = current();
    if (state.operator && state.accumulator !== null) {
      state.input = String((state.operator === '+' || state.operator === '-') ? state.accumulator * n / 100 : n / 100);
      state.waiting = false;
      equals();
    } else { setValue(n / 100, true); state.waiting = true; }
  };
  const action = (name) => {
    if (name === 'on') { state.powered = true; state.error = false; return; }
    if (name === 'off') { state.powered = false; return; }
    if (!state.powered) return;
    if (name !== 'gt') state.showingGT = false;
    if (name === 'clear') { state.input='0'; state.error=false; state.waiting=false; return; }
    if (name === 'allclear') {
      state = { ...state, input: '0', accumulator: null, operator: null, waiting: false, lastOperand: null, lastOperator: null, showingGT: false, error: false };
      return;
    }
    if (state.error) { reset(true); }
    if (name === 'doublezero') { inputDigit('0'); inputDigit('0'); }
    if (name === 'decimal' && !state.input.includes('.')) { if (state.waiting) {state.input='0';state.waiting=false;} state.input += '.'; }
    if (name === 'sign') setValue(-current());
    if (name === 'backspace' && !state.waiting) state.input = state.input.length > 1 ? state.input.slice(0,-1) : '0';
    if (name === 'sqrt') { if (current()<0) state.error=true; else {setValue(Math.sqrt(current()),true);state.waiting=true;} }
    if (name === 'percent') percent();
    if (name === 'equals') equals();
    if (name === 'mc') state.memory=0;
    if (name === 'mr') {setValue(state.memory,true);state.waiting=true;}
    if (name === 'mplus') {state.memory=roundValue(state.memory+current());state.waiting=true;}
    if (name === 'mminus') {state.memory=roundValue(state.memory-current());state.waiting=true;}
    if (name === 'gt') {
      if (state.showingGT) {
        state.gt = 0; state.input = '0'; state.waiting = true; state.showingGT = false;
      } else {
        setValue(state.gt, true); state.waiting = true; state.showingGT = true;
      }
    }
    if (name === 'mu') operate('mu');
  };
  document.addEventListener('click', (e) => {
    const b=e.target.closest('button'); if(!b)return;
    if (b.dataset.digit !== undefined && state.powered) inputDigit(b.dataset.digit);
    else if (b.dataset.op && state.powered) operate(b.dataset.op);
    else if (b.dataset.action) action(b.dataset.action);
    render(); navigator.vibrate?.(8);
  });
  document.addEventListener('keydown', (e) => {
    const map={'Enter':'equals','=':'equals','Escape':'allclear','Backspace':'backspace','%':'percent'};
    if (/^[0-9]$/.test(e.key)) inputDigit(e.key); else if ('+-*/'.includes(e.key)) operate(e.key); else if(e.key==='.') action('decimal'); else if(map[e.key]) action(map[e.key]); else return;
    e.preventDefault(); render();
  });
  [roundMode,decimalMode].forEach(el=>el.addEventListener('change',render));
  reset(false);
  if ('serviceWorker' in navigator) addEventListener('load',()=>navigator.serviceWorker.register('./sw.js'));
})();
