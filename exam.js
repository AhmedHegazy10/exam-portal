
/* ─── DOM References ──────────────────────────────────────── */
const answerEl       = document.querySelector(".answer");
const next           = document.querySelector(".nextBtn");
const prev           = document.querySelector(".prevBtn");
const titleQuestion  = document.querySelector(".title");
const indexEl        = document.querySelector(".index");
const progressBar    = document.getElementById("progressBar");
const progressLabel  = document.getElementById("progressLabel");
const answeredLabel  = document.getElementById("answeredLabel");
const markList       = document.querySelector(".markList");
const markBtn        = document.querySelector(".markBtn");
const subBtn         = document.querySelector(".subBtn");
const timerElement   = document.querySelector(".timer");
const statAnswered   = document.getElementById("statAnswered");
const statRemaining  = document.getElementById("statRemaining");

/* ─── Auth Guard ──────────────────────────────────────────── */
const currentUserEmail = localStorage.getItem("currentUser");
if (!currentUserEmail) {
    window.location.replace("index.html");
}

/* ─── State ───────────────────────────────────────────────── */
let questions   = [];
let markedList  = [];
let scoreList   = [];
let cuurentIndex = 0;
let score        = 0;
let time         = 200;
let timerInterval;

/* ─── Constructors ────────────────────────────────────────── */
function Question(title, answers) { this.title = title; this.answers = answers; }
function Answer(answer, isCorrect) { this.answer = answer; this.isCorrect = isCorrect; }

/* ─── Load Questions ──────────────────────────────────────── */
async function loadQuestion() {
    try {
        const res  = await fetch("questions.json");
        if (!res.ok) throw new Error("HTTP " + res.status);
        const data = await res.json();

        data.forEach(q => {
            const arrAnswer = q.answers.map(a => new Answer(a.text, a.isCorrect));
            questions.push(new Question(q.title, arrAnswer));
        });

        questions.sort(() => Math.random() - 0.5);
        markedList = new Array(questions.length).fill(0);
        scoreList  = new Array(questions.length).fill(null);

        displayQuestion();
        updateStats();

    } catch (err) {
        console.error("Failed to load questions:", err);
        titleQuestion.textContent = "⚠️ Could not load questions.";
        answerEl.innerHTML = `<p style="color:var(--text-muted);font-size:.9rem;padding:20px 0">
            Make sure you're running this project through a local server (e.g. VS Code Live Server),
            not opening the HTML file directly.<br><br><code>${err.message}</code>
        </p>`;
    }
}

loadQuestion();

/* ─── Count Answered ──────────────────────────────────────── */
function countAnswered() {
    return scoreList.filter(s => s !== null).length;
}

/* ─── Update Sidebar Stats ────────────────────────────────── */
function updateStats() {
    const answered  = countAnswered();
    const remaining = questions.length - answered;
    if (statAnswered)  statAnswered.textContent  = answered;
    if (statRemaining) statRemaining.textContent = remaining;
    if (answeredLabel) answeredLabel.textContent = `${answered} answered`;
}

/* ─── Display Question ────────────────────────────────────── */
function displayQuestion() {
    titleQuestion.innerHTML = "";
    answerEl.innerHTML      = "";

    const total = questions.length;
    const idx   = cuurentIndex;

    /* ── Progress ── */
    const pct = Math.round(((idx + 1) / total) * 100);
    if (progressBar)  progressBar.style.width = pct + '%';
    if (progressLabel) progressLabel.textContent = `Question ${idx + 1} of ${total}`;

    /* ── Question number display ── */
    indexEl.textContent = String(idx + 1).padStart(2, '0');

    /* ── Button visibility (BUG FIX) ── */
    prev.style.display = idx === 0             ? "none"   : "inline-flex";
    next.style.display = idx === total - 1     ? "none"   : "inline-flex";

    /* ── Mark button state ── */
    if (markedList[idx]) {
        markBtn.textContent = "Bookmarked";
        markBtn.classList.add("marked");
    } else {
        markBtn.textContent = "Bookmark";
        markBtn.classList.remove("marked");
    }

    /* ── Title ── */
    titleQuestion.textContent = questions[idx].title;

    /* ── Answers ── */
    questions[idx].answers.forEach((ans, i) => {
        const div   = document.createElement("div");
        div.classList.add("radioInput");

        const radio   = document.createElement("input");
        radio.type    = "radio";
        radio.name    = "answer";
        radio.value   = i;
        radio.id      = `ans-${i}`;

        const label   = document.createElement("label");
        label.htmlFor = `ans-${i}`;
        label.textContent = ans.answer;

        if (scoreList[idx] === i) radio.checked = true;

        radio.addEventListener("change", function () {
            scoreList[idx] = i;
            updateStats();
        });

        div.appendChild(radio);
        div.appendChild(label);

        /* Click on whole card selects radio */
        div.addEventListener("click", () => { radio.click(); });

        answerEl.appendChild(div);
    });
}

/* ─── Navigation ──────────────────────────────────────────── */
next.addEventListener('click', function () {
    if (cuurentIndex < questions.length - 1) {
        cuurentIndex++;
        displayQuestion();
    }
});

prev.addEventListener('click', function () {
    if (cuurentIndex > 0) {
        cuurentIndex--;
        displayQuestion();
    }
});

/* ─── Bookmark ────────────────────────────────────────────── */
markBtn.addEventListener('click', function () {
    const emptyMsg = markList.querySelector('.sidebar-empty');

    if (!markedList[cuurentIndex]) {
        markedList[cuurentIndex] = 1;

        const markItem = document.createElement('div');
        markItem.classList.add('mark');
        markItem.textContent = `Q${cuurentIndex + 1} — ${questions[cuurentIndex].title.substring(0, 28)}…`;
        markItem.setAttribute("data-index", cuurentIndex);

        markItem.addEventListener("click", function () {
            cuurentIndex = Number(this.dataset.index);
            displayQuestion();
        });

        if (emptyMsg) emptyMsg.remove();
        markList.appendChild(markItem);
        markBtn.textContent = "Bookmarked";
        markBtn.classList.add("marked");

    } else {
        markedList[cuurentIndex] = 0;

        const markItem = markList.querySelector(`[data-index="${cuurentIndex}"]`);
        if (markItem) markItem.remove();

        /* Restore empty state if no more bookmarks */
        if (!markList.querySelector('.mark')) {
            const empty = document.createElement('p');
            empty.className = 'sidebar-empty';
            empty.innerHTML = 'No bookmarks yet.<br>Mark questions to revisit them.';
            markList.appendChild(empty);
        }

        markBtn.textContent = "Bookmark";
        markBtn.classList.remove("marked");
    }
});

/* ─── Timer ───────────────────────────────────────────────── */
timerInterval = setInterval(() => {
    const minutes = Math.floor(time / 60);
    const seconds = time % 60;
    const display = `${minutes}:${seconds < 10 ? "0" : ""}${seconds}`;

    timerElement.textContent = display;

    /* Color warnings */
    timerElement.className = 'timer';
    if (time <= 300) timerElement.classList.add('warning');
    if (time <= 60)  timerElement.classList.add('danger');

    time--;

    if (time < 0) {
        clearInterval(timerInterval);
        window.location.href = "timeout.html";
    }
}, 1000);

/* ─── Submit Modal ────────────────────────────────────────── */
function openSubmitModal() {
    const answered = countAnswered();
    const total    = questions.length;
    const modal    = document.getElementById("submitModal");

    document.getElementById("modalAnswered").textContent = answered;
    document.getElementById("modalTotal").textContent    = total;

    const unanswered = total - answered;
    if (unanswered > 0) {
        document.getElementById("modalIcon").textContent  = "⚠️";
        document.getElementById("modalTitle").textContent = `${unanswered} Unanswered`;
        document.getElementById("modalDesc").innerHTML    =
            `You still have <strong>${unanswered}</strong> unanswered question${unanswered > 1 ? 's' : ''}.<br>Submit anyway?`;
    } else {
        document.getElementById("modalIcon").textContent  = "✅";
        document.getElementById("modalTitle").textContent = "Submit Exam?";
        document.getElementById("modalDesc").innerHTML    =
            `You've answered all <strong>${total}</strong> questions.<br>Ready to submit?`;
    }

    modal.classList.remove("hidden");
}

function closeModal() {
    document.getElementById("submitModal").classList.add("hidden");
}

function confirmSubmit() {
    questions.forEach((q, i) => {
        const selected = scoreList[i];
        if (selected !== null && q.answers[selected].isCorrect) {
            score++;
        }
    });
    clearInterval(timerInterval);
    localStorage.setItem("examScore", score);
    localStorage.setItem("examTotal", questions.length);
    window.location.href = "grades.html";
}

subBtn.addEventListener('click', openSubmitModal);

/* Click outside modal closes it */
document.getElementById("submitModal").addEventListener("click", function(e) {
    if (e.target === this) closeModal();
});

/* ─── Keyboard Navigation ─────────────────────────────────── */
document.addEventListener("keydown", function(e) {
    if (document.getElementById("submitModal").classList.contains("hidden")) {
        if (e.key === "ArrowRight" && cuurentIndex < questions.length - 1) { cuurentIndex++; displayQuestion(); }
        if (e.key === "ArrowLeft"  && cuurentIndex > 0)                    { cuurentIndex--; displayQuestion(); }
    } else {
        if (e.key === "Escape") closeModal();
    }
});

/* ─── Logout ──────────────────────────────────────────────── */
function logout() {
    clearInterval(timerInterval);
    localStorage.removeItem("currentUser");
    localStorage.removeItem("examScore");
    localStorage.removeItem("examTotal");
    window.location.href = "index.html";
}



































































// /* ─── DOM References ──────────────────────────────────────── */
// const answerEl       = document.querySelector(".answer");
// const next           = document.querySelector(".nextBtn");
// const prev           = document.querySelector(".prevBtn");
// const titleQuestion  = document.querySelector(".title");
// const indexEl        = document.querySelector(".index");
// const progressBar    = document.getElementById("progressBar");
// const progressLabel  = document.getElementById("progressLabel");
// const answeredLabel  = document.getElementById("answeredLabel");
// const markList       = document.querySelector(".markList");
// const markBtn        = document.querySelector(".markBtn");
// const subBtn         = document.querySelector(".subBtn");
// const timerElement   = document.querySelector(".timer");
// const statAnswered   = document.getElementById("statAnswered");
// const statRemaining  = document.getElementById("statRemaining");

// /* ─── Auth Guard ──────────────────────────────────────────── */
// const currentUserEmail = localStorage.getItem("currentUser");
// if (!currentUserEmail) {
//     window.location.replace("index.html");
// }

// /* ─── State ───────────────────────────────────────────────── */
// let questions   = [];
// let markedList  = [];
// let scoreList   = [];
// let cuurentIndex = 0;
// let score        = 0;
// let time         = 1200;
// let timerInterval;

// /* ─── Constructors ────────────────────────────────────────── */
// function Question(title, answers) { this.title = title; this.answers = answers; }
// function Answer(answer, isCorrect) { this.answer = answer; this.isCorrect = isCorrect; }

// /* ─── Load Questions ──────────────────────────────────────── */
// async function loadQuestion() {
//     const res  = await fetch("questions.json");
//     const data = await res.json();

//     data.forEach(q => {
//         const arrAnswer = q.answers.map(a => new Answer(a.text, a.isCorrect));
//         questions.push(new Question(q.title, arrAnswer));
//     });

//     questions.sort(() => Math.random() - 0.5);
//     markedList = new Array(questions.length).fill(0);
//     scoreList  = new Array(questions.length).fill(null);

//     displayQuestion();
//     updateStats();

//     // Remove empty state message now that questions are loaded
//     const emptyMsg = markList.querySelector('.sidebar-empty');
//     // keep it until first mark
// }

// loadQuestion();

// /* ─── Count Answered ──────────────────────────────────────── */
// function countAnswered() {
//     return scoreList.filter(s => s !== null).length;
// }

// /* ─── Update Sidebar Stats ────────────────────────────────── */
// function updateStats() {
//     const answered  = countAnswered();
//     const remaining = questions.length - answered;
//     if (statAnswered)  statAnswered.textContent  = answered;
//     if (statRemaining) statRemaining.textContent = remaining;
//     if (answeredLabel) answeredLabel.textContent = `${answered} answered`;
// }

// /* ─── Display Question ────────────────────────────────────── */
// function displayQuestion() {
//     titleQuestion.innerHTML = "";
//     answerEl.innerHTML      = "";

//     const total = questions.length;
//     const idx   = cuurentIndex;

//     /* ── Progress ── */
//     const pct = Math.round(((idx + 1) / total) * 100);
//     if (progressBar)  progressBar.style.width = pct + '%';
//     if (progressLabel) progressLabel.textContent = `Question ${idx + 1} of ${total}`;

//     /* ── Question number display ── */
//     indexEl.textContent = String(idx + 1).padStart(2, '0');

//     /* ── Button visibility (BUG FIX) ── */
//     prev.style.display = idx === 0             ? "none"   : "inline-flex";
//     next.style.display = idx === total - 1     ? "none"   : "inline-flex";

//     /* ── Mark button state ── */
//     if (markedList[idx]) {
//         markBtn.textContent = "Bookmarked";
//         markBtn.classList.add("marked");
//     } else {
//         markBtn.textContent = "Bookmark";
//         markBtn.classList.remove("marked");
//     }

//     /* ── Title ── */
//     titleQuestion.textContent = questions[idx].title;

//     /* ── Answers ── */
//     questions[idx].answers.forEach((ans, i) => {
//         const div   = document.createElement("div");
//         div.classList.add("radioInput");

//         const radio   = document.createElement("input");
//         radio.type    = "radio";
//         radio.name    = "answer";
//         radio.value   = i;
//         radio.id      = `ans-${i}`;

//         const label   = document.createElement("label");
//         label.htmlFor = `ans-${i}`;
//         label.textContent = ans.answer;

//         if (scoreList[idx] === i) radio.checked = true;

//         radio.addEventListener("change", function () {
//             scoreList[idx] = i;
//             updateStats();
//         });

//         div.appendChild(radio);
//         div.appendChild(label);

//         /* Click on whole card selects radio */
//         div.addEventListener("click", () => { radio.click(); });

//         answerEl.appendChild(div);
//     });
// }

// /* ─── Navigation ──────────────────────────────────────────── */
// next.addEventListener('click', function () {
//     if (cuurentIndex < questions.length - 1) {
//         cuurentIndex++;
//         displayQuestion();
//     }
// });

// prev.addEventListener('click', function () {
//     if (cuurentIndex > 0) {
//         cuurentIndex--;
//         displayQuestion();
//     }
// });

// /* ─── Bookmark ────────────────────────────────────────────── */
// markBtn.addEventListener('click', function () {
//     const emptyMsg = markList.querySelector('.sidebar-empty');

//     if (!markedList[cuurentIndex]) {
//         markedList[cuurentIndex] = 1;

//         const markItem = document.createElement('div');
//         markItem.classList.add('mark');
//         markItem.textContent = `Q${cuurentIndex + 1} — ${questions[cuurentIndex].title.substring(0, 28)}…`;
//         markItem.setAttribute("data-index", cuurentIndex);

//         markItem.addEventListener("click", function () {
//             cuurentIndex = Number(this.dataset.index);
//             displayQuestion();
//         });

//         if (emptyMsg) emptyMsg.remove();
//         markList.appendChild(markItem);
//         markBtn.textContent = "Bookmarked";
//         markBtn.classList.add("marked");

//     } else {
//         markedList[cuurentIndex] = 0;

//         const markItem = markList.querySelector(`[data-index="${cuurentIndex}"]`);
//         if (markItem) markItem.remove();

//         /* Restore empty state if no more bookmarks */
//         if (!markList.querySelector('.mark')) {
//             const empty = document.createElement('p');
//             empty.className = 'sidebar-empty';
//             empty.innerHTML = 'No bookmarks yet.<br>Mark questions to revisit them.';
//             markList.appendChild(empty);
//         }

//         markBtn.textContent = "Bookmark";
//         markBtn.classList.remove("marked");
//     }
// });

// /* ─── Timer ───────────────────────────────────────────────── */
// timerInterval = setInterval(() => {
//     const minutes = Math.floor(time / 60);
//     const seconds = time % 60;
//     const display = `${minutes}:${seconds < 10 ? "0" : ""}${seconds}`;

//     timerElement.textContent = display;

//     /* Color warnings */
//     timerElement.className = 'timer';
//     if (time <= 300) timerElement.classList.add('warning');
//     if (time <= 60)  timerElement.classList.add('danger');

//     time--;

//     if (time < 0) {
//         clearInterval(timerInterval);
//         window.location.href = "timeout.html";
//     }
// }, 1000);

// /* ─── Submit Modal ────────────────────────────────────────── */
// function openSubmitModal() {
//     const answered = countAnswered();
//     const total    = questions.length;
//     const modal    = document.getElementById("submitModal");

//     document.getElementById("modalAnswered").textContent = answered;
//     document.getElementById("modalTotal").textContent    = total;

//     const unanswered = total - answered;
//     if (unanswered > 0) {
//         document.getElementById("modalIcon").textContent  = "⚠️";
//         document.getElementById("modalTitle").textContent = `${unanswered} Unanswered`;
//         document.getElementById("modalDesc").innerHTML    =
//             `You still have <strong>${unanswered}</strong> unanswered question${unanswered > 1 ? 's' : ''}.<br>Submit anyway?`;
//     } else {
//         document.getElementById("modalIcon").textContent  = "✅";
//         document.getElementById("modalTitle").textContent = "Submit Exam?";
//         document.getElementById("modalDesc").innerHTML    =
//             `You've answered all <strong>${total}</strong> questions.<br>Ready to submit?`;
//     }

//     modal.classList.remove("hidden");
// }

// function closeModal() {
//     document.getElementById("submitModal").classList.add("hidden");
// }

// function confirmSubmit() {
//     questions.forEach((q, i) => {
//         const selected = scoreList[i];
//         if (selected !== null && q.answers[selected].isCorrect) {
//             score++;
//         }
//     });
//     clearInterval(timerInterval);
//     localStorage.setItem("examScore", score);
//     localStorage.setItem("examTotal", questions.length);
//     window.location.href = "grades.html";
// }

// subBtn.addEventListener('click', openSubmitModal);

// /* Click outside modal closes it */
// document.getElementById("submitModal").addEventListener("click", function(e) {
//     if (e.target === this) closeModal();
// });

// /* ─── Keyboard Navigation ─────────────────────────────────── */
// document.addEventListener("keydown", function(e) {
//     if (document.getElementById("submitModal").classList.contains("hidden")) {
//         if (e.key === "ArrowRight" && cuurentIndex < questions.length - 1) { cuurentIndex++; displayQuestion(); }
//         if (e.key === "ArrowLeft"  && cuurentIndex > 0)                    { cuurentIndex--; displayQuestion(); }
//     } else {
//         if (e.key === "Escape") closeModal();
//     }
// });

// /* ─── Logout ──────────────────────────────────────────────── */
// function logout() {
//     clearInterval(timerInterval);
//     localStorage.removeItem("currentUser");
//     localStorage.removeItem("examScore");
//     localStorage.removeItem("examTotal");
//     window.location.href = "index.html";
// }
