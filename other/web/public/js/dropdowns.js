// AI assistance: OpenAI ChatGPT/Codex helped with implementation, debugging and explanations in this project. See README.md, Sources and assistance.
const dropdowns = new WeakMap();
let activeDropdown = null;
let dropdownId = 0;
function optionFace(select, option) {
    const text = option?.textContent || 'Select';
    let icon = getIcon('book');
    let title = text;
    let detail = '';
    if (option?.dataset.course) {
        icon = courseIcon(Number(option.dataset.course));
    }
    else if (select.name === 'id') {
        const split = text.lastIndexOf(' · ');
        title = split < 0 ? text : text.slice(0, split);
        detail = split < 0 ? '' : 'ID ' + text.slice(split + 3);
        icon = escapeHtml(getInitials(title));
    }
    else if (select.name === 'status') {
        icon = escapeHtml({
            1: '✓', 2: '×', 3: '◷'
        }[option?.value] || '—');
    }
    return `<span class="choice-icon" aria-hidden="true">${icon}</span>
        <span class="choice-text">
        <span>${escapeHtml(title)}</span>${detail ? `<small>${escapeHtml(detail)}</small>` : ''}</span>`;
}
function closeDropdown(focus = false) {
    if (!activeDropdown) {
        return;
    }
    const control = activeDropdown;
    activeDropdown = null;
    if (control.list.hidePopover && control.list.matches(':popover-open')) {
        control.list.hidePopover();
    }
    control.list.hidden = true;
    control.button.setAttribute('aria-expanded', 'false');
    control.button.removeAttribute('aria-activedescendant');
    if (focus && control.button.isConnected) {
        control.button.focus({ preventScroll: true });
    }
}
function placeDropdown() {
    const control = activeDropdown;
    if (!control) {
        return;
    }
    if (!control.button.isConnected) {
        closeDropdown();
        return;
    }
    const rect = control.button.getBoundingClientRect();
    const width = Math.min(Math.max(rect.width, 280), innerWidth - 24);
    const below = innerHeight - rect.bottom - 14;
    const above = rect.top - 14;
    const upwards = below < 220 && above > below;
    const height = Math.max(80, Math.min(352, upwards ? above : below));
    Object.assign(control.list.style, {
        width: width + 'px', maxHeight: height + 'px',
        left: Math.max(12, Math.min(rect.left, innerWidth - width - 12)) + 'px',
        top: (upwards ? Math.max(12, rect.top - Math.min(control.list.scrollHeight, height) - 8) : rect.bottom + 8) + 'px'
    });
}
function highlightChoice(control, index) {
    const enabled = [...control.select.options].map((option, i) => option.disabled ? -1 : i).filter(i => i >= 0);
    if (!enabled.includes(index)) {
        index = enabled[0];
    }
    control.index = index;
    control.list.querySelectorAll('[role="option"]').forEach((item, i) => item.classList.toggle('is-active', i === index));
    const item = control.list.children[index];
    if (item) {
        control.button.setAttribute('aria-activedescendant', item.id);
        item.scrollIntoView({ block: 'nearest' });
    }
}
function openDropdown(control) {
    if (control.select.disabled) {
        return;
    }
    closeDropdown();
    control.list.innerHTML = [...control.select.options].map((option, i) => `<div class="choice-option" role="option" id="${control.list.id}-${i}" data-index="${i}" aria-selected="${option.selected}" ${option.disabled ? 'aria-disabled="true"' : ''}>${optionFace(control.select, option)}<span class="choice-check" aria-hidden="true">\u2713</span>
        </div>`).join('');
    activeDropdown = control;
    control.list.hidden = false;
    if (control.list.showPopover) {
        control.list.showPopover();
    }
    control.button.setAttribute('aria-expanded', 'true');
    placeDropdown();
    highlightChoice(control, control.select.selectedIndex);
}
function chooseOption(control, index) {
    const option = control.select.options[index];
    if (!option || option.disabled) {
        return;
    }
    const changed = control.select.selectedIndex !== index;
    control.select.selectedIndex = index;
    closeDropdown(true);
    if (changed) {
        control.select.dispatchEvent(new Event('input', { bubbles: true }));
        control.select.dispatchEvent(new Event('change', { bubbles: true }));
    }
    syncDropdown(control);
}
function syncDropdown(control) {
    const content = optionFace(control.select, control.select.selectedOptions[0]) + getIcon('chev');
    if (control.content !== content) {
        control.button.innerHTML = content;
        control.content = content;
    }
    control.button.disabled = control.select.disabled;
}
function enhanceSelects() {
    document.querySelectorAll('select').forEach(select => {
        let control = dropdowns.get(select);
        if (control) {
            syncDropdown(control);
            return;
        }
        const wrapper = document.createElement('div');
        wrapper.className = 'choice';
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'choice-trigger';
        button.setAttribute('role', 'combobox');
        button.setAttribute('aria-haspopup', 'listbox');
        button.setAttribute('aria-expanded', 'false');
        const label = select.getAttribute('aria-label') || select.name || 'Choose an option';
        button.setAttribute('aria-label', label);
        const list = document.createElement('div');
        list.id = 'choices-' + ++dropdownId;
        list.className = 'choice-list';
        list.setAttribute('role', 'listbox');
        list.setAttribute('aria-label', label);
        list.setAttribute('popover', 'manual');
        list.hidden = true;
        button.setAttribute('aria-controls', list.id);
        select.before(wrapper);
        wrapper.append(select, button, list);
        select.hidden = true;
        select.tabIndex = -1;
        control = {
            select, button, list, index: 0, search: '', lastKey: 0
        };
        dropdowns.set(select, control);
        syncDropdown(control);
        button.addEventListener('click', () => activeDropdown === control ? closeDropdown() : openDropdown(control));
        list.addEventListener('pointerdown', event => event.preventDefault());
        list.addEventListener('click', event => {
            const item = event.target.closest('[data-index]');
            if (item) {
                chooseOption(control, Number(item.dataset.index));
            }
        });
        button.addEventListener('keydown', event => {
            const key = event.key;
            const opened = activeDropdown === control;
            if (key === 'Tab') {
                closeDropdown();
                return;
            }
            if (key === 'Escape' && opened) {
                event.preventDefault();
                event.stopPropagation();
                closeDropdown(true);
                return;
            }
            if (key === 'Enter' || key === ' ') {
                event.preventDefault();
                if (opened) {
                    chooseOption(control, control.index);
                }
                else {
                    openDropdown(control);
                }
                return;
            }
            const enabled = [...select.options].map((option, i) => option.disabled ? -1 : i).filter(i => i >= 0);
            if (['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(key)) {
                event.preventDefault();
                if (!opened) {
                    openDropdown(control);
                    return;
                }
                let position = enabled.indexOf(control.index);
                if (key === 'Home') {
                    position = 0;
                }
                else if (key === 'End') {
                    position = enabled.length - 1;
                }
                else {
                    position = Math.max(0, Math.min(enabled.length - 1, position + (key === 'ArrowDown' ? 1 : -1)));
                }
                highlightChoice(control, enabled[position]);
            }
            else if (key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey) {
                event.preventDefault();
                event.stopPropagation();
                if (!opened) {
                    openDropdown(control);
                }
                control.search = (Date.now() - control.lastKey > 700 ? '' : control.search) + key.toLowerCase();
                control.lastKey = Date.now();
                const index = enabled.find(i => select.options[i].textContent.toLowerCase().startsWith(control.search));
                if (index !== undefined) {
                    highlightChoice(control, index);
                }
            }
        });
        button.addEventListener('blur', () => {
            if (activeDropdown === control) {
                closeDropdown();
            }
        });
    });
}
document.addEventListener('pointerdown', event => {
    if (activeDropdown && !activeDropdown.button.contains(event.target) && !activeDropdown.list.contains(event.target)) {
        closeDropdown();
    }
});
window.addEventListener('resize', placeDropdown);
window.addEventListener('scroll', placeDropdown, true);
document.getElementById('dialog').addEventListener('close', () => closeDropdown());
