let currentUser = null;
let feedbackData = JSON.parse(localStorage.getItem('feedbackData')) || [];


function showLoader() {
    const ls = document.getElementById('loading-screen');
    ls.classList.remove('hidden');
    ls.classList.add('visible');
}

function hideLoader(callback) {
    setTimeout(() => {
        const ls = document.getElementById('loading-screen');
        ls.classList.remove('visible');
        ls.classList.add('hidden');
        if (callback) callback();
    }, 3000); // Bilis ng loading screen
}
function loadInterpretation() {
    // Load current semester settings first to pre-fill filter
    fetch('semester_settings.php?action=get')
    .then(r => r.json())
    .then(data => {
        if (data.success) {
            const sem = data.data['current_semester']    || '1st Semester';
            const sy  = data.data['current_school_year'] || '2025-2026';
            const semSelect = document.getElementById('filter-sem');
            const syInput   = document.getElementById('filter-sy');
            if (semSelect) semSelect.value = sem;
            if (syInput)   syInput.value   = sy;
        }
        applyInterpretationFilter();
    })
    .catch(() => applyInterpretationFilter());
}


//  dito yung Donwload button
function applyInterpretationFilter() {
    const container = document.getElementById('interpretation-list');
    if (!container) return;
    container.innerHTML = '<p style="color:#999;text-align:center;">Loading...</p>';

    const sem = document.getElementById('filter-sem')?.value || '';
    const sy  = document.getElementById('filter-sy')?.value  || '';

    let url = 'get_interpretation.php';
    if (sem || sy) url += `?semester=${encodeURIComponent(sem)}&school_year=${encodeURIComponent(sy)}`;

    fetch(url)
    .then(r => r.json())
    .then(data => {
        if (!data.success || !data.data.length) {
            container.innerHTML = `
                <div style="text-align:center;padding:40px;color:#999;">
                    <i class="fa-solid fa-inbox" style="font-size:40px;margin-bottom:10px;display:block;"></i>
                    No evaluation data found for <strong>${sem} — ${sy}</strong>.
                </div>`;
            return;
        }

        const first = data.data[0];

        const semesterBadge = `
            <div style="background:#e8f5e9;border-radius:8px;padding:10px 16px;margin-bottom:20px;display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
                <i class="fa-solid fa-calendar" style="color:#054625;"></i>
                <span style="color:#054625;font-weight:bold;">
                    Showing: ${first.current_semester} — ${first.current_school_year}
                </span>
            </div>`;

        container.innerHTML = semesterBadge + data.data.map((d, idx) => {
            const hasRatings  = d.rated_count > 0;
            const color       = hasRatings ? d.color : '#757575';
            const levelDisplay = hasRatings ? d.level : 'No Ratings';

            const trendHtml = d.trend ?
                (d.trend.direction === 'same'
                    ? `<span style="color:#999;font-size:12px;">● No change from previous semester</span>`
                    : `<span style="color:${d.trend.color};font-size:12px;font-weight:bold;">
                        ${d.trend.icon} ${d.trend.direction === 'up' ? 'Improved' : 'Declined'}
                        by ${d.trend.diff} (${d.prev_avg?.toFixed(1) || 'N/A'} → ${d.avg_rating.toFixed(1)} ⭐)
                       </span>`)
                : `<span style="color:#999;font-size:12px;">${hasRatings ? 'No previous data' : 'Awaiting first ratings'}</span>`;

            // ── Evaluation rows ──
            const evalRows = d.evaluations.length
                ? d.evaluations.map(e => `
                    <tr>
                        <td style="padding:8px;border-bottom:1px solid #eee;">${e.username}</td>
                        <td style="padding:8px;border-bottom:1px solid #eee;text-align:center;">⭐ ${e.avg_rating}</td>
                        <td style="padding:8px;border-bottom:1px solid #eee;color:#555;">${e.comment || '—'}</td>
                    </tr>`).join('')
                : `<tr><td colspan="3" style="padding:12px;text-align:center;color:#999;">No evaluation submissions yet.</td></tr>`;

            // ── Survey rows ──
            const surveyRows = d.surveys.length
                ? d.surveys.map(s => `
                    <tr>
                        <td style="padding:8px;border-bottom:1px solid #eee;">${s.username}</td>
                        <td style="padding:8px;border-bottom:1px solid #eee;color:#555;">${s.q1 || '—'}</td>
                        <td style="padding:8px;border-bottom:1px solid #eee;color:#555;">${s.q2 || '—'}</td>
                        <td style="padding:8px;border-bottom:1px solid #eee;color:#555;">${s.q3 || '—'}</td>
                        <td style="padding:8px;border-bottom:1px solid #eee;color:#555;">${s.q4 || '—'}</td>
                    </tr>`).join('')
                : `<tr><td colspan="5" style="padding:12px;text-align:center;color:#999;">No survey submissions yet.</td></tr>`;

            // ── Poll rows ──
            const pollRows = d.polls.length
                ? d.polls.map(p => `
                    <tr>
                        <td style="padding:8px;border-bottom:1px solid #eee;">${p.username}</td>
                        <td style="padding:8px;border-bottom:1px solid #eee;text-align:center;">${p.p1 || '—'}</td>
                        <td style="padding:8px;border-bottom:1px solid #eee;text-align:center;">${p.p2 || '—'}</td>
                        <td style="padding:8px;border-bottom:1px solid #eee;text-align:center;">${p.p3 || '—'}</td>
                        <td style="padding:8px;border-bottom:1px solid #eee;text-align:center;">${p.p4 || '—'}</td>
                        <td style="padding:8px;border-bottom:1px solid #eee;text-align:center;">${p.p5 || '—'}</td>
                    </tr>`).join('')
                : `<tr><td colspan="6" style="padding:12px;text-align:center;color:#999;">No poll submissions yet.</td></tr>`;

            // ── Suggestion rows ──
           // AFTER ✅ — anonymous
const suggRows = d.suggestions.length
    ? d.suggestions.map(s => `
        <tr>
            <td style="padding:8px;border-bottom:1px solid #eee;">
                <span style="background:#f3e5f5;color:#6a1b9a;padding:2px 8px;border-radius:20px;font-size:11px;">Anonymous</span>
            </td>
            <td style="padding:8px;border-bottom:1px solid #eee;">
                <span style="background:#f3e5f5;color:#6a1b9a;padding:2px 8px;border-radius:20px;font-size:11px;">${s.category}</span>
            </td>
            <td style="padding:8px;border-bottom:1px solid #eee;color:#555;">${s.suggestion}</td>
        </tr>`).join('')
                : `<tr><td colspan="3" style="padding:12px;text-align:center;color:#999;">No suggestions yet.</td></tr>`;

            return `
            <div style="background:white;border-radius:12px;padding:20px;margin-bottom:24px;box-shadow:0 2px 8px rgba(0,0,0,0.08);border-left:5px solid ${color};">

                <!-- Header -->
                <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;">
                    <h3 style="margin:0;color:#333;font-size:16px;">${d.subject}</h3>
                    <div style="display:flex;align-items:center;gap:8px;">
                        <span style="background:${color};color:white;padding:4px 14px;border-radius:20px;font-size:13px;font-weight:bold;">${levelDisplay}</span>
                        <button onclick="downloadInstructor('${d.subject.replace(/'/g, "\\'")}')"
                            style="background:#28a745;color:white;border:none;padding:4px 10px;border-radius:6px;cursor:pointer;font-size:12px;">⬇</button>
                    </div>
                </div>

                <!-- Stats -->
                <div style="margin-top:12px;display:grid;grid-template-columns:1fr 1fr 1fr;gap:10px;">
                    <div style="background:#f8f9fa;border-radius:8px;padding:12px;text-align:center;">
                        <div style="font-size:11px;color:#666;font-weight:bold;margin-bottom:4px;">👥 TOTAL RESPONSES</div>
                        <div style="font-size:24px;font-weight:bold;color:${color};">${d.total_responses}</div>
                        <div style="font-size:10px;color:#999;">unique students</div>
                    </div>
                    <div style="background:#f8f9fa;border-radius:8px;padding:12px;text-align:center;">
                        <div style="font-size:11px;color:#666;font-weight:bold;margin-bottom:4px;">⭐ AVG RATING</div>
                        <div style="font-size:24px;font-weight:bold;color:${color};">${hasRatings ? d.avg_rating.toFixed(2) : '—'}</div>
                        <div style="font-size:10px;color:#999;">out of 5.00</div>
                    </div>
                    <div style="background:#f8f9fa;border-radius:8px;padding:12px;text-align:center;">
                        <div style="font-size:11px;color:#666;font-weight:bold;margin-bottom:4px;">📋 EVALUATIONS</div>
                        <div style="font-size:24px;font-weight:bold;color:${color};">${d.rated_count}</div>
                        <div style="font-size:10px;color:#999;">students rated</div>
                    </div>
                </div>

                <!-- Trend -->
                <div style="margin-top:10px;background:#f8f9fa;border-radius:8px;padding:10px 12px;">
                    <i class="fa-solid fa-chart-line" style="color:#666;margin-right:6px;"></i>
                    ${trendHtml}
                </div>

                ${hasRatings ? `
                <!-- Interpretation & Recommendation -->
                <div style="margin-top:10px;display:grid;grid-template-columns:1fr 1fr;gap:10px;">
                    <div style="background:#f8f9fa;border-radius:8px;padding:12px;">
                        <div style="font-size:11px;color:#666;font-weight:bold;margin-bottom:4px;">📋 INTERPRETATION</div>
                        <p style="margin:0;color:#333;font-size:13px;line-height:1.6;">${d.interpretation}</p>
                    </div>
                    <div style="background:#fff8e1;border-radius:8px;padding:12px;">
                        <div style="font-size:11px;color:#666;font-weight:bold;margin-bottom:4px;">💡 RECOMMENDATION</div>
                        <p style="margin:0;color:#333;font-size:13px;line-height:1.6;">${d.recommendation}</p>
                    </div>
                </div>` : ''}

                <!-- Collapsible Feedback Sections -->
                <div style="margin-top:16px;">

                    <!-- Evaluation -->
                    <div style="border:1px solid #e0e0e0;border-radius:8px;margin-bottom:8px;overflow:hidden;">
                        <div onclick="toggleSection('eval-${idx}')"
                            style="background:#e8f5e9;padding:10px 14px;cursor:pointer;display:flex;justify-content:space-between;align-items:center;">
                            <span style="color:#2e7d32;font-weight:bold;font-size:13px;">📋 Evaluation Form (${d.evaluations.length})</span>
                            <i id="eval-${idx}-icon" class="fa-solid fa-chevron-down" style="color:#2e7d32;font-size:12px;"></i>
                        </div>
                        <div id="eval-${idx}" style="display:none;overflow-x:auto;">
                            <table style="width:100%;border-collapse:collapse;font-size:13px;">
                                <thead style="background:#f5f5f5;">
                                    <tr>
                                        <th style="padding:8px;text-align:left;border-bottom:2px solid #e0e0e0;">Student</th>
                                        <th style="padding:8px;text-align:center;border-bottom:2px solid #e0e0e0;">Rating</th>
                                        <th style="padding:8px;text-align:left;border-bottom:2px solid #e0e0e0;">Comment</th>
                                    </tr>
                                </thead>
                                <tbody>${evalRows}</tbody>
                            </table>
                        </div>
                    </div>

                    <!-- Survey -->
                    <div style="border:1px solid #e0e0e0;border-radius:8px;margin-bottom:8px;overflow:hidden;">
                        <div onclick="toggleSection('survey-${idx}')"
                            style="background:#e3f2fd;padding:10px 14px;cursor:pointer;display:flex;justify-content:space-between;align-items:center;">
                            <span style="color:#1565c0;font-weight:bold;font-size:13px;">📝 Open-ended Survey (${d.surveys.length})</span>
                            <i id="survey-${idx}-icon" class="fa-solid fa-chevron-down" style="color:#1565c0;font-size:12px;"></i>
                        </div>
                        <div id="survey-${idx}" style="display:none;overflow-x:auto;">
                            <table style="width:100%;border-collapse:collapse;font-size:13px;">
                                <thead style="background:#f5f5f5;">
                                    <tr>
                                        <th style="padding:8px;text-align:left;border-bottom:2px solid #e0e0e0;">Student</th>
                                        <th style="padding:8px;text-align:left;border-bottom:2px solid #e0e0e0;">Q1</th>
                                        <th style="padding:8px;text-align:left;border-bottom:2px solid #e0e0e0;">Q2</th>
                                        <th style="padding:8px;text-align:left;border-bottom:2px solid #e0e0e0;">Q3</th>
                                        <th style="padding:8px;text-align:left;border-bottom:2px solid #e0e0e0;">Q4</th>
                                    </tr>
                                </thead>
                                <tbody>${surveyRows}</tbody>
                            </table>
                        </div>
                    </div>

                    <!-- Poll -->
                    <div style="border:1px solid #e0e0e0;border-radius:8px;margin-bottom:8px;overflow:hidden;">
                        <div onclick="toggleSection('poll-${idx}')"
                            style="background:#fff3e0;padding:10px 14px;cursor:pointer;display:flex;justify-content:space-between;align-items:center;">
                            <span style="color:#e65100;font-weight:bold;font-size:13px;">📊 Quick Poll (${d.polls.length})</span>
                            <i id="poll-${idx}-icon" class="fa-solid fa-chevron-down" style="color:#e65100;font-size:12px;"></i>
                        </div>
                        <div id="poll-${idx}" style="display:none;overflow-x:auto;">
                            <table style="width:100%;border-collapse:collapse;font-size:13px;">
                                <thead style="background:#f5f5f5;">
                                    <tr>
                                        <th style="padding:8px;text-align:left;border-bottom:2px solid #e0e0e0;">Student</th>
                                        <th style="padding:8px;text-align:center;border-bottom:2px solid #e0e0e0;">P1</th>
                                        <th style="padding:8px;text-align:center;border-bottom:2px solid #e0e0e0;">P2</th>
                                        <th style="padding:8px;text-align:center;border-bottom:2px solid #e0e0e0;">P3</th>
                                        <th style="padding:8px;text-align:center;border-bottom:2px solid #e0e0e0;">P4</th>
                                        <th style="padding:8px;text-align:center;border-bottom:2px solid #e0e0e0;">P5</th>
                                    </tr>
                                </thead>
                                <tbody>${pollRows}</tbody>
                            </table>
                        </div>
                    </div>

                    <!-- Suggestions -->
                    <div style="border:1px solid #e0e0e0;border-radius:8px;margin-bottom:8px;overflow:hidden;">
                        <div onclick="toggleSection('sugg-${idx}')"
                            style="background:#f3e5f5;padding:10px 14px;cursor:pointer;display:flex;justify-content:space-between;align-items:center;">
                            <span style="color:#6a1b9a;font-weight:bold;font-size:13px;">💡 Suggestion Box (${d.suggestions.length})</span>
                            <i id="sugg-${idx}-icon" class="fa-solid fa-chevron-down" style="color:#6a1b9a;font-size:12px;"></i>
                        </div>
                        <div id="sugg-${idx}" style="display:none;overflow-x:auto;">
                            <table style="width:100%;border-collapse:collapse;font-size:13px;">
                                <thead style="background:#f5f5f5;">
                                    <tr>
                                        <th style="padding:8px;text-align:left;border-bottom:2px solid #e0e0e0;">Submitter</th>
                                        <th style="padding:8px;text-align:left;border-bottom:2px solid #e0e0e0;">Category</th>
                                        <th style="padding:8px;text-align:left;border-bottom:2px solid #e0e0e0;">Suggestion</th>
                                    </tr>
                                </thead>
                                <tbody>${suggRows}</tbody>
                            </table>
                        </div>
                    </div>

                </div>
            </div>`;
        }).join('');
    })
    .catch((err) => {
        console.error('Interpretation error:', err);
        container.innerHTML = '<p style="color:red;text-align:center;">Could not load interpretation.</p>';
    });
}

// Toggle collapse/expand
function toggleSection(id) {
    const el   = document.getElementById(id);
    const icon = document.getElementById(id + '-icon');
    if (!el) return;
    const isHidden = el.style.display === 'none';
    el.style.display   = isHidden ? 'block' : 'none';
    if (icon) {
        icon.classList.toggle('fa-chevron-down', !isHidden);
        icon.classList.toggle('fa-chevron-up',    isHidden);
    }
}

/* DOWNLOAD FUNCTIONS */
function downloadInstructor(subject) {
    const sem = document.getElementById('filter-sem')?.value || '';
    const sy  = document.getElementById('filter-sy')?.value || '';

    let url = `download_report.php?subject=${encodeURIComponent(subject)}`;

    if (sem && sy) {
        url += `&semester=${encodeURIComponent(sem)}&school_year=${encodeURIComponent(sy)}`;
    }

    window.open(url, '_blank');
}
async function setAsCurrentSemester() {
    const semester   = document.getElementById('filter-sem')?.value;
    const schoolYear = document.getElementById('filter-sy')?.value?.trim();

    if (!schoolYear || !/^\d{4}-\d{4}$/.test(schoolYear)) {
        showNotification('Please enter a valid school year (e.g. 2025-2026)', 'error');
        return;
    }

    try {
        const res  = await fetch('semester_settings.php?action=save', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ semester, school_year: schoolYear })
        });
        const json = await res.json();
        if (!json.success) throw new Error(json.message);
        showNotification(`${semester} — ${schoolYear} set as current semester!`, 'success');
    } catch (err) {
        showNotification('Error: ' + err.message, 'error');
    }
}
// ══════════════════════════════════════════
// DYNAMIC SURVEY
// ══════════════════════════════════════════
function loadSurveyQuestions() {
    fetch('get_survey_questions.php')
    .then(r => r.json())
    .then(data => {
        const container = document.getElementById('survey-questions-container');
        if (!container) return;
        if (!data.success || !data.data.length) {
            container.innerHTML = '<p style="color:#999;">No survey questions available.</p>';
            return;
        }
        container.innerHTML = data.data.map((q, i) => `
            <div class="form-group">
                <label>${i + 1}. ${q.question}${q.is_required == 1 ? ' <span style="color:red">*</span>' : ''}</label>
                <textarea name="sq${q.id}" id="sq${q.id}" rows="3" 
                    placeholder="Write your answer here..."
                    ${q.is_required == 1 ? 'required' : ''}></textarea>
            </div>
        `).join('');
    })
    .catch(() => {});
}

// ══════════════════════════════════════════
// DYNAMIC POLL
// ══════════════════════════════════════════
function loadPollQuestions() {
    fetch('get_poll_questions.php')
    .then(r => r.json())
    .then(data => {
        const container = document.getElementById('poll-questions-container');
        if (!container) return;
        if (!data.success || !data.data.length) {
            container.innerHTML = '<p style="color:#999;">No poll questions available.</p>';
            return;
        }
        container.innerHTML = data.data.map((q, i) => {
            const options = q.type === 'yes_no'
                ? ['Yes', 'No']
                : ['Strongly Agree', 'Agree', 'Disagree', 'Strongly Disagree'];
            return `
                <div class="poll-question">
                    <p><strong>${i + 1}. ${q.question}</strong></p>
                    ${options.map(opt => `
                        <label><input type="radio" name="pq${q.id}" value="${opt}"> ${opt}</label>
                    `).join('')}
                </div>`;
        }).join('');
    })
    .catch(() => {});
}

// ══════════════════════════════════════════
// DYNAMIC SUGGESTION CATEGORIES
// ══════════════════════════════════════════
function loadSuggestionCategories() {
    fetch('get_suggestion_categories.php')
    .then(r => r.json())
    .then(data => {
        const sel = document.getElementById('suggestion-category');
        if (!sel) return;
        while (sel.options.length > 1) sel.remove(1);
        if (!data.success) return;
        data.data.forEach(c => {
            const opt = document.createElement('option');
            opt.value = c.category;
            opt.textContent = c.category;
            sel.appendChild(opt);
        });
    })
    .catch(() => {});
}

// ══════════════════════════════════════════
// ADMIN — MANAGE SURVEY QUESTIONS
// ══════════════════════════════════════════
function loadAdminSurveyQuestions() {
    const container = document.getElementById('survey-admin-list');
    if (!container) return;
    container.innerHTML = '<p style="color:#999;text-align:center;">Loading...</p>';

    fetch('manage_survey_questions.php?action=get_all')
    .then(r => r.json())
    .then(data => {
        if (!data.success || !data.data.length) {
            container.innerHTML = '<p style="color:#999;text-align:center;">No questions found.</p>';
            return;
        }
        container.innerHTML = `
            <table class="data-table" style="width:100%;">
                <thead><tr><th>#</th><th>Question</th><th>Required</th><th>Status</th><th>Action</th></tr></thead>
                <tbody>
                    ${data.data.map((q, i) => `
                        <tr>
                            <td>${i + 1}</td>
                            <td>${q.question}</td>
                            <td>${q.is_required == 1 ? '<span style="color:#2e7d32;">Yes</span>' : 'No'}</td>
                            <td><span style="background:${q.is_active == 1 ? '#e8f5e9' : '#ffebee'};color:${q.is_active == 1 ? '#2e7d32' : '#c62828'};padding:2px 8px;border-radius:20px;font-size:11px;">
                                ${q.is_active == 1 ? 'Active' : 'Inactive'}
                            </span></td>
                            <td style="white-space:nowrap;">
                                <button onclick="openEditSurveyModal(${q.id}, '${q.question.replace(/'/g, "\\'")}', ${q.is_required}, ${q.sort_order})" style="padding:4px 10px;font-size:11px;margin:2px;background:#1565c0;">Edit</button>
                                <button onclick="toggleSurveyQuestion(${q.id})" style="padding:4px 10px;font-size:11px;margin:2px;background:${q.is_active == 1 ? '#e65100' : '#054625'};">
                                    ${q.is_active == 1 ? 'Deactivate' : 'Activate'}
                                </button>
                                <button onclick="deleteSurveyQuestion(${q.id})" style="padding:4px 10px;font-size:11px;margin:2px;background:#c62828;">Delete</button>
                            </td>
                        </tr>`).join('')}
                </tbody>
            </table>`;
    })
    .catch(() => {
        container.innerHTML = '<p style="color:red;text-align:center;">Could not load questions.</p>';
    });
}

function openAddSurveyModal() {
    document.getElementById('survey-q-text').value     = '';
    document.getElementById('survey-q-required').value = '1';
    document.getElementById('survey-q-order').value    = '';
    document.getElementById('survey-q-modal').style.display = 'flex';
}

function closeAddSurveyModal() {
    document.getElementById('survey-q-modal').style.display = 'none';
}

async function saveSurveyQuestion() {
    const question    = document.getElementById('survey-q-text').value.trim();
    const is_required = parseInt(document.getElementById('survey-q-required').value);
    const sort_order  = parseInt(document.getElementById('survey-q-order').value) || 0;

    if (!question) { alert('Please enter the question.'); return; }

    try {
        const res  = await fetch('manage_survey_questions.php?action=add', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ question, is_required, sort_order })
        });
        const json = await res.json();
        if (!json.success) throw new Error(json.message);
        closeAddSurveyModal();
        loadAdminSurveyQuestions();
        showNotification('Survey question added!', 'success');
    } catch (err) { alert('Error: ' + err.message); }
}

async function toggleSurveyQuestion(id) {
    try {
        const res  = await fetch('manage_survey_questions.php?action=toggle', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ id })
        });
        const json = await res.json();
        if (!json.success) throw new Error(json.message);
        loadAdminSurveyQuestions();
        showNotification('Question updated!', 'success');
    } catch (err) { alert('Error: ' + err.message); }
}

async function deleteSurveyQuestion(id) {
    if (!confirm('Delete this question?')) return;
    try {
        const res  = await fetch('manage_survey_questions.php?action=delete', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ id })
        });
        const json = await res.json();
        if (!json.success) throw new Error(json.message);
        loadAdminSurveyQuestions();
        showNotification('Question deleted!', 'success');
    } catch (err) { alert('Error: ' + err.message); }
}

// ══ MANAGE USERS — EDIT & ACTIVATE/DEACTIVATE ══
function openEditUserModal(studentNumber, fullName, email, userType) {
    document.getElementById('edit-user-sn').value       = studentNumber;
    document.getElementById('edit-user-name').value     = fullName;
    document.getElementById('edit-user-email').value    = email;
    document.getElementById('edit-user-type').value     = userType;
    document.getElementById('edit-user-modal').style.display = 'flex';
}

function closeEditUserModal() {
    document.getElementById('edit-user-modal').style.display = 'none';
}

async function saveEditUser() {
    const studentNumber = document.getElementById('edit-user-sn').value;
    const fullName      = document.getElementById('edit-user-name').value.trim();
    const email         = document.getElementById('edit-user-email').value.trim();
    const userType      = document.getElementById('edit-user-type').value;

    if (!fullName || !email) {
        showNotification('Please fill in all fields.', 'error');
        return;
    }

    try {
        const res  = await fetch('update_user.php', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ action: 'edit', student_number: studentNumber, full_name: fullName, email, user_type: userType })
        });
        const json = await res.json();
        if (!json.success) throw new Error(json.message);
        closeEditUserModal();
        loadLimitInfo();
        showNotification('User updated successfully!', 'success');
    } catch (err) {
        showNotification('Error: ' + err.message, 'error');
    }
}

async function toggleUserStatus(studentNumber, newStatus) {
    const action = newStatus == 1 ? 'activate' : 'deactivate';
    if (!confirm(`Are you sure you want to ${action} this user?`)) return;

    try {
        const res  = await fetch('update_user.php', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ action: 'toggle_status', student_number: studentNumber, is_active: newStatus })
        });
        const json = await res.json();
        if (!json.success) throw new Error(json.message);
        loadLimitInfo();
        showNotification(`User ${action}d successfully!`, 'success');
    } catch (err) {
        showNotification('Error: ' + err.message, 'error');
    }
}

// ══════════════════════════════════════════
// ADMIN — MANAGE POLL QUESTIONS
// ══════════════════════════════════════════
function loadAdminPollQuestions() {
    const container = document.getElementById('poll-admin-list');
    if (!container) return;
    container.innerHTML = '<p style="color:#999;text-align:center;">Loading...</p>';

    fetch('manage_poll_questions.php?action=get_all')
    .then(r => r.json())
    .then(data => {
        if (!data.success || !data.data.length) {
            container.innerHTML = '<p style="color:#999;text-align:center;">No questions found.</p>';
            return;
        }
        container.innerHTML = `
            <table class="data-table" style="width:100%;">
                <thead><tr><th>#</th><th>Question</th><th>Type</th><th>Status</th><th>Action</th></tr></thead>
                <tbody>
                    ${data.data.map((q, i) => `
                        <tr>
                            <td>${i + 1}</td>
                            <td>${q.question}</td>
                            <td><span style="background:#e3f2fd;color:#1565c0;padding:2px 8px;border-radius:20px;font-size:11px;">
                                ${q.type === 'yes_no' ? 'Yes / No' : 'Agree / Disagree'}
                            </span></td>
                            <td><span style="background:${q.is_active == 1 ? '#e8f5e9' : '#ffebee'};color:${q.is_active == 1 ? '#2e7d32' : '#c62828'};padding:2px 8px;border-radius:20px;font-size:11px;">
                                ${q.is_active == 1 ? 'Active' : 'Inactive'}
                            </span></td>
                            <td style="white-space:nowrap;">
                                <button onclick="openEditPollModal(${q.id}, '${q.question.replace(/'/g, "\\'")}', '${q.type}', ${q.sort_order})" style="padding:4px 10px;font-size:11px;margin:2px;background:#1565c0;">Edit</button>
                                <button onclick="togglePollQuestion(${q.id})" style="padding:4px 10px;font-size:11px;margin:2px;background:${q.is_active == 1 ? '#e65100' : '#054625'};">
                                    ${q.is_active == 1 ? 'Deactivate' : 'Activate'}
                                </button>
                                <button onclick="deletePollQuestion(${q.id})" style="padding:4px 10px;font-size:11px;margin:2px;background:#c62828;">Delete</button>
                            </td>
                        </tr>`).join('')}
                </tbody>
            </table>`;
    })
    .catch(() => {
        container.innerHTML = '<p style="color:red;text-align:center;">Could not load questions.</p>';
    });
}

function openAddPollModal() {
    document.getElementById('poll-q-text').value  = '';
    document.getElementById('poll-q-type').value  = 'agree_disagree';
    document.getElementById('poll-q-order').value = '';
    document.getElementById('poll-q-modal').style.display = 'flex';
}

function closeAddPollModal() {
    document.getElementById('poll-q-modal').style.display = 'none';
}

async function savePollQuestion() {
    const question   = document.getElementById('poll-q-text').value.trim();
    const type       = document.getElementById('poll-q-type').value;
    const sort_order = parseInt(document.getElementById('poll-q-order').value) || 0;

    if (!question) { alert('Please enter the question.'); return; }

    try {
        const res  = await fetch('manage_poll_questions.php?action=add', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ question, type, sort_order })
        });
        const json = await res.json();
        if (!json.success) throw new Error(json.message);
        closeAddPollModal();
        loadAdminPollQuestions();
        showNotification('Poll question added!', 'success');
    } catch (err) { alert('Error: ' + err.message); }
}

async function togglePollQuestion(id) {
    try {
        const res  = await fetch('manage_poll_questions.php?action=toggle', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ id })
        });
        const json = await res.json();
        if (!json.success) throw new Error(json.message);
        loadAdminPollQuestions();
        showNotification('Question updated!', 'success');
    } catch (err) { alert('Error: ' + err.message); }
}

async function deletePollQuestion(id) {
    if (!confirm('Delete this question?')) return;
    try {
        const res  = await fetch('manage_poll_questions.php?action=delete', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ id })
        });
        const json = await res.json();
        if (!json.success) throw new Error(json.message);
        loadAdminPollQuestions();
        showNotification('Question deleted!', 'success');
    } catch (err) { alert('Error: ' + err.message); }
}

// ══════════════════════════════════════════
// ADMIN — MANAGE SUGGESTION CATEGORIES
// ══════════════════════════════════════════
function loadAdminSuggestionCategories() {
    const container = document.getElementById('suggestion-cat-admin-list');
    if (!container) return;
    container.innerHTML = '<p style="color:#999;text-align:center;">Loading...</p>';

    fetch('manage_suggestion_categories.php?action=get_all')
    .then(r => r.json())
    .then(data => {
        if (!data.success || !data.data.length) {
            container.innerHTML = '<p style="color:#999;text-align:center;">No categories found.</p>';
            return;
        }
        container.innerHTML = `
            <table class="data-table" style="width:100%;">
                <thead><tr><th>#</th><th>Category</th><th>Status</th><th>Action</th></tr></thead>
                <tbody>
                    ${data.data.map((c, i) => `
                        <tr>
                            <td>${i + 1}</td>
                            <td>${c.category}</td>
                            <td><span style="background:${c.is_active == 1 ? '#e8f5e9' : '#ffebee'};color:${c.is_active == 1 ? '#2e7d32' : '#c62828'};padding:2px 8px;border-radius:20px;font-size:11px;">
                                ${c.is_active == 1 ? 'Active' : 'Inactive'}
                            </span></td>
                            <td style="white-space:nowrap;">
                                <button onclick="openEditSuggestionCatModal(${c.id}, '${c.category.replace(/'/g, "\\'")}', ${c.sort_order})" style="padding:4px 10px;font-size:11px;margin:2px;background:#1565c0;">Edit</button>
                                <button onclick="toggleSuggestionCategory(${c.id})" style="padding:4px 10px;font-size:11px;margin:2px;background:${c.is_active == 1 ? '#e65100' : '#054625'};">
                                    ${c.is_active == 1 ? 'Deactivate' : 'Activate'}
                                </button>
                                <button onclick="deleteSuggestionCategory(${c.id})" style="padding:4px 10px;font-size:11px;margin:2px;background:#c62828;">Delete</button>
                            </td>
                        </tr>`).join('')}
                </tbody>
            </table>`;
    })
    .catch(() => {
        container.innerHTML = '<p style="color:red;text-align:center;">Could not load categories.</p>';
    });
}

function openAddSuggestionCatModal() {
    document.getElementById('suggestion-cat-text').value  = '';
    document.getElementById('suggestion-cat-order').value = '';
    document.getElementById('suggestion-cat-modal').style.display = 'flex';
}

function closeAddSuggestionCatModal() {
    document.getElementById('suggestion-cat-modal').style.display = 'none';
}

async function saveSuggestionCategory() {
    const category   = document.getElementById('suggestion-cat-text').value.trim();
    const sort_order = parseInt(document.getElementById('suggestion-cat-order').value) || 0;

    if (!category) { alert('Please enter the category.'); return; }

    try {
        const res  = await fetch('manage_suggestion_categories.php?action=add', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ category, sort_order })
        });
        const json = await res.json();
        if (!json.success) throw new Error(json.message);
        closeAddSuggestionCatModal();
        loadAdminSuggestionCategories();
        showNotification('Category added!', 'success');
    } catch (err) { alert('Error: ' + err.message); }
}

async function toggleSuggestionCategory(id) {
    try {
        const res  = await fetch('manage_suggestion_categories.php?action=toggle', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ id })
        });
        const json = await res.json();
        if (!json.success) throw new Error(json.message);
        loadAdminSuggestionCategories();
        showNotification('Category updated!', 'success');
    } catch (err) { alert('Error: ' + err.message); }
}

async function deleteSuggestionCategory(id) {
    if (!confirm('Delete this category?')) return;
    try {
        const res  = await fetch('manage_suggestion_categories.php?action=delete', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ id })
        });
        const json = await res.json();
        if (!json.success) throw new Error(json.message);
        loadAdminSuggestionCategories();
        showNotification('Category deleted!', 'success');
    } catch (err) { alert('Error: ' + err.message); }
}



function showPage(pageId) {
    const allPages = [
        'login-page',
        'register-page',
        'interpretation-page',
        'manage-criteria',
        'student-dashboard',
        'admin-dashboard',
        'feedback-form-page',
        'survey-page',
        'poll-page',
        'suggestion-page',
        'view-feedback',
        'reports',
        'filter-feedback',
        'manage-users',
        'manage-employees',
        'thank-you-page',
        'forgot-password-page',
        'password-requests-page',
        'manage-survey',
        'manage-poll',
        'manage-suggestion-categories',
        'manage-signatories',
    ];

    allPages.forEach(id => {
        const el = document.getElementById(id);
        if (el) el.classList.add('hidden');
    });

    const target = document.getElementById(pageId);
    if (target) target.classList.remove('hidden');

    if (pageId === 'student-dashboard') updateStudentDashboard();
    if (pageId === 'admin-dashboard') { loadDashboard(); loadLimitInfo(); }
    if (pageId === 'manage-users') loadLimitInfo();
    if (pageId === 'manage-employees') loadEmployees();
    if (pageId === 'view-feedback') loadStudentFeedback();
    if (pageId === 'reports') loadReports();
    if (pageId === 'password-requests-page') loadPasswordRequests();
    if (pageId === 'interpretation-page') loadInterpretation(); 
    if (pageId === 'feedback-form-page') loadCriteria();
    if (pageId === 'manage-criteria') loadAdminCriteria(); 
    if (pageId === 'survey-page') loadSurveyQuestions();
if (pageId === 'poll-page') loadPollQuestions();
if (pageId === 'suggestion-page') loadSuggestionCategories();
if (pageId === 'manage-survey') loadAdminSurveyQuestions();
if (pageId === 'manage-poll') loadAdminPollQuestions();
if (pageId === 'manage-suggestion-categories') loadAdminSuggestionCategories();
if (pageId === 'manage-signatories') loadSignatories();
}
function loadCriteria() {
    fetch('get_criteria.php')
    .then(r => r.json())
    .then(data => {
        if (!data.success) return;
        const container = document.getElementById('criteria-container');
        if (!container) return;

        // Group by category
        const grouped = {};
        data.data.forEach(c => {
            if (!grouped[c.category]) grouped[c.category] = [];
            grouped[c.category].push(c);
        });

        let html = '';
        Object.keys(grouped).forEach(category => {
            html += `<h3>${category}</h3>
            <table border="1" cellpadding="5" width="100%">
                <tr><th>Criteria</th><th>1</th><th>2</th><th>3</th><th>4</th><th>5</th></tr>`;
            grouped[category].forEach(c => {
                html += `<tr><td>${c.criterion}</td>`;
                for (let i = 1; i <= 5; i++) {
                    html += `<td><input type="radio" name="c${c.id}" value="${i}"></td>`;
                }
                html += `</tr>`;
            });
            html += `</table>`;
        });

        container.innerHTML = html;
    })
    .catch(() => {});
}
        // Bagong functions
function loadAdminCriteria() {
    const container = document.getElementById('criteria-admin-list');
    if (!container) return;
    container.innerHTML = '<p style="color:#999;text-align:center;">Loading...</p>';

    fetch('manage_criteria.php?action=get_all')
    .then(r => r.json())
    .then(data => {
        if (!data.success || !data.data.length) {
            container.innerHTML = '<p style="color:#999;text-align:center;">No criteria found.</p>';
            return;
        }

        // Group by category
        const grouped = {};
        data.data.forEach(c => {
            if (!grouped[c.category]) grouped[c.category] = [];
            grouped[c.category].push(c);
        });

        let html = '';
        Object.keys(grouped).forEach(category => {
            html += `<div style="margin-bottom:20px;">
                <h3 style="color:#054625;margin-bottom:10px;">${category}</h3>
                <table class="data-table" style="width:100%;">
                    <thead><tr><th>#</th><th>Criterion</th><th>Status</th><th>Action</th></tr></thead>
                    <tbody>`;
            grouped[category].forEach((c, i) => {
                html += `<tr>
                    <td>${i + 1}</td>
                    <td>${c.criterion}</td>
                    <td><span style="background:${c.is_active == 1 ? '#e8f5e9' : '#ffebee'};color:${c.is_active == 1 ? '#2e7d32' : '#c62828'};padding:2px 8px;border-radius:20px;font-size:11px;">
                        ${c.is_active == 1 ? 'Active' : 'Inactive'}
                    </span></td>
                    <td style="white-space:nowrap;">
                        <button onclick="openEditCriteriaModal(${c.id}, '${c.category.replace(/'/g, "\\'")}', '${c.criterion.replace(/'/g, "\\'")}', ${c.sort_order})" style="padding:4px 10px;font-size:11px;margin:2px;background:#1565c0;">Edit</button>
                        <button onclick="toggleCriteria(${c.id})" style="padding:4px 10px;font-size:11px;margin:2px;background:${c.is_active == 1 ? '#e65100' : '#054625'};">
                            ${c.is_active == 1 ? 'Deactivate' : 'Activate'}
                        </button>
                        <button onclick="deleteCriteria(${c.id})" style="padding:4px 10px;font-size:11px;margin:2px;background:#c62828;">Delete</button>
                    </td>
                </tr>`;
            });
            html += `</tbody></table></div>`;
        });

        container.innerHTML = html;
    })
    .catch(() => {
        container.innerHTML = '<p style="color:red;text-align:center;">Could not load criteria.</p>';
    });
}

function openAddCriteriaModal() {
    document.getElementById('criteria-category').value = '';
    document.getElementById('criteria-text').value     = '';
    document.getElementById('criteria-order').value    = '';
    document.getElementById('criteria-modal').style.display = 'flex';
}

function closeCriteriaModal() {
    document.getElementById('criteria-modal').style.display = 'none';
}

async function saveCriteria() {
    const category  = document.getElementById('criteria-category').value.trim();
    const criterion = document.getElementById('criteria-text').value.trim();
    const order     = parseInt(document.getElementById('criteria-order').value) || 0;

    if (!category || !criterion) {
        alert('Please fill in all required fields.');
        return;
    }

    try {
        const res  = await fetch('manage_criteria.php?action=add', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ category, criterion, sort_order: order })
        });
        const json = await res.json();
        if (!json.success) throw new Error(json.message);
        closeCriteriaModal();
        loadAdminCriteria();
        showNotification('Criterion added successfully!', 'success');
    } catch (err) {
        alert('Error: ' + err.message);
    }
}

async function toggleCriteria(id) {
    try {
        const res  = await fetch('manage_criteria.php?action=toggle', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ id })
        });
        const json = await res.json();
        if (!json.success) throw new Error(json.message);
        loadAdminCriteria();
        showNotification('Criterion updated!', 'success');
    } catch (err) {
        alert('Error: ' + err.message);
    }
}

async function deleteCriteria(id) {
    if (!confirm('Are you sure you want to delete this criterion?')) return;
    try {
        const res  = await fetch('manage_criteria.php?action=delete', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ id })
        });
        const json = await res.json();
        if (!json.success) throw new Error(json.message);
        loadAdminCriteria();
        showNotification('Criterion deleted!', 'success');
    } catch (err) {
        alert('Error: ' + err.message);
    }
}


function showThankYouPage() {
    const allPages = [
        'login-page', 'register-page', 'student-dashboard', 'admin-dashboard',
        'feedback-form-page', 'survey-page', 'poll-page', 'suggestion-page',
        'view-feedback', 'reports', 'filter-feedback', 'manage-users', 'manage-employees'
    ];
    allPages.forEach(id => {
        const el = document.getElementById(id);
        if (el) el.classList.add('hidden');
    });
    document.getElementById('thank-you-page').classList.remove('hidden');
}

let ratingChartInstance  = null;
let reportsChartInstance = null;


const SOURCE_STYLES = {
    'Evaluation Form':   { bg: '#e8f5e9', color: '#2e7d32', icon: '📋' },
    'Open-Ended Survey': { bg: '#e3f2fd', color: '#1565c0', icon: '📝' },
    'Quick Poll':        { bg: '#fff3e0', color: '#e65100', icon: '📊' },
    'Suggestion Box':    { bg: '#f3e5f5', color: '#6a1b9a', icon: '💡' },
};

function sourceBadge(source) {
    const src = source || 'Evaluation Form';
    const sc  = SOURCE_STYLES[src] || { bg: '#eee', color: '#333', icon: '📄' };
    return `<span style="background:${sc.bg};color:${sc.color};padding:2px 8px;border-radius:20px;font-size:11px;white-space:nowrap;">${sc.icon} ${src}</span>`;
}

function loadDashboard() {
    fetch('get_feedback.php')
        .then(r => r.json())
        .then(data => {
            if (!data.success) return;
            const rows = data.data || [];

           
            document.getElementById('total-responses').textContent = rows.length;

            const rated = rows.filter(r => r.rating > 0);
            const avg = rated.length
                ? (rated.reduce((s, r) => s + parseFloat(r.rating), 0) / rated.length).toFixed(1)
                : '0.0';
            document.getElementById('avg-rating-dashboard').textContent = avg;

            
            const tbody = document.querySelector('#recent-feedback tbody');
            if (tbody) {
                const recent = [...rows].slice(0, 5);
                tbody.innerHTML = recent.length
                    ? recent.map(r => `
                        <tr>
                            <td>${r.subject || '—'}<br>${sourceBadge(r.source)}</td>
                            <td><span class="rating-badge">⭐ ${r.rating || '—'}</span></td>
                            <td style="max-width:220px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${r.comments || '—'}</td>
                            <td style="white-space:nowrap;">${r.submitted_at ? r.submitted_at.split(' ')[0] : '—'}</td>
                        </tr>`).join('')
                    : '<tr><td colspan="4" style="text-align:center;color:var(--text-muted);padding:20px;">No feedback yet.</td></tr>';
            }

           
            buildRatingBars(rows, 'rating-bars');

           
            buildRatingChart(rows);

          
            buildLiveUpdates(rows);
        })
        .catch(() => {});

  
    fetch('get_students.php')
        .then(r => r.json())
        .then(data => {
            if (!data.success) return;
            const count = data.count ?? (data.data ? data.data.length : 0);
            document.getElementById('current-student-count').textContent = count;
            document.getElementById('manage-student-count').textContent  = count;
        })
        .catch(() => {});

    
    fetch('get_limit.php')
        .then(r => r.json())
        .then(data => {
            const lim = data.limit ?? '--';
            document.getElementById('current-limit-display').textContent = lim;
            document.getElementById('manage-limit').textContent = lim;
            if (data.limit) document.getElementById('reg-limit-input').value = data.limit;
        })
        .catch(() => {});
}


function buildRatingBars(rows, containerId) {
    const container = document.getElementById(containerId);
    if (!container) return;

    const counts = {5:0, 4:0, 3:0, 2:0, 1:0};
    rows.forEach(r => { if (r.rating >= 1 && r.rating <= 5) counts[Math.round(r.rating)]++; });
    const total = Object.values(counts).reduce((a, b) => a + b, 0) || 1;

    container.innerHTML = [5,4,3,2,1].map(star => {
        const pct = Math.round((counts[star] / total) * 100);
        return `
            <div class="rating-bar-row">
                <span class="rating-bar-label">${star}★</span>
                <div class="rating-bar-track">
                    <div class="rating-bar-fill" style="width:${pct}%"></div>
                </div>
                <span class="rating-bar-pct">${pct}%</span>
            </div>`;
    }).join('');

    const rContainer = document.getElementById('reports-rating-bars');
    if (rContainer) rContainer.innerHTML = container.innerHTML;
}


function buildRatingChart(rows) {
    const canvas = document.getElementById('ratingChart');
    if (!canvas) return;

    
    const ratedRows = rows.filter(r => r.rating > 0).slice(0, 7).reverse();
    const labels = ratedRows.map((r, i) =>
        r.submitted_at ? r.submitted_at.split(' ')[0] : `#${i+1}`);
    const values = ratedRows.map(r => parseFloat(r.rating) || 0);

    if (ratingChartInstance) ratingChartInstance.destroy();

    ratingChartInstance = new Chart(canvas, {
        type: 'line',
        data: {
            labels,
            datasets: [{
                label: 'Rating',
                data: values,
                borderColor: '#054625',
                backgroundColor: 'rgba(5,70,37,0.08)',
                borderWidth: 2.5,
                pointBackgroundColor: '#2eaa3a',
                pointRadius: 5,
                pointHoverRadius: 7,
                fill: true,
                tension: 0.4
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { display: false } },
            scales: {
                y: {
                    min: 0, max: 5,
                    ticks: { stepSize: 1, font: { size: 11 } },
                    grid: { color: 'rgba(0,0,0,0.05)' }
                },
                x: {
                    ticks: { font: { size: 10 }, maxRotation: 30 },
                    grid: { display: false }
                }
            }
        }
    });
}

 
function buildReportsChart(rows) {
    const canvas = document.getElementById('reportsChart');
    if (!canvas) return;

    const counts = {1:0, 2:0, 3:0, 4:0, 5:0};
    rows.forEach(r => { if (r.rating >= 1 && r.rating <= 5) counts[Math.round(r.rating)]++; });

    if (reportsChartInstance) reportsChartInstance.destroy();

    reportsChartInstance = new Chart(canvas, {
        type: 'bar',
        data: {
            labels: ['1 ★', '2 ★', '3 ★', '4 ★', '5 ★'],
            datasets: [{
                label: 'Number of Responses',
                data: [counts[1], counts[2], counts[3], counts[4], counts[5]],
                backgroundColor: [
                    'rgba(198,40,40,0.75)',
                    'rgba(230,81,0,0.75)',
                    'rgba(249,168,0,0.75)',
                    'rgba(30,136,229,0.75)',
                    'rgba(5,70,37,0.75)'
                ],
                borderRadius: 8,
                borderSkipped: false
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { display: false } },
            scales: {
                y: {
                    beginAtZero: true,
                    ticks: { stepSize: 1, font: { size: 11 } },
                    grid: { color: 'rgba(0,0,0,0.05)' }
                },
                x: {
                    ticks: { font: { size: 12 } },
                    grid: { display: false }
                }
            }
        }
    });
}


function buildLiveUpdates(rows) {
    const container = document.getElementById('live-updates-list');
    if (!container) return;

    const recent = rows.slice(0, 4);
    if (!recent.length) return;

    const dotColors = { 5:'green', 4:'green', 3:'blue', 2:'orange', 1:'orange' };
    container.innerHTML = recent.map(r => {
        const src       = r.source || 'Evaluation Form';
        const sc        = SOURCE_STYLES[src] || { icon: '📄' };
        const ratingTxt = r.rating ? ` — rated ${r.rating}★` : '';
        const dotColor  = dotColors[Math.round(r.rating)] || 'blue';
        return `
        <div class="live-update-item">
            <div class="live-dot ${dotColor}"></div>
            <div>
                <div class="live-update-text">
                    ${sc.icon} <strong>${src}</strong> for <strong>${r.subject || 'General'}</strong>${ratingTxt}
                </div>
                <div class="live-update-time">${r.submitted_at ? r.submitted_at.split(' ')[0] : ''}</div>
            </div>
        </div>`;
    }).join('');
}


function returnToDashboard() {
    if (currentUser) {
        if (currentUser.type === 'admin') {
            showPage('admin-dashboard');
        } else {
            showPage('student-dashboard');
        }
    } else {
        showPage('login-page');
    }
}


document.getElementById('login-form').addEventListener('submit', function (e) {
    e.preventDefault();

    const username = document.getElementById('username').value.trim();
    const password = document.getElementById('password').value.trim();
    const userType = document.getElementById('user-type').value;

    if (!username || !password || !userType) {
        showNotification('Please fill out all fields.', 'error');
        return;
    }

    showLoader();

    fetch('login.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: `username=${encodeURIComponent(username)}&password=${encodeURIComponent(password)}&user-type=${encodeURIComponent(userType)}`
    })
    .then(res => res.text())
    .then(data => {
        data = data.trim();

        if (data.startsWith('success|')) {
            const parts   = data.split('|');
            const uType   = parts[1];
            const uNumber = parts[2];
            const uName   = parts[3];
            currentUser = { name: uName, type: uType, number: uNumber };
            hideLoader(() => {
                showPage(uType === 'admin' ? 'admin-dashboard' : 'student-dashboard');
            });
        } else if (data.startsWith('locked:')) {
            hideLoader(() => {
                const msg = data.substring(7).trim();
                showNotification(msg, 'error');
                startLockoutCountdown(15 * 60);
            });
        } else {
            hideLoader(() => {
                const msg = data.startsWith('error:') ? data.substring(6).trim() : data;
                showNotification(msg, 'error');
            });
        }
    })
    .catch(() => {
        hideLoader(() => {
            showNotification('Cannot connect to server. Make sure XAMPP is running.', 'error');
        });
    });
});


document.getElementById('register-form').addEventListener('submit', function (e) {
    e.preventDefault();

    const full_name       = document.getElementById('reg-fullname').value.trim();
    const email           = document.getElementById('reg-email').value.trim();
    const password        = document.getElementById('reg-password').value.trim();
    const confirm_password = document.getElementById('reg-confirm').value.trim();
    const userType        = document.getElementById('reg-usertype').value;

    if (!full_name || !email || !password || !confirm_password || !userType) {
        showNotification('Please fill in all fields.', 'error');
        return;
    }
    if (password.length < 6) {
        showNotification('Password must be at least 6 characters.', 'error');
        return;
    }
    if (password !== confirm_password) {
        showNotification('Passwords do not match.', 'error');
        return;
    }

    fetch('register.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: `full_name=${encodeURIComponent(full_name)}&email=${encodeURIComponent(email)}&password=${encodeURIComponent(password)}&confirm_password=${encodeURIComponent(confirm_password)}&user-type=${encodeURIComponent(userType)}`
    })
     .then(res => res.text())
    .then(data => {
        data = data.trim();
        if (data === 'success') {
            showNotification('Account created! You can now log in.', 'success');
            document.getElementById('register-form').reset();
        } else {
            const msg = data.startsWith('error:') ? data.substring(6).trim() : data;
            showNotification(msg, 'error');
        }
    })
    .catch(() => {
        showNotification('Cannot connect to server. Make sure XAMPP is running.', 'error');
    });
});    
document.getElementById('poll-form').addEventListener('submit', function(e) {
    e.preventDefault();

    const subject = document.getElementById('poll-subject').value;
    if (!subject) {
        showNotification('Please select a subject.', 'error');
        return;
    }

    // Dynamic — collect all poll radio groups
    const allRadios   = document.querySelectorAll('#poll-questions-container input[type="radio"]');
    const radioNames  = [...new Set([...allRadios].map(r => r.name))];

    for (let name of radioNames) {
        if (!document.querySelector(`input[name="${name}"]:checked`)) {
            showNotification('Please answer all poll questions.', 'error');
            return;
        }
    }

    showLoader();

    const pollSubjectEl    = document.getElementById('poll-subject');
    const pollSubjectLabel = pollSubjectEl.options[pollSubjectEl.selectedIndex]?.text || subject;

    let bodyParts = `username=${encodeURIComponent(currentUser.name)}&subject=${encodeURIComponent(pollSubjectLabel)}`;
    radioNames.forEach(name => {
        const val = document.querySelector(`input[name="${name}"]:checked`).value;
        bodyParts += `&${name}=${encodeURIComponent(val)}`;
    });

    fetch('submit_poll.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: bodyParts
    })
    .then(res => res.text())
    .then(data => {
        if (data.trim() === 'success') {
            document.getElementById('poll-form').reset();
            hideLoader(() => showThankYouPage());
        } else {
            hideLoader(() => showNotification(data.replace('error:', '').trim(), 'error'));
        }
    })
    .catch(() => hideLoader(() => showNotification('Cannot connect to server.', 'error')));
});                                      




function logout() {
    currentUser = null;
    document.getElementById('username').value   = '';
    document.getElementById('password').value   = '';
    document.getElementById('user-type').value  = '';
    showPage('login-page');
}


document.getElementById('feedback-form-submit').addEventListener('submit', function (e) {
    e.preventDefault();

    if (!currentUser) {
        showNotification('You must be logged in to submit feedback.', 'error');
        return;
    }

    const subject = document.getElementById('subject').value;
    if (!subject) {
        showNotification('Please select a subject/instructor.', 'error');
        return;
    }

    const comment  = document.getElementById('comment').value;
    const username = currentUser.name;

    
// Ng ganito — dynamic
const criteriaInputs = document.querySelectorAll('#criteria-container input[type="radio"]:checked');
const allCriteriaInputs = document.querySelectorAll('#criteria-container input[type="radio"]');
const criteriaNames = [...new Set([...allCriteriaInputs].map(i => i.name))];

const ratings = criteriaNames.map(name => {
    const checked = document.querySelector(`input[name="${name}"]:checked`);
    return checked ? Number(checked.value) : null;
}).filter(v => v !== null);

if (ratings.length < criteriaNames.length) {
    showNotification('Please rate all criteria before submitting.', 'error');
    return;
}

const avgRating = (ratings.reduce((a, b) => a + b, 0) / ratings.length).toFixed(1);
const criteriaBody = criteriaNames
    .map(name => `${name}=${document.querySelector(`input[name="${name}"]:checked`)?.value || ''}`)
    .join('&');

    showLoader();
fetch('Evaluation_Form.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: `username=${encodeURIComponent(username)}&subject=${encodeURIComponent(subject)}&comment=${encodeURIComponent(comment)}&average=${avgRating}&${criteriaBody}`
    })
    .then(res => res.text())
    .then(data => {
        if (data.trim() === 'success') {
            const subjectEl    = document.getElementById('subject');
            const subjectLabel = subjectEl.options[subjectEl.selectedIndex]?.text || subject;
            saveFeedbackLocally(subjectLabel, avgRating, comment, username);
            resetFeedbackForm();
            hideLoader(() => showThankYouPage());
        } else {
          hideLoader(() => showNotification(data.replace('error:', '').trim(), 'error'));
        }
    })
    .catch(err => {
        console.warn('Backend unreachable, saving locally:', err);
        const subjectEl    = document.getElementById('subject');
        const subjectLabel = subjectEl.options[subjectEl.selectedIndex]?.text || subject;
        saveFeedbackLocally(subjectLabel, avgRating, comment, username);
        resetFeedbackForm();
        hideLoader(() => showThankYouPage());
    });
});

function saveFeedbackLocally(subject, rating, comment, username) {
    feedbackData.push({ subject, rating, comment, user: username, date: new Date().toLocaleString() });
    localStorage.setItem('feedbackData', JSON.stringify(feedbackData));
}

function resetFeedbackForm() {
    document.getElementById('feedback-form-submit').reset();
}

function updateStudentDashboard() {
    if (currentUser) {
        const toast = document.getElementById('welcome-toast');
        toast.textContent = `👋 Welcome, ${currentUser.name}!`;
        toast.classList.remove('show');
        void toast.offsetWidth;
        toast.classList.add('show');
        setTimeout(() => toast.classList.remove('show'), 3500);
    }

    // Load semester badge
    fetch('semester_settings.php?action=get')
    .then(r => r.json())
    .then(data => {
        const badge = document.getElementById('student-semester-badge');
        if (!badge) return;
        if (data.success) {
            const sem = data.data['current_semester']    || '1st Semester';
            const sy  = data.data['current_school_year'] || '2025-2026';
            badge.innerHTML = `<i class="fa-solid fa-calendar"></i> ${sem} — ${sy}`;
        }
    })
    .catch(() => {
        const badge = document.getElementById('student-semester-badge');
        if (badge) badge.innerHTML = `<i class="fa-solid fa-calendar"></i> Semester info unavailable`;
    });
}

   function downloadAll() {
    const semester   = document.getElementById('filter-sem').value;
    const schoolYear = document.getElementById('filter-sy').value.trim();

    if (!schoolYear) {
        showNotification('Please enter a school year first (e.g. 2025-2026).', 'error');
        return;
    }

    const params = new URLSearchParams({
        semester:    semester,
        school_year: schoolYear
        // walang 'subject' param = lahat ng instructors
    });

    window.open(`download_report.php?${params.toString()}`, '_blank');
}

function loadLimitInfo() {
    fetch('get_limit.php')
    .then(res => res.json())
    .then(data => {
        const limitDisplay = document.getElementById('current-limit-display');
        const countDisplay = document.getElementById('current-student-count');
        const manageCount  = document.getElementById('manage-student-count');
        const manageLimit  = document.getElementById('manage-limit');

        if (limitDisplay) limitDisplay.textContent = data.limit !== null ? data.limit : 'No limit set';
        if (countDisplay) countDisplay.textContent = data.count;
        if (manageCount)  manageCount.textContent  = data.count;
        if (manageLimit)  manageLimit.textContent  = data.limit !== null ? data.limit : 'No limit set';

        const tbody = document.querySelector('#users-table tbody');
        if (tbody && data.users) {
            tbody.innerHTML = '';
            if (data.users.length === 0) {
                // TAMA ✅
tbody.innerHTML = '<tr><td colspan="6" style="text-align:center;">No users found.</td></tr>';
            } else {
                data.users.forEach(u => {
    const isActive = u.is_active == 1;
    tbody.innerHTML += `
        <tr>
            <td>${u.full_name}</td>
            <td>${u.email}</td>
            <td>${u.user_type}</td>
            <td>${u.created_at}</td>
            <td>
                <span style="background:${isActive ? '#e8f5e9' : '#ffebee'};
                    color:${isActive ? '#2e7d32' : '#c62828'};
                    padding:2px 8px;border-radius:20px;font-size:11px;">
                    ${isActive ? 'Active' : 'Inactive'}
                </span>
            </td>
            <td style="white-space:nowrap;">
                <button onclick="openEditUserModal('${u.student_number}', '${u.full_name.replace(/'/g, "\\'")}', '${u.email}', '${u.user_type}')"
                    style="background:#1565c0;padding:4px 10px;font-size:11px;margin:2px;">Edit</button>
                <button onclick="toggleUserStatus('${u.student_number}', ${isActive ? 0 : 1})"
                    style="background:${isActive ? '#e65100' : '#054625'};padding:4px 10px;font-size:11px;margin:2px;">
                    ${isActive ? 'Deactivate' : 'Activate'}
                </button>
                <button onclick="deleteUser('${u.student_number}')"
                    style="background:#c0392b;padding:4px 10px;font-size:11px;margin:2px;">Delete</button>
            </td>
        </tr>`;
});
            }
        }
    })
    .catch(err => console.warn('Could not load limit info:', err));
}

function saveRegistrationLimit() {
    const input = document.getElementById('reg-limit-input');
    const limit = parseInt(input.value);

    if (!limit || limit < 1) {
        showNotification('Please enter a valid number.', 'error');
        return;
    }

    fetch('set_limit.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: `limit=${limit}`
    })
    .then(res => res.text())
    .then(data => {
        data = data.trim();
        if (data === 'success') {
            showNotification(`Limit set to ${limit} students!`, 'success');
            input.value = '';
            loadLimitInfo();
        } else {
            const msg = data.startsWith('error:') ? data.substring(6).trim() : data;
            showNotification(msg, 'error');
        }
    })
    .catch(() => showNotification('Cannot connect to server.', 'error'));
}

function deleteUser(studentNumber) {
    if (!confirm('Are you sure you want to delete this user?')) return;

    fetch('delete_user.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: `student_number=${encodeURIComponent(studentNumber)}`
    })
    .then(res => res.text())
    .then(data => {
        data = data.trim();
        if (data === 'success') {
            showNotification('User deleted successfully.', 'success');
            loadLimitInfo();
        } else {
            const msg = data.startsWith('error:') ? data.substring(6).trim() : data;
            showNotification(msg, 'error');
        }
    })
    .catch(() => showNotification('Cannot connect to server.', 'error'));
}


function loadStudentFeedback() {
    const tbody = document.querySelector('#feedback-table tbody');
    if (!tbody || !currentUser) return;
    tbody.innerHTML = '<tr><td colspan="5" style="text-align:center;color:#999;">Loading...</td></tr>';

    fetch(`get_feedback.php?username=${encodeURIComponent(currentUser.name)}`)
    .then(r => r.json())
    .then(data => {
        const rows = data.data || [];
        if (!rows.length) {
            tbody.innerHTML = '<tr><td colspan="5" style="text-align:center;color:#999;">No feedback submitted yet.</td></tr>';
            return;
        }
        tbody.innerHTML = rows.map(r => `
            <tr>
                <td>${r.subject || '—'}</td>
                <td>${sourceBadge(r.source)}</td>
                <td>${r.rating > 0 ? '⭐ ' + r.rating : '—'}</td>
                <td style="max-width:200px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${r.comments || '—'}</td>
                <td>${r.submitted_at ? r.submitted_at.split(' ')[0] : '—'}</td>
            </tr>`).join('');
    })
    .catch(() => {
        tbody.innerHTML = '<tr><td colspan="5" style="text-align:center;color:red;">Could not load submissions.</td></tr>';
    });
}


function loadReports() {
    fetch('get_feedback.php')
    .then(r => r.json())
    .then(data => {
        if (!data.success) return;
        const rows = data.data || [];

        const rated = rows.filter(r => r.rating > 0);
        const avg = rated.length
            ? (rated.reduce((s, r) => s + parseFloat(r.rating), 0) / rated.length).toFixed(1)
            : '0.0';

        const avgEl = document.getElementById('avg-rating');
        if (avgEl) avgEl.textContent = avg;

        buildReportsChart(rows);
        buildRatingBars(rows, 'reports-rating-bars');
    })
    .catch(() => {});
}


function applyFilter() {
    const course = document.getElementById('filter-course').value;
    const year   = document.getElementById('filter-year').value;

    let url = 'get_feedback.php?';
    if (course) url += `course=${encodeURIComponent(course)}&`;
    if (year)   url += `year=${encodeURIComponent(year)}`;

    fetch(url)
    .then(r => r.json())
    .then(data => {
        const rows = data.data || [];

        const rated = rows.filter(r => r.rating > 0);
        const avg = rated.length
            ? (rated.reduce((s, r) => s + parseFloat(r.rating), 0) / rated.length).toFixed(1)
            : '0.0';
        document.getElementById('avg-rating').textContent = avg;

        buildReportsChart(rows);
        buildRatingBars(rows, 'reports-rating-bars');

        const tbody = document.querySelector('#filtered-table tbody');
        if (tbody) {
            tbody.innerHTML = rows.length
                ? rows.map(r => `
                    <tr>
                        <td>${r.subject || '—'}<br>${sourceBadge(r.source)}</td>
                        <td><span class="rating-badge">⭐ ${r.rating || '—'}</span></td>
                        <td>${r.comments || '—'}</td>
                        <td>${r.submitted_at ? r.submitted_at.split(' ')[0] : '—'}</td>
                    </tr>`).join('')
                : '<tr><td colspan="4" style="text-align:center;color:#999;">No results found.</td></tr>';
        }

        showPage('filter-feedback');
    })
    .catch(() => showNotification('Cannot connect to server.', 'error'));
}


function downloadData() {
    if (feedbackData.length === 0) {
        showNotification('No data to download.', 'error');
        return;
    }
    let csv = 'Subject,Rating,Comment,Date,User\n';
    feedbackData.forEach(f => {
        const safeComment = (f.comment || '').replace(/"/g, '""');
        csv += `${f.subject},${f.rating},"${safeComment}",${f.date},${f.user}\n`;
    });
    const blob = new Blob([csv], { type: 'text/csv' });
    const url  = URL.createObjectURL(blob);
    const a    = document.createElement('a');
    a.href     = url;
    a.download = 'feedback_data.csv';
    a.click();
    URL.revokeObjectURL(url);
}


document.getElementById('survey-form').addEventListener('submit', function(e) {
    e.preventDefault();

    const subject = document.getElementById('survey-subject').value;
    if (!subject) {
        showNotification('Please select a subject/instructor.', 'error');
        return;
    }

    // Dynamic — collect all survey textareas
    const allTextareas = document.querySelectorAll('#survey-questions-container textarea');
    for (let ta of allTextareas) {
        if (ta.required && !ta.value.trim()) {
            showNotification('Please fill in all required fields.', 'error');
            return;
        }
    }

    showLoader();

    const surveySubjectEl    = document.getElementById('survey-subject');
    const surveySubjectLabel = surveySubjectEl.options[surveySubjectEl.selectedIndex]?.text || subject;

    // Build body dynamically
    let bodyParts = `username=${encodeURIComponent(currentUser.name)}&subject=${encodeURIComponent(surveySubjectLabel)}`;
    allTextareas.forEach(ta => {
        bodyParts += `&${ta.name}=${encodeURIComponent(ta.value.trim())}`;
    });

    fetch('submit_survey.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: bodyParts
    })
    .then(res => res.text())
    .then(data => {
        if (data.trim() === 'success') {
            document.getElementById('survey-form').reset();
            hideLoader(() => showThankYouPage());
        } else {
            hideLoader(() => showNotification(data.replace('error:', '').trim(), 'error'));
        }
    })
    .catch(() => hideLoader(() => showNotification('Cannot connect to server.', 'error')));
});

document.getElementById('suggestion-form').addEventListener('submit', function(e) {
    e.preventDefault();

    const subject    = document.getElementById('suggestion-subject').value;
    const category   = document.getElementById('suggestion-category').value;
    const suggestion = document.getElementById('suggestion-text').value.trim();

    if (!category || !suggestion) {
        showNotification('Please fill in all required fields.', 'error');
        return;
    }

    showLoader();

    const suggSubjectEl    = document.getElementById('suggestion-subject');
    const suggSubjectLabel = suggSubjectEl.options[suggSubjectEl.selectedIndex]?.text || subject;

    fetch('submit_suggestion.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: `subject=${encodeURIComponent(suggSubjectLabel)}&category=${encodeURIComponent(category)}&suggestion=${encodeURIComponent(suggestion)}`
    })
    .then(res => res.text())
    .then(data => {
        if (data.trim() === 'success') {
            document.getElementById('suggestion-form').reset();
            hideLoader(() => showThankYouPage());
        } else {
            hideLoader(() => showNotification(data.replace('error:', '').trim(), 'error'));
        }
    })
    .catch(() => {
        hideLoader(() => showNotification('Cannot connect to server.', 'error'));
    });
});


let countdownInterval = null;

function startLockoutCountdown(seconds) {
    const loginBtn = document.querySelector('#login-form button[type="submit"]');
    if (!loginBtn) return;
    if (countdownInterval) clearInterval(countdownInterval);

    loginBtn.disabled      = true;
    loginBtn.style.opacity = '0.5';
    loginBtn.style.cursor  = 'not-allowed';

    let remaining = seconds;

    function updateBtn() {
        const mins = Math.floor(remaining / 60);
        const secs = remaining % 60;
        loginBtn.textContent = `Locked (${mins}:${secs.toString().padStart(2, '0')})`;
    }

    updateBtn();
    countdownInterval = setInterval(() => {
        remaining--;
        if (remaining <= 0) {
            clearInterval(countdownInterval);
            loginBtn.disabled      = false;
            loginBtn.style.opacity = '1';
            loginBtn.style.cursor  = 'pointer';
            loginBtn.textContent   = 'Login';
            showNotification('You can try logging in again.', 'success');
        } else {
            updateBtn();
        }
    }, 1000);
}


function showNotification(message, type = 'success') {
    const notif = document.getElementById('notification');
    notif.textContent = message;
    notif.classList.remove('hidden', 'error');
    if (type === 'error') notif.classList.add('error');
    notif.classList.remove('hidden');
    setTimeout(() => notif.classList.add('hidden'), 3000);
}
   
function togglePassword(inputId, iconEl) {
    const input = document.getElementById(inputId);
    if (!input) return;
    const isHidden = input.type === 'password';
    input.type = isHidden ? 'text' : 'password';
    if (iconEl) {
        iconEl.classList.toggle('fa-eye',      !isHidden);
        iconEl.classList.toggle('fa-eye-slash', isHidden);
    }
}


function loadFeedbackSummary() {
    if (!currentUser || currentUser.type !== 'admin') return;

    fetch('fetch_feedback_summary.php')
        .then(res => res.json())
        .then(data => {
            const avgEl = document.getElementById('avg-rating-dashboard');
            if (avgEl) avgEl.textContent = data.average;

            const tbody = document.querySelector('#rating-percentage-table-dashboard tbody');
            if (tbody && data.percentages) {
                tbody.innerHTML = '';
                for (let i = 5; i >= 1; i--) {
                    const row = document.createElement('tr');
                    row.innerHTML = `<td>${'★'.repeat(i)}</td><td>${data.percentages[i]}%</td>`;
                    tbody.appendChild(row);
                }
            }
        })
        .catch(() => {});
}

setInterval(loadFeedbackSummary, 5000);


const EMP_API = 'employees_api.php';

async function loadEmployees() {
    const dept = document.getElementById('emp-filter-dept')?.value || '';
    const type = document.getElementById('emp-filter-type')?.value || '';

    let url = `${EMP_API}?action=get_employees`;
    if (dept) url += `&department=${encodeURIComponent(dept)}`;
    if (type) url += `&emp_type=${encodeURIComponent(type)}`;

    const tbody = document.getElementById('employees-tbody');
    if (!tbody) return;
    tbody.innerHTML = '<tr><td colspan="7" style="text-align:center;color:#999;">Loading...</td></tr>';

    try {
        const res  = await fetch(url);
        const json = await res.json();
        if (!json.success) throw new Error(json.message);

        const employees = json.data;
        const countEl   = document.getElementById('emp-count');
        if (countEl) countEl.textContent = employees.length;

        if (!employees.length) {
            tbody.innerHTML = '<tr><td colspan="7" style="text-align:center;color:#999;">No employees found.</td></tr>';
            return;
        }

        tbody.innerHTML = employees.map((e, i) => `
            <tr>
                <td>${i + 1}</td>
                <td><strong>${e.full_name}</strong></td>
                <td>${e.credentials || '—'}</td>
                <td>${e.position    || '—'}</td>
                <td><span style="background:${deptColor(e.department)};color:white;padding:2px 8px;border-radius:20px;font-size:11px;">${e.department}</span></td>
                <td>${e.emp_type === 'teaching' ? 'Teaching' : 'Non-Teaching'}</td>
                <td style="white-space:nowrap;">
                    <button onclick="openEditModal(${e.id})" style="padding:4px 10px;font-size:11px;margin:2px;background:#1565c0;">Edit</button>
                    <button onclick="deleteEmployee(${e.id}, '${e.full_name.replace(/'/g, "\\'")}') " style="padding:4px 10px;font-size:11px;margin:2px;background:#c62828;">Delete</button>
                </td>
            </tr>
        `).join('');

    } catch (err) {
        tbody.innerHTML = `<tr><td colspan="7" style="text-align:center;color:red;">${err.message}</td></tr>`;
    }
}

function deptColor(dept) {
    return { BSIT: '#1565c0', BEED: '#e65100', ADMINISTRATION: '#054625' }[dept] || '#555';
}

function openAddModal() {
    document.getElementById('emp-modal-title').textContent = 'Add Employee';
    document.getElementById('emp-id').value          = '';
    document.getElementById('emp-fullname').value    = '';
    document.getElementById('emp-credentials').value = '';
    document.getElementById('emp-position').value    = '';
    document.getElementById('emp-dept').value        = '';
    document.getElementById('emp-type').value        = '';
    document.getElementById('emp-modal').style.display = 'flex';
}

async function openEditModal(id) {
    try {
        const res  = await fetch(`${EMP_API}?action=get_employee&id=${id}`);
        const json = await res.json();
        if (!json.success) throw new Error(json.message);
        const e = json.data;

        document.getElementById('emp-modal-title').textContent = 'Edit Employee';
        document.getElementById('emp-id').value          = e.id;
        document.getElementById('emp-fullname').value    = e.full_name;
        document.getElementById('emp-credentials').value = e.credentials || '';
        document.getElementById('emp-position').value    = e.position    || '';
        document.getElementById('emp-dept').value        = e.department;
        document.getElementById('emp-type').value        = e.emp_type;
        document.getElementById('emp-modal').style.display = 'flex';
    } catch (err) {
        alert('Error: ' + err.message);
    }
}

function closeEmpModal() {
    document.getElementById('emp-modal').style.display = 'none';
}

async function saveEmployee() {
    const id    = document.getElementById('emp-id').value;
    const name  = document.getElementById('emp-fullname').value.trim();
    const creds = document.getElementById('emp-credentials').value.trim();
    const pos   = document.getElementById('emp-position').value.trim();
    const dept  = document.getElementById('emp-dept').value;
    const type  = document.getElementById('emp-type').value;

    if (!name)  { alert('Please enter the full name.');  return; }
    if (!dept)  { alert('Please select a department.');  return; }
    if (!type)  { alert('Please select employee type.'); return; }

    const payload = { full_name: name, credentials: creds, position: pos, department: dept, emp_type: type };
    let url, method;

    if (id) {
        payload.id = id;
        url    = `${EMP_API}?action=update_employee`;
        method = 'PUT';
    } else {
        url    = `${EMP_API}?action=add_employee`;
        method = 'POST';
    }

    try {
        const res  = await fetch(url, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
        const json = await res.json();
        if (!json.success) throw new Error(json.message);
        closeEmpModal();
        loadEmployees();
        showNotification(id ? 'Employee updated successfully!' : 'Employee added successfully!');
    } catch (err) {
        alert('Error: ' + err.message);
    }
}

async function deleteEmployee(id, name) {
    if (!confirm(`Remove "${name}" from the list?`)) return;
    try {
        const res  = await fetch(`${EMP_API}?action=delete_employee&id=${id}`, { method: 'DELETE' });
        const json = await res.json();
        if (!json.success) throw new Error(json.message);
        loadEmployees();
        showNotification('Employee removed.');
    } catch (err) {
        alert('Error: ' + err.message);
    }
}

function exportEmployeeCSV() {
    const dept = document.getElementById('emp-filter-dept')?.value || '';
    let url    = `${EMP_API}?action=export_csv`;
    if (dept) url += `&department=${encodeURIComponent(dept)}`;
    window.open(url, '_blank');
}


async function populateInstructorDropdowns() {
    try {
        const res  = await fetch(`${EMP_API}?action=get_employees&emp_type=teaching`);
        const json = await res.json();
        if (!json.success) return;

        const instructors = json.data;
        const dropdownIds = ['subject', 'survey-subject', 'poll-subject', 'suggestion-subject', 'filter-course'];

        dropdownIds.forEach(dropId => {
            const sel = document.getElementById(dropId);
            if (!sel) return;

            while (sel.options.length > 1) sel.remove(1);

            const bsit = instructors.filter(e => e.department === 'BSIT');
            const beed = instructors.filter(e => e.department === 'BEED');

            if (bsit.length) {
                const grp = document.createElement('optgroup');
                grp.label = '— BSIT Faculty —';
                bsit.forEach(e => {
                    const opt       = document.createElement('option');
                    opt.value       = e.id;
                    opt.textContent = `${e.full_name}${e.credentials ? ' (' + e.credentials + ')' : ''}`;
                    grp.appendChild(opt);
                });
                sel.appendChild(grp);
            }

            if (beed.length) {
                const grp = document.createElement('optgroup');
                grp.label = '— BEED Faculty —';
                beed.forEach(e => {
                    const opt       = document.createElement('option');
                    opt.value       = e.id;
                    opt.textContent = `${e.full_name}${e.credentials ? ' (' + e.credentials + ')' : ''}`;
                    grp.appendChild(opt);
                });
                sel.appendChild(grp);
            }
        });

    } catch (err) {
        console.warn('Could not load instructors for dropdowns:', err);
    }
} 

document.getElementById('forgot-password-form').addEventListener('submit', function(e) {
    e.preventDefault();
    const email = document.getElementById('forgot-email').value.trim();

    showLoader();

    fetch('submit_forgot_password.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: `email=${encodeURIComponent(email)}`
    })
    .then(res => res.text())
    .then(data => {
        data = data.trim();
        if (data === 'success') {
            hideLoader(() => {
                showNotification('Request submitted! Please wait for the admin to reset your password.', 'success');
                document.getElementById('forgot-password-form').reset();
                setTimeout(() => showPage('login-page'), 2000);
            });
        } else {
            hideLoader(() => {
                const msg = data.startsWith('error:') ? data.substring(6).trim() : data;
                showNotification(msg, 'error');
            });
        }
    })
    .catch(() => {
        hideLoader(() => showNotification('Cannot connect to server.', 'error'));
    });
});


function loadPasswordRequests() {
    const tbody = document.getElementById('requests-tbody');
    if (!tbody) return;
    tbody.innerHTML = '<tr><td colspan="5" style="text-align:center;color:#999;">Loading...</td></tr>';

    fetch('get_password_requests.php')
    .then(r => r.json())
    .then(data => {
        const rows = data.data || [];
        if (!rows.length) {
            tbody.innerHTML = '<tr><td colspan="5" style="text-align:center;color:#999;">No requests yet.</td></tr>';
            return;
        }
        tbody.innerHTML = rows.map((r, i) => `
            <tr>
                <td>${i + 1}</td>
                <td>${r.email}</td>
                <td><span style="background:${r.status === 'resolved' ? '#e8f5e9' : '#fff3e0'};color:${r.status === 'resolved' ? '#2e7d32' : '#e65100'};padding:2px 8px;border-radius:20px;font-size:11px;">${r.status}</span></td>
                <td>${r.created_at ? r.created_at.split(' ')[0] : '—'}</td>
                <td>${r.status === 'pending' ? `<button onclick="openResetModal('${r.id}','${r.email}')" style="padding:4px 10px;font-size:11px;background:#054625;">Reset</button>` : '—'}</td>
            </tr>`).join('');
    })
    .catch(() => {
        tbody.innerHTML = '<tr><td colspan="5" style="text-align:center;color:red;">Could not load requests.</td></tr>';
    });
}

function openResetModal(requestId, email) {
    document.getElementById('reset-request-id').value    = requestId;
    document.getElementById('reset-email').value         = email;
    document.getElementById('reset-email-display').value = email;
    document.getElementById('reset-new-password').value  = '';
    document.getElementById('reset-modal').style.display = 'flex';
}

function closeResetModal() {
    document.getElementById('reset-modal').style.display = 'none';
}

function submitResetPassword() {
    const requestId   = document.getElementById('reset-request-id').value;
    const email       = document.getElementById('reset-email').value;
    const newPassword = document.getElementById('reset-new-password').value.trim();

    if (!newPassword || newPassword.length < 6) {
        showNotification('Password must be at least 6 characters.', 'error');
        return;
    }

    fetch('reset_password.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: `email=${encodeURIComponent(email)}&new_password=${encodeURIComponent(newPassword)}&request_id=${encodeURIComponent(requestId)}`
    })
    .then(res => res.text())
    .then(data => {
        data = data.trim();
        if (data === 'success') {
            closeResetModal();
            showNotification('Password reset successfully!', 'success');
            loadPasswordRequests();
        } else {
            const msg = data.startsWith('error:') ? data.substring(6).trim() : data;
            showNotification(msg, 'error');
        }
    })
    .catch(() => showNotification('Cannot connect to server.', 'error'));
}

// ══ EDIT CRITERIA ══
function openEditCriteriaModal(id, category, criterion, sort_order) {
    document.getElementById('edit-criteria-id').value       = id;
    document.getElementById('edit-criteria-category').value = category;
    document.getElementById('edit-criteria-text').value     = criterion;
    document.getElementById('edit-criteria-order').value    = sort_order;
    document.getElementById('edit-criteria-modal').style.display = 'flex';
}
function closeEditCriteriaModal() {
    document.getElementById('edit-criteria-modal').style.display = 'none';
}
async function saveEditCriteria() {
    const id         = document.getElementById('edit-criteria-id').value;
    const category   = document.getElementById('edit-criteria-category').value.trim();
    const criterion  = document.getElementById('edit-criteria-text').value.trim();
    const sort_order = parseInt(document.getElementById('edit-criteria-order').value) || 0;
    if (!category || !criterion) { alert('Please fill in all fields.'); return; }
    try {
        const res  = await fetch('manage_criteria.php?action=update', {
            method: 'POST', headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ id, category, criterion, sort_order })
        });
        const json = await res.json();
        if (!json.success) throw new Error(json.message);
        closeEditCriteriaModal();
        loadAdminCriteria();
        showNotification('Criterion updated!', 'success');
    } catch (err) { alert('Error: ' + err.message); }
}

// ══ EDIT SURVEY ══
function openEditSurveyModal(id, question, is_required, sort_order) {
    document.getElementById('edit-survey-id').value          = id;
    document.getElementById('edit-survey-text').value        = question;
    document.getElementById('edit-survey-required').value    = is_required;
    document.getElementById('edit-survey-order').value       = sort_order;
    document.getElementById('edit-survey-modal').style.display = 'flex';
}
function closeEditSurveyModal() {
    document.getElementById('edit-survey-modal').style.display = 'none';
}
async function saveEditSurvey() {
    const id          = document.getElementById('edit-survey-id').value;
    const question    = document.getElementById('edit-survey-text').value.trim();
    const is_required = parseInt(document.getElementById('edit-survey-required').value);
    const sort_order  = parseInt(document.getElementById('edit-survey-order').value) || 0;
    if (!question) { alert('Please enter the question.'); return; }
    try {
        const res  = await fetch('manage_survey_questions.php?action=update', {
            method: 'POST', headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ id, question, is_required, sort_order })
        });
        const json = await res.json();
        if (!json.success) throw new Error(json.message);
        closeEditSurveyModal();
        loadAdminSurveyQuestions();
        showNotification('Survey question updated!', 'success');
    } catch (err) { alert('Error: ' + err.message); }
}

// ══ EDIT POLL ══
function openEditPollModal(id, question, type, sort_order) {
    document.getElementById('edit-poll-id').value       = id;
    document.getElementById('edit-poll-text').value     = question;
    document.getElementById('edit-poll-type').value     = type;
    document.getElementById('edit-poll-order').value    = sort_order;
    document.getElementById('edit-poll-modal').style.display = 'flex';
}
function closeEditPollModal() {
    document.getElementById('edit-poll-modal').style.display = 'none';
}
async function saveEditPoll() {
    const id         = document.getElementById('edit-poll-id').value;
    const question   = document.getElementById('edit-poll-text').value.trim();
    const type       = document.getElementById('edit-poll-type').value;
    const sort_order = parseInt(document.getElementById('edit-poll-order').value) || 0;
    if (!question) { alert('Please enter the question.'); return; }
    try {
        const res  = await fetch('manage_poll_questions.php?action=update', {
            method: 'POST', headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ id, question, type, sort_order })
        });
        const json = await res.json();
        if (!json.success) throw new Error(json.message);
        closeEditPollModal();
        loadAdminPollQuestions();
        showNotification('Poll question updated!', 'success');
    } catch (err) { alert('Error: ' + err.message); }
}

// ══ EDIT SUGGESTION CATEGORY ══
function openEditSuggestionCatModal(id, category, sort_order) {
    document.getElementById('edit-suggestion-cat-id').value    = id;
    document.getElementById('edit-suggestion-cat-text').value  = category;
    document.getElementById('edit-suggestion-cat-order').value = sort_order;
    document.getElementById('edit-suggestion-cat-modal').style.display = 'flex';
}
function closeEditSuggestionCatModal() {
    document.getElementById('edit-suggestion-cat-modal').style.display = 'none';
}
async function saveEditSuggestionCat() {
    const id         = document.getElementById('edit-suggestion-cat-id').value;
    const category   = document.getElementById('edit-suggestion-cat-text').value.trim();
    const sort_order = parseInt(document.getElementById('edit-suggestion-cat-order').value) || 0;
    if (!category) { alert('Please enter the category.'); return; }
    try {
        const res  = await fetch('manage_suggestion_categories.php?action=update', {
            method: 'POST', headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ id, category, sort_order })
        });
        const json = await res.json();
        if (!json.success) throw new Error(json.message);
        closeEditSuggestionCatModal();
        loadAdminSuggestionCategories();
        showNotification('Category updated!', 'success');
    } catch (err) { alert('Error: ' + err.message); }
}
// ============================================================
// SIGNATORIES MAINTENANCE — paste these into your script.js
// ============================================================

// Store loaded signatories in memory
let signatoriesData = [];

// Load and render signatory cards
function loadSignatories() {
    fetch('manage_signatories.php?action=get')
        .then(r => r.json())
        .then(res => {
            if (!res.success) return;
            signatoriesData = res.data;
            const container = document.getElementById('signatories-list');
            if (!container) return;

            const labelColors = {
                prepared_by:  '#1565c0',
                checked_by:   '#2e7d32',
                approved_by:  '#6a1b9a'
            };

            container.innerHTML = signatoriesData.map(s => `
                <div style="border:1px solid #e0e0e0;border-radius:10px;padding:20px;background:#fafafa;">
                    <div style="display:flex;align-items:center;gap:8px;margin-bottom:14px;">
                        <span style="background:${labelColors[s.role] || '#333'};color:#fff;
                            padding:4px 12px;border-radius:20px;font-size:12px;font-weight:700;">
                            ${s.label}
                        </span>
                    </div>

                    <div style="margin-bottom:10px;">
                        <label style="font-size:12px;color:#555;font-weight:600;display:block;margin-bottom:4px;">
                            Full Name
                        </label>
                        <input type="text" id="sig-name-${s.role}"
                            value="${escapeAttr(s.name)}"
                            placeholder="e.g. Juan Dela Cruz"
                            style="width:100%;padding:8px 10px;border:1px solid #ccc;border-radius:6px;
                                font-size:13px;box-sizing:border-box;">
                    </div>

                    <div style="margin-bottom:10px;">
                        <label style="font-size:12px;color:#555;font-weight:600;display:block;margin-bottom:4px;">
                            Position / Designation
                        </label>
                        <input type="text" id="sig-position-${s.role}"
                            value="${escapeAttr(s.position)}"
                            placeholder="e.g. Cashier / Admin Officer"
                            style="width:100%;padding:8px 10px;border:1px solid #ccc;border-radius:6px;
                                font-size:13px;box-sizing:border-box;">
                    </div>

                    <div>
                        <label style="font-size:12px;color:#555;font-weight:600;display:block;margin-bottom:4px;">
                            Department / Office
                        </label>
                        <input type="text" id="sig-dept-${s.role}"
                            value="${escapeAttr(s.department)}"
                            placeholder="e.g. Finance Office"
                            style="width:100%;padding:8px 10px;border:1px solid #ccc;border-radius:6px;
                                font-size:13px;box-sizing:border-box;">
                    </div>
                </div>
            `).join('');
        })
        .catch(err => {
            console.error('Error loading signatories:', err);
            document.getElementById('signatories-list').innerHTML =
                '<p style="color:red;grid-column:span 2;">Could not load signatories.</p>';
        });
}

// Save all signatory cards at once
function saveAllSignatories() {
    if (!signatoriesData.length) return;

    const saveBtn = document.querySelector('[onclick="saveAllSignatories()"]');
    if (saveBtn) { saveBtn.disabled = true; saveBtn.textContent = 'Saving...'; }

    const promises = signatoriesData.map(s => {
        const name       = document.getElementById(`sig-name-${s.role}`)?.value.trim()     || '';
        const position   = document.getElementById(`sig-position-${s.role}`)?.value.trim() || '';
        const department = document.getElementById(`sig-dept-${s.role}`)?.value.trim()     || '';

        return fetch('manage_signatories.php?action=update', {
            method:  'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ role: s.role, name, position, department })
        }).then(r => r.json());
    });

    
Promise.all(promises)
    .then(results => {
        const allOk = results.every(r => r.success);
        if (allOk) {
            showNotification('Signatories saved successfully!', 'success');
            signatoriesData.forEach(s => {
                const nameEl = document.getElementById(`sig-name-${s.role}`);
                const posEl  = document.getElementById(`sig-position-${s.role}`);
                const deptEl = document.getElementById(`sig-dept-${s.role}`);
                if (nameEl) nameEl.value = '';
                if (posEl)  posEl.value  = '';
                if (deptEl) deptEl.value = '';
            });
        } else {
            showNotification('Some signatories could not be saved.', 'error');
        }
        if (saveBtn) { saveBtn.disabled = false; saveBtn.innerHTML = '<i class="fas fa-save"></i> Save All Changes'; }
    })
    .catch(err => {
        console.error('Save error:', err);
        showNotification('Error saving signatories.', 'error');
        if (saveBtn) { saveBtn.disabled = false; saveBtn.innerHTML = '<i class="fas fa-save"></i> Save All Changes'; }
    });

}

// Helper: escape for HTML attribute values
function escapeAttr(str) {
    return (str || '').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}


// Initialize
showPage('login-page');
document.addEventListener('DOMContentLoaded', function() {
    populateInstructorDropdowns();
});