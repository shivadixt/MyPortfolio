/**
 * Shared GitHub Contribution Graph Renderer
 * Used by both Bauhaus (root) and Original (/original) portfolio themes.
 * Renders immediately from verified profile snapshot and refreshes live via GitHub Contributions API.
 */
(function () {
    'use strict';

    const USERNAME = 'shivadixt';
    const API_URL = `https://github-contributions-api.jogruber.de/v4/${USERNAME}?y=last`;
    const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const FULL_MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
    const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

    // Verified fallback snapshot for @shivadixt (starts 2025-11-23, 369 days, 306 contributions)
    const SNAPSHOT_START_UTC = Date.UTC(2025, 10, 23);
    const SNAPSHOT_COUNTS = [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,0,0,0,0,0,1,0,0,0,0,0,0,0,0,0,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,2,2,1,2,2,1,1,1,1,1,1,1,0,1,9,1,1,0,0,0,2,8,1,1,2,4,3,0,1,2,3,13,0,10,3,0,3,9,0,0,1,2,2,7,3,1,1,1,1,1,1,7,6,1,1,2,2,6,7,6,2,1,6,1,1,3,4,3,5,8,2,1,6,11,3,2,4,2,2,1,1,1,4,0,2,4,2,0,1,3,5,3,3,2,2,4,2,1,0,2,0,0,0,0,0,5,0,3,1,0,1,6,0,3,0,5,2,2,0,0,0,0,0,0,0,0,0,0,0,0,0,0,5,0,0,0,1,1,0,0];
    const SNAPSHOT_LEVELS = '000000000000000000000000000000000000000000000000000000000000000000000000000001000000000000000000000000000000001100000000000000110000000000000000000000100000100000000010000000000000000000000000100000000000000000000000000000000000011111111111101311000131112101114041013001113111111132111123211211121231124112111112012101121111211010000020110120102110000000000000020001100';

    function buildSnapshotData() {
        const contributions = SNAPSHOT_COUNTS.map((count, i) => {
            const d = new Date(SNAPSHOT_START_UTC + i * 86400000);
            const yyyy = d.getUTCFullYear();
            const mm = String(d.getUTCMonth() + 1).padStart(2, '0');
            const dd = String(d.getUTCDate()).padStart(2, '0');
            return {
                date: `${yyyy}-${mm}-${dd}`,
                count,
                level: Number(SNAPSHOT_LEVELS[i] || 0)
            };
        });
        return {
            total: { lastYear: 306 },
            contributions
        };
    }

    function parseUtcDate(dateStr) {
        const [y, m, d] = dateStr.split('-').map(Number);
        return new Date(Date.UTC(y, m - 1, d));
    }

    function formatFriendlyDate(dateStr) {
        const dt = parseUtcDate(dateStr);
        const dayName = WEEKDAYS[dt.getUTCDay()];
        const monthName = FULL_MONTHS[dt.getUTCMonth()];
        const dayNum = dt.getUTCDate();
        const year = dt.getUTCFullYear();
        return `${dayName}, ${monthName} ${dayNum}, ${year}`;
    }

    function formatContributionText(count, dateStr) {
        const noun = count === 1 ? 'contribution' : 'contributions';
        const prefix = count === 0 ? 'No' : String(count);
        return `${prefix} ${noun} on ${formatFriendlyDate(dateStr)}`;
    }

    function computeStats(data) {
        const days = Array.isArray(data.contributions) ? data.contributions : [];
        let total = typeof data?.total?.lastYear === 'number' ? data.total.lastYear : 0;
        let activeDays = 0;
        let longestStreak = 0;
        let runningStreak = 0;
        let bestDayCount = 0;
        let sumCount = 0;

        for (const day of days) {
            const count = Number(day.count || 0);
            sumCount += count;
            if (count > 0) {
                activeDays++;
                runningStreak++;
                if (runningStreak > longestStreak) longestStreak = runningStreak;
                if (count > bestDayCount) bestDayCount = count;
            } else {
                runningStreak = 0;
            }
        }

        if (!total) total = sumCount;
        return { total, activeDays, longestStreak, bestDayCount };
    }

    function renderGraphInto(root, data, sourceLabel) {
        const rawDays = Array.isArray(data.contributions) ? data.contributions : [];
        if (!rawDays.length) return;

        const firstDate = parseUtcDate(rawDays[0].date);
        const leadingPad = firstDate.getUTCDay();
        const totalSlots = leadingPad + rawDays.length;
        const weeks = Math.ceil(totalSlots / 7);

        // Update section-level stats elements
        const stats = computeStats(data);
        const section = root.closest('section') || document;
        const totalEl = section.querySelector('[data-gh-total]');
        const activeEl = section.querySelector('[data-gh-active]');
        const streakEl = section.querySelector('[data-gh-streak]');
        const bestEl = section.querySelector('[data-gh-best]');
        const statusEl = section.querySelector('[data-gh-status]');

        if (totalEl) totalEl.textContent = stats.total.toLocaleString();
        if (activeEl) activeEl.textContent = String(stats.activeDays);
        if (streakEl) streakEl.textContent = String(stats.longestStreak);
        if (bestEl) bestEl.textContent = String(stats.bestDayCount);
        if (statusEl) statusEl.textContent = sourceLabel;

        root.style.setProperty('--gh-weeks', String(weeks));

        // Build month label track aligned with week columns
        const monthsTrack = root.querySelector('.gh-months-row');
        const daysGrid = root.querySelector('.gh-days-grid');
        const readoutEl = root.querySelector('[data-gh-readout]');
        const tooltipEl = root.querySelector('.gh-floating-tooltip');

        if (!monthsTrack || !daysGrid) return;

        monthsTrack.innerHTML = '';
        daysGrid.innerHTML = '';

        const defaultReadout = readoutEl ? (readoutEl.getAttribute('data-default-text') || `${stats.total} contributions in the last year — hover or tap any square`) : '';
        if (readoutEl) readoutEl.textContent = defaultReadout;

        // Calculate month labels per week column
        const monthMarkers = [];
        let lastMonth = -1;

        for (let w = 0; w < weeks; w++) {
            const firstIdxInWeek = Math.max(0, w * 7 - leadingPad);
            if (firstIdxInWeek >= rawDays.length) break;

            // Check if a 1st-of-month appears in this week, otherwise week 0 takes its starting month
            let markerMonth = null;
            for (let d = 0; d < 7; d++) {
                const idx = w * 7 + d - leadingPad;
                if (idx >= 0 && idx < rawDays.length) {
                    const dt = parseUtcDate(rawDays[idx].date);
                    if (w === 0 && d === leadingPad) {
                        markerMonth = dt.getUTCMonth();
                        lastMonth = markerMonth;
                    } else if (dt.getUTCDate() === 1 && dt.getUTCMonth() !== lastMonth) {
                        markerMonth = dt.getUTCMonth();
                        lastMonth = markerMonth;
                        break;
                    }
                }
            }

            if (markerMonth !== null) {
                monthMarkers.push({ week: w, label: MONTH_NAMES[markerMonth] });
            }
        }

        // Prevent month label collision when two month boundaries are only 1 column apart at the left edge
        const filteredMarkers = monthMarkers.filter((marker, idx) => {
            if (idx === 0 && monthMarkers[1] && monthMarkers[1].week - marker.week < 2) {
                return false;
            }
            return true;
        });

        for (const marker of filteredMarkers) {
            const span = document.createElement('span');
            span.className = 'gh-month-label';
            span.textContent = marker.label;
            span.style.gridColumn = `${marker.week + 1} / span 3`;
            monthsTrack.appendChild(span);
        }

        // Render grid cells (pad leading days so column 0 starts cleanly on Sunday)
        const frag = document.createDocumentFragment();
        for (let i = 0; i < leadingPad; i++) {
            const empty = document.createElement('span');
            empty.className = 'gh-day-spacer';
            empty.setAttribute('aria-hidden', 'true');
            frag.appendChild(empty);
        }

        for (const entry of rawDays) {
            const count = Number(entry.count || 0);
            const level = Math.max(0, Math.min(4, Number(entry.level || 0)));
            const label = formatContributionText(count, entry.date);

            const cell = document.createElement('button');
            cell.type = 'button';
            cell.className = 'gh-day-cell';
            cell.setAttribute('data-level', String(level));
            cell.setAttribute('data-date', entry.date);
            cell.setAttribute('data-count', String(count));
            cell.setAttribute('aria-label', label);
            cell.setAttribute('data-label', label);
            frag.appendChild(cell);
        }

        daysGrid.appendChild(frag);

        // Bind clean delegated events once per container
        if (!root.dataset.ghBound) {
            root.dataset.ghBound = '1';
            let selectedCell = null;

            const showCellInfo = (cell) => {
                if (!cell) return;
                const text = cell.getAttribute('data-label') || '';
                const currentReadout = root.querySelector('[data-gh-readout]');
                if (currentReadout) currentReadout.textContent = text;

                if (tooltipEl) {
                    tooltipEl.textContent = text;
                    tooltipEl.classList.add('visible');

                    const board = root.querySelector('.gh-board-inner');
                    if (board) {
                        const cellRect = cell.getBoundingClientRect();
                        const boardRect = board.getBoundingClientRect();
                        const rawLeft = cellRect.left - boardRect.left + cellRect.width / 2;
                        const clampedLeft = Math.max(96, Math.min(boardRect.width - 96, rawLeft));
                        const topPos = cellRect.top - boardRect.top;
                        tooltipEl.style.left = `${clampedLeft}px`;
                        tooltipEl.style.top = `${topPos}px`;
                    }
                }
            };

            const hideTooltip = () => {
                if (tooltipEl) tooltipEl.classList.remove('visible');
                const currentReadout = root.querySelector('[data-gh-readout]');
                if (currentReadout) {
                    if (selectedCell) {
                        currentReadout.textContent = selectedCell.getAttribute('data-label') || '';
                    } else {
                        currentReadout.textContent = currentReadout.getAttribute('data-default-text') || defaultReadout;
                    }
                }
            };

            root.addEventListener('pointerover', (e) => {
                const cell = e.target.closest('.gh-day-cell');
                if (cell) showCellInfo(cell);
            });

            root.addEventListener('focusin', (e) => {
                const cell = e.target.closest('.gh-day-cell');
                if (cell) showCellInfo(cell);
            });

            root.addEventListener('mouseleave', () => {
                hideTooltip();
            });

            root.addEventListener('focusout', (e) => {
                if (!root.contains(e.relatedTarget)) hideTooltip();
            });

            root.addEventListener('click', (e) => {
                const cell = e.target.closest('.gh-day-cell');
                if (!cell) return;

                if (selectedCell === cell) {
                    cell.classList.remove('is-selected');
                    selectedCell = null;
                    hideTooltip();
                } else {
                    if (selectedCell) selectedCell.classList.remove('is-selected');
                    selectedCell = cell;
                    cell.classList.add('is-selected');
                    showCellInfo(cell);
                }
            });
        }
    }

    async function initGitHubGraphs() {
        const graphs = document.querySelectorAll(`[data-github-graph]`);
        if (!graphs.length) return;

        // 1. Immediate zero-latency render from snapshot
        const fallback = buildSnapshotData();
        graphs.forEach((el) => renderGraphInto(el, fallback, 'SNAPSHOT'));

        // 2. Live refresh from GitHub contributions API
        try {
            const controller = new AbortController();
            const timer = setTimeout(() => controller.abort(), 7000);
            const res = await fetch(API_URL, { signal: controller.signal, headers: { Accept: 'application/json' } });
            clearTimeout(timer);

            if (!res.ok) return;
            const liveData = await res.json();
            if (liveData && Array.isArray(liveData.contributions) && liveData.contributions.length > 0) {
                graphs.forEach((el) => renderGraphInto(el, liveData, 'LIVE SYNC'));
            }
        } catch (_err) {
            // Keep clean snapshot rendered quietly on offline/blocked networks
        }
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initGitHubGraphs);
    } else {
        initGitHubGraphs();
    }
})();
