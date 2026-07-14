import {
  auth, APP, projectRef, teamRef, teamsRef,
  getDoc, onSnapshot, updateDoc, serverTimestamp,
  signInWithEmailAndPassword, onAuthStateChanged, signOut
} from "./firebase-app.js";

const $ = (s) => document.querySelector(s);
let config, activeClass, teams = [], unsubscribe, selectedTeam;

$("#login").onclick = async () => {
  try {
    await signInWithEmailAndPassword(auth, $("#email").value.trim(), $("#password").value);
  } catch (e) {
    $("#msg").textContent = "로그인 실패: " + e.message;
    $("#msg").className = "notice error";
  }
};

$("#logout").onclick = () => signOut(auth);

onAuthStateChanged(auth, async (user) => {
  if (user && user.email === APP.teacherEmail) {
    $("#loginBox").classList.add("hidden");
    $("#app").classList.remove("hidden");
    $("#logout").classList.remove("hidden");

    config = (await getDoc(projectRef())).data();
    activeClass = config.classes[0].id;
    $("#pageTitle").textContent = config.title + " (교사)";
    renderTabs();
    listenTeams();
  } else {
    $("#loginBox").classList.remove("hidden");
    $("#app").classList.add("hidden");
  }
});

function currentClass() {
  return config.classes.find((x) => x.id === activeClass);
}

function renderTabs() {
  $("#tabs").innerHTML = config.classes.map((c) =>
    `<button class="tab ${c.id === activeClass ? "active" : ""}" data-id="${c.id}">${c.name}</button>`
  ).join("");

  document.querySelectorAll(".tab").forEach((b) => {
    b.onclick = () => {
      activeClass = b.dataset.id;
      renderTabs();
      listenTeams();
    };
  });
}

function listenTeams() {
  if (unsubscribe) unsubscribe();

  unsubscribe = onSnapshot(teamsRef(activeClass), (snap) => {
    teams = snap.docs.map((d) => ({id:d.id, ...d.data()}))
      .sort((a,b) => Number(a.id.replace("team","")) - Number(b.id.replace("team","")));
    render();
  });
}

function statusFor(team, stepIndex) {
  if (team.finished || stepIndex < team.currentStep) return ["완료","complete"];

  if (stepIndex === team.currentStep) {
    if (team.requestStatus === "pending") return ["승인 대기","pending"];
    if (team.requestStatus === "rejected") return ["반려","rejected"];
    return ["진행 중","active"];
  }
  return ["미시작","none"];
}

function render() {
  const stepCount = config.steps.length;
  const completedSum = teams.reduce((sum,t) => sum + (t.finished ? stepCount : t.currentStep), 0);
  const average = teams.length ? Math.round(completedSum / (teams.length * stepCount) * 100) : 0;

  $("#className").textContent = currentClass().name;
  $("#average").textContent = average + "%";
  $("#pending").textContent = teams.filter((t) => t.requestStatus === "pending").length;
  $("#finished").textContent = teams.filter((t) => t.finished).length;

  let html = "<thead><tr><th>활동 단계</th>";
  teams.forEach((_,i) => html += `<th>팀${i+1}</th>`);
  html += "<th>단계 진행률</th></tr></thead><tbody>";

  config.steps.forEach((step, stepIndex) => {
    let completeCount = 0;
    html += `<tr><td>${String.fromCharCode(97 + stepIndex)}. ${step}</td>`;

    teams.forEach((team) => {
      const [label, status] = statusFor(team, stepIndex);
      if (status === "complete") completeCount++;

      html += `<td>
        <span class="pill pill-${status}" ${status === "pending" ? `data-team="${team.id}"` : ""}>
          ${label}
        </span>
      </td>`;
    });

    const pct = teams.length ? Math.round(completeCount / teams.length * 100) : 0;
    html += `<td><strong>${pct}%</strong><div class="progress"><span style="width:${pct}%"></span></div></td></tr>`;
  });

  html += "<tr><td>팀 전체 진행률</td>";
  teams.forEach((team) => {
    const pct = team.finished ? 100 : Math.round(team.currentStep / stepCount * 100);
    html += `<td><strong>${pct}%</strong><div class="progress"><span style="width:${pct}%"></span></div></td>`;
  });
  html += `<td><strong>평균 ${average}%</strong></td></tr></tbody>`;

  $("#dashboard").innerHTML = html;

  document.querySelectorAll("[data-team]").forEach((el) => {
    el.onclick = () => openApproval(el.dataset.team);
  });
}

function openApproval(teamId) {
  selectedTeam = teams.find((t) => t.id === teamId);
  $("#modalTitle").textContent =
    currentClass().name + " · 팀" + teamId.replace("team","");
  $("#modalText").textContent =
    "'" + config.steps[selectedTeam.currentStep] + "' 단계를 승인하시겠습니까?";
  $("#modal").classList.remove("hidden");
}

$("#close").onclick = () => $("#modal").classList.add("hidden");

$("#approve").onclick = async () => {
  const next = selectedTeam.currentStep + 1;

  await updateDoc(teamRef(activeClass, selectedTeam.id), {
    currentStep:next,
    finished:next >= config.steps.length,
    requestStatus:"none",
    approvedAt:serverTimestamp()
  });

  $("#modal").classList.add("hidden");
};

$("#reject").onclick = async () => {
  await updateDoc(teamRef(activeClass, selectedTeam.id), {
    requestStatus:"rejected",
    rejectedAt:serverTimestamp()
  });

  $("#modal").classList.add("hidden");
};
