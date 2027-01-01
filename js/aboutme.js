(function () {
  'use strict';

  var root = document.querySelector('[data-aboutme-root]');
  if (!root) return;

  var careerSection = root.querySelector('[data-career-section]');
  var rail = root.querySelector('[data-milestone-rail]');
  var matrix = root.querySelector('[data-matrix]');
  var matrixClosing = root.querySelector('[data-matrix-closing]');
  var progressFill = root.querySelector('[data-progress-fill]');
  var stepPrevBtn = root.querySelector('[data-step-prev]');
  var stepNextBtn = root.querySelector('[data-step-next]');
  var stepPrevLabel = root.querySelector('[data-step-prev-label]');
  var stepNextLabel = root.querySelector('[data-step-next-label]');
  var orderToggleBtn = root.querySelector('[data-order-toggle]');
  var orderLabel = root.querySelector('[data-order-label]');

  var filterBtns = Array.prototype.slice.call(root.querySelectorAll('[data-filter]'));
  var viewBtns = Array.prototype.slice.call(root.querySelectorAll('[data-view-mode]'));
  var railEntries = Array.prototype.slice.call(root.querySelectorAll('[data-rail-entry]'));
  var panels = Array.prototype.slice.call(root.querySelectorAll('[data-milestone-panel]'));
  var matrixCells = Array.prototype.slice.call(root.querySelectorAll('[data-matrix-cell]'));
  var jumpFocusBtns = Array.prototype.slice.call(root.querySelectorAll('[data-jump-focus]'));

  var state = {
    filter: 'all',
    view: 'focus',
    order: 'desc',
    activeId: railEntries.length ? railEntries[0].getAttribute('data-rail-entry') : null
  };

  function getOrderedVisibleEntries() {
    var entries = Array.prototype.slice.call(rail.querySelectorAll('[data-rail-entry]'));
    return entries.filter(function (entry) {
      return !entry.hidden;
    });
  }

  function formatStepText(entry, fallback) {
    if (!entry) return fallback;
    var period = entry.getAttribute('data-period') || '';
    var title = entry.getAttribute('data-title') || '';
    return period ? (period + ' ' + title) : (title || fallback);
  }

  function selectMilestone(id, options) {
    options = options || {};
    var visible = getOrderedVisibleEntries();
    if (!visible.length) return;

    var targetIndex = visible.findIndex(function (el) {
      return el.getAttribute('data-rail-entry') === id;
    });
    if (targetIndex === -1) {
      targetIndex = 0;
      id = visible[0].getAttribute('data-rail-entry');
    }

    state.activeId = id;

    // Update rail buttons & mobile drawers
    railEntries.forEach(function (entry) {
      var entryId = entry.getAttribute('data-rail-entry');
      var isActive = entryId === id;
      var btn = entry.querySelector('[data-select-milestone]');
      var drawer = entry.querySelector('[data-mobile-drawer]');

      entry.classList.toggle('is-active', isActive);
      if (btn) {
        btn.classList.toggle('is-active', isActive);
        btn.setAttribute('aria-selected', isActive ? 'true' : 'false');
        btn.setAttribute('tabindex', isActive ? '0' : '-1');
      }
      if (drawer) {
        drawer.hidden = !isActive;
      }
    });

    // Update desktop right detail panels
    panels.forEach(function (panel) {
      var panelId = panel.getAttribute('data-milestone-panel');
      var isActive = panelId === id;
      panel.hidden = !isActive;
      panel.classList.toggle('is-active', isActive);
      panel.classList.remove('is-entering');
      if (isActive) {
        if (options.animate) {
          void panel.offsetWidth;
          panel.classList.add('is-entering');
        }
        var idxBadge = panel.querySelector('[data-panel-index]');
        if (idxBadge) {
          idxBadge.textContent = (targetIndex + 1) + ' / ' + visible.length;
        }
      }
    });

    // Update progress bar & contextual Prev/Next buttons
    if (progressFill) {
      var pct = ((targetIndex + 1) / visible.length) * 100;
      progressFill.style.width = pct.toFixed(2) + '%';
    }
    var prevEntry = targetIndex > 0 ? visible[targetIndex - 1] : null;
    var nextEntry = targetIndex < visible.length - 1 ? visible[targetIndex + 1] : null;

    if (stepPrevBtn) {
      stepPrevBtn.disabled = !prevEntry;
      if (stepPrevLabel) {
        stepPrevLabel.textContent = prevEntry ? prevEntry.getAttribute('data-period') : '上一条';
      }
      stepPrevBtn.title = prevEntry ? ('查看：' + formatStepText(prevEntry, '上一条')) : '';
    }
    if (stepNextBtn) {
      stepNextBtn.disabled = !nextEntry;
      if (stepNextLabel) {
        stepNextLabel.textContent = nextEntry ? nextEntry.getAttribute('data-period') : '下一条';
      }
      stepNextBtn.title = nextEntry ? ('查看：' + formatStepText(nextEntry, '下一条')) : '';
    }

    if (options.focusTab) {
      var activeBtn = visible[targetIndex].querySelector('[data-select-milestone]');
      if (activeBtn) activeBtn.focus();
    }
  }

  function applyFilter(filterId) {
    state.filter = filterId;

    filterBtns.forEach(function (btn) {
      var active = btn.getAttribute('data-filter') === filterId;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-selected', active ? 'true' : 'false');
    });

    function matches(el) {
      if (filterId === 'all') return true;
      var cats = (el.getAttribute('data-categories') || '').split(',');
      return cats.indexOf(filterId) !== -1;
    }

    railEntries.forEach(function (entry) {
      entry.hidden = !matches(entry);
    });

    matrixCells.forEach(function (cell) {
      cell.hidden = !matches(cell);
    });

    if (matrixClosing) {
      matrixClosing.hidden = filterId !== 'all';
    }

    selectMilestone(state.activeId, { animate: true });
  }

  function applyOrder(order) {
    state.order = order;
    if (careerSection) {
      careerSection.setAttribute('data-order', order);
    }
    if (orderLabel) {
      orderLabel.textContent = order === 'desc' ? '最新优先' : '时间正序';
    }

    function sortChildren(container, items) {
      var sorted = items.slice().sort(function (a, b) {
        var ia = parseInt(a.getAttribute('data-orig-index'), 10) || 0;
        var ib = parseInt(b.getAttribute('data-orig-index'), 10) || 0;
        return order === 'desc' ? ia - ib : ib - ia;
      });
      sorted.forEach(function (el) {
        container.appendChild(el);
      });
    }

    if (rail) sortChildren(rail, railEntries);
    if (matrix) {
      sortChildren(matrix, matrixCells);
      if (matrixClosing) matrix.appendChild(matrixClosing);
    }

    selectMilestone(state.activeId);
  }

  function applyView(viewMode) {
    state.view = viewMode;
    if (careerSection) {
      careerSection.setAttribute('data-view', viewMode);
    }
    if (matrix) {
      matrix.hidden = viewMode !== 'matrix';
    }
    viewBtns.forEach(function (btn) {
      var active = btn.getAttribute('data-view-mode') === viewMode;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-selected', active ? 'true' : 'false');
    });
  }

  // Click on rail milestone button
  railEntries.forEach(function (entry) {
    var btn = entry.querySelector('[data-select-milestone]');
    if (!btn) return;
    btn.addEventListener('click', function () {
      var id = btn.getAttribute('data-select-milestone');
      selectMilestone(id, { animate: true });
    });
  });

  // Keyboard navigation inside rail tablist
  if (rail) {
    rail.addEventListener('keydown', function (e) {
      var key = e.key;
      if (key !== 'ArrowDown' && key !== 'ArrowUp' && key !== 'Home' && key !== 'End') {
        return;
      }
      var visible = getOrderedVisibleEntries();
      if (!visible.length) return;

      var curIdx = visible.findIndex(function (el) {
        return el.getAttribute('data-rail-entry') === state.activeId;
      });
      if (curIdx === -1) curIdx = 0;

      var nextIdx = curIdx;
      if (key === 'ArrowDown') nextIdx = (curIdx + 1) % visible.length;
      if (key === 'ArrowUp') nextIdx = (curIdx - 1 + visible.length) % visible.length;
      if (key === 'Home') nextIdx = 0;
      if (key === 'End') nextIdx = visible.length - 1;

      e.preventDefault();
      var nextId = visible[nextIdx].getAttribute('data-rail-entry');
      selectMilestone(nextId, { focusTab: true, animate: true });
    });
  }

  // Prev / Next stage buttons
  if (stepPrevBtn) {
    stepPrevBtn.addEventListener('click', function () {
      var visible = getOrderedVisibleEntries();
      var idx = visible.findIndex(function (el) {
        return el.getAttribute('data-rail-entry') === state.activeId;
      });
      if (idx > 0) {
        selectMilestone(visible[idx - 1].getAttribute('data-rail-entry'), { animate: true });
      }
    });
  }

  if (stepNextBtn) {
    stepNextBtn.addEventListener('click', function () {
      var visible = getOrderedVisibleEntries();
      var idx = visible.findIndex(function (el) {
        return el.getAttribute('data-rail-entry') === state.activeId;
      });
      if (idx !== -1 && idx < visible.length - 1) {
        selectMilestone(visible[idx + 1].getAttribute('data-rail-entry'), { animate: true });
      }
    });
  }

  // Filter tabs
  filterBtns.forEach(function (btn) {
    btn.addEventListener('click', function () {
      applyFilter(btn.getAttribute('data-filter'));
    });
  });

  // View toggle tabs
  viewBtns.forEach(function (btn) {
    btn.addEventListener('click', function () {
      applyView(btn.getAttribute('data-view-mode'));
    });
  });

  // Jump from matrix cell back to focused detail view
  jumpFocusBtns.forEach(function (btn) {
    btn.addEventListener('click', function () {
      var id = btn.getAttribute('data-jump-focus');
      applyView('focus');
      selectMilestone(id, { animate: true });
    });
  });

  // Order toggle
  if (orderToggleBtn) {
    orderToggleBtn.addEventListener('click', function () {
      applyOrder(state.order === 'desc' ? 'asc' : 'desc');
    });
  }

  // One-click email copy
  var copyBtn = root.querySelector('[data-copy-email]');
  if (copyBtn) {
    var copyTimer = null;
    var copyLabel = copyBtn.querySelector('[data-copy-label]');

    function markCopied() {
      copyBtn.classList.add('is-copied');
      if (copyLabel) copyLabel.textContent = '已复制';
      if (copyTimer) clearTimeout(copyTimer);
      copyTimer = setTimeout(function () {
        copyBtn.classList.remove('is-copied');
        if (copyLabel) copyLabel.textContent = '复制';
      }, 1800);
    }

    copyBtn.addEventListener('click', function () {
      var email = copyBtn.getAttribute('data-copy-email');
      if (!email) return;

      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(email).then(markCopied).catch(function () {
          fallbackCopy(email);
        });
      } else {
        fallbackCopy(email);
      }
    });

    function fallbackCopy(text) {
      var input = document.createElement('textarea');
      input.value = text;
      input.setAttribute('readonly', '');
      input.style.position = 'fixed';
      input.style.opacity = '0';
      document.body.appendChild(input);
      input.select();
      try {
        document.execCommand('copy');
        markCopied();
      } catch (err) {
        // Ignore clipboard errors gracefully
      }
      document.body.removeChild(input);
    }
  }

  // Initialize state cleanly (no entrance animation on initial load so panel renders immediately at rest)
  selectMilestone(state.activeId, { animate: false });
})();
