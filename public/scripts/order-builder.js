(() => {
    const builder = document.querySelector('#build .builder-wrapper');
    if (!builder) return;
    const TELEGRAM_USERNAME = 'Scout_PC';
    const get = id => builder.querySelector('#' + id);
    const steps = Array.from(builder.querySelectorAll('.builder-step'));
    const progressItems = Array.from(builder.querySelectorAll('.builder-progress-item'));
    const backBtn = get('builderBack');
    const nextBtn = get('builderNext');
    const submitRow = get('builderSubmitRow');
    const copyBtn = get('builderCopyBtn');
    const summaryBox = get('builderSummary');
    if (!steps.length || !nextBtn) return;

    let currentStep = 1;
    const totalSteps = steps.length;
    const answers = { platform: '', goal: '', rgb: '' };
    // Single source of truth for the approved budget selector.
    const MIN = 60000, MAX = 500000, STEP = 5000;
    const key = new URLSearchParams(location.search).get('selection');
    const preset = JSON.parse(builder.dataset.presets).find(item => item.key === key);
    let budget = preset?.budget ?? 150000, extra = 0, budgetValid = !preset?.requireBudget;
    if (preset) {
        const context = get('builderContext');
        context.textContent = 'Ориентир: ' + preset.details + '\nВы можете изменить платформу и бюджет.';
        context.hidden = false;
        answers.platform = preset.platform || '';
        answers.goal = preset.goal || '';
    }
    const amount = get('builderBudgetAmount'), range = get('builderBudgetRange');
    const minus = get('builderBudgetMinus'), plus = get('builderBudgetPlus');
    const quick = get('builderBudgetQuick'), extraGrid = get('builderBudgetExtra');
    const format = n => new Intl.NumberFormat('ru-RU').format(n).replace(/\u00a0/g, ' ');
    const rub = n => format(n) + ' ₽';
    const clamp = n => Math.max(MIN, Math.min(MAX, n));
    const presets = [60000, 100000, 150000, 200000, 300000];
    const extras = [[0, 'Строго по бюджету'], [5000, 'До +5 000 ₽'], [10000, 'До +10 000 ₽'], [20000, 'До +20 000 ₽']];
    function makeBudgetChoice(parent, value, label, onSelect) {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'choice-btn';
        b.dataset.value = String(value);
        b.textContent = label;
        b.addEventListener('click', () => onSelect(value));
        parent.append(b);
    }
    function markChoices(parent, value) {
        parent.querySelectorAll('button').forEach(b => {
            const chosen = b.dataset.value === String(value);
            b.classList.toggle('selected', chosen);
            b.setAttribute('aria-pressed', String(chosen));
        });
    }
    function renderBudget(write = true) {
        if (write) amount.value = budgetValid ? format(budget) : '';
        range.value = String(Math.round(budget / STEP) * STEP);
        range.style.setProperty('--progress', ((Number(range.value) - MIN) / (MAX - MIN) * 100) + '%');
        range.setAttribute('aria-valuetext', rub(Number(range.value)));
        minus.disabled = budgetValid && budget === MIN;
        plus.disabled = budgetValid && budget === MAX;
        markChoices(quick, budgetValid ? budget : '');
        markChoices(extraGrid, extra);
        get('builderBudgetMaximum').textContent = budgetValid ? rub(budget + extra) : '—';
        amount.setAttribute('aria-invalid', String(!budgetValid));
        get('builderBudgetError').textContent = budgetValid ? '' : 'Введите сумму от 60 000 до 500 000 ₽.';
        if (currentStep === 2) nextBtn.disabled = !budgetValid;
    }
    function setBudget(n) {
        budget = clamp(n);
        budgetValid = true;
        renderBudget();
    }
    presets.forEach(n => makeBudgetChoice(quick, n, n / 1000 + ' тыс.', setBudget));
    extras.forEach(([n, label]) => makeBudgetChoice(extraGrid, n, label, v => {
        extra = v;
        renderBudget(false);
    }));
    range.addEventListener('input', () => setBudget(Number(range.value)));
    minus.addEventListener('click', () => setBudget(budget - STEP));
    plus.addEventListener('click', () => setBudget(budget + STEP));
    amount.addEventListener('focus', () => {
        amount.value = amount.value.replace(/\s/g, '');
        amount.select();
    });
    amount.addEventListener('input', () => {
        const s = amount.value.replace(/\s/g, '');
        budgetValid = /^\d+$/.test(s) && Number(s) >= MIN && Number(s) <= MAX;
        if (budgetValid) budget = Number(s);
        renderBudget(false);
    });
    amount.addEventListener('blur', () => {
        if (budgetValid) amount.value = format(budget);
    });
    amount.addEventListener('keydown', e => {
        if (e.key === 'Enter') { e.preventDefault(); amount.blur(); }
    });
    renderBudget();


    builder.querySelectorAll('.choice-grid').forEach(grid => {
        const group = grid.dataset.group;
        grid.querySelectorAll('.choice-btn').forEach(btn => {
            const chosen = answers[group] === btn.dataset.value;
            btn.classList.toggle('selected', chosen);
            btn.setAttribute('aria-pressed', String(chosen));
            btn.addEventListener('click', () => {
                error.textContent = '';
                markChoices(grid, btn.dataset.value);
                answers[group] = btn.dataset.value;
                window.scoutpcGoal?.('builder_start');
            });
        });
    });

    function updateProgress() {
        progressItems.forEach(item => {
            const step = parseInt(item.dataset.step, 10);
            item.classList.remove('active', 'done');
            if (step === currentStep) item.classList.add('active');
            else if (step < currentStep) item.classList.add('done');
        });
    }

    const status = get('builderStatus');
    const recovery = get('builderRecovery');
    const error = get('builderError');
    const field = get('builderText');
    let draft = '';
    let requestId;
    function buildSummary() {
        requestId ||= window.scoutpcRequestId();
        const comment = get('builderComment').value.trim();
        const lines = [
            ['Заявка', requestId],
            ...(preset ? [['Ориентир', preset.details]] : []),
            ['Платформа', answers.platform],
            ['Бюджет', rub(budget)],
            ['Максимальный бюджет', rub(budget + extra)],
            ['Задача', answers.goal],
            ['Подсветка', answers.rgb || '—'],
            ...(comment ? [['Пожелания', comment]] : []),
            ['Источник перехода', window.scoutpcLeadSource()],
        ];
        summaryBox.replaceChildren();
        for (const [label, value] of lines) {
            const strong = document.createElement('strong');
            strong.textContent = label + ': ';
            summaryBox.append(strong, value, document.createElement('br'));
        }
        draft = 'Заявка на сборку ПК с сайта ScoutPC\n' +
            lines.map(([label, value]) => label + ': ' + value).join('\n');
        field.value = draft;
        window.scoutpcGoal('builder_summary');
    }

    function showStep(step) {
        steps.forEach(s => s.classList.toggle('active', Number(s.dataset.step) === step));
        updateProgress();
        error.textContent = status.textContent = '';
        recovery.hidden = true;
        nextBtn.disabled = step === 2 && !budgetValid;
        backBtn.style.visibility = step === 1 ? 'hidden' : 'visible';
        submitRow.style.display = step === totalSteps ? 'flex' : 'none';
        nextBtn.textContent = step === totalSteps ? 'В Telegram →' : 'Далее';
        if (step === totalSteps) buildSummary();
    }

    function validateStep(step) {
        if (step === 2) return budgetValid;
        const group = { 1: 'platform', 3: 'goal' }[step];
        if (!group || answers[group]) return true;
        error.textContent = step === 1 ? 'Выберите платформу или «Не важно».' : 'Выберите задачу.';
        const grid = builder.querySelector(`.choice-grid[data-group="${group}"]`);
        grid.querySelector('button').focus();
        grid.style.animation = 'none';
        requestAnimationFrame(() => { grid.style.animation = 'shakeInvalid 0.4s'; });
        return false;
    }

    function manualCopy(message) {
        status.textContent = message;
        recovery.hidden = false;
        field.focus();
        field.select();
    }

    function sendToTelegram() {
        if (draft.length > 3500) {
            manualCopy('Длинная заявка. Скопируйте текст и вставьте в Telegram вручную.');
            return;
        }
        const target = new URL('https://t.me/' + TELEGRAM_USERNAME);
        target.search = '?text=' + encodeURIComponent(draft);
        // An outbound action is not a delivered message.
        window.scoutpcGoal('contact_telegram');
        try {
            const popup = window.open(target.href, '_blank');
            if (popup) {
                popup.opener = null;
                status.textContent = 'Проверьте текст в Telegram и нажмите «Отправить».';
                return;
            }
        } catch { /* use the manual path below */ }
        manualCopy('Если чат не открылся, скопируйте текст и откройте Telegram по ссылке ниже.');
    }

    async function copyRequestText() {
        const text = draft;
        copyBtn.disabled = true;
        let copied = false;
        try {
            await navigator.clipboard.writeText(text);
            copied = true;
        } catch {
            recovery.hidden = false;
            field.focus();
            field.select();
            try { copied = document.execCommand('copy') === true; } catch { /* manual copy */ }
        } finally {
            copyBtn.disabled = false;
        }
        if (text !== draft || currentStep !== totalSteps) return;
        if (copied) {
            recovery.hidden = true;
            status.textContent = 'Скопировано ✓ Вставьте текст в чат и отправьте сообщение.';
            window.scoutpcGoal('builder_copy');
        } else {
            manualCopy('Не удалось скопировать. Скопируйте выделенный текст вручную.');
            window.scoutpcGoal('builder_copy_error');
        }
    }

    nextBtn.addEventListener('click', () => {
        if (currentStep === totalSteps) {
            sendToTelegram();
            return;
        }
        if (!validateStep(currentStep)) return;
        if (currentStep === 1) window.scoutpcGoal('builder_start');
        currentStep = Math.min(currentStep + 1, totalSteps);
        showStep(currentStep);
    });

    copyBtn.addEventListener('click', copyRequestText);

    backBtn.addEventListener('click', () => {
        currentStep = Math.max(currentStep - 1, 1);
        showStep(currentStep);
    });

    showStep(currentStep);
})();
