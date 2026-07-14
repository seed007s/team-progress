import {
  auth, projectRef, teamRef,
  getDoc, onSnapshot, updateDoc, serverTimestamp,
  signInAnonymously
} from "./firebase-app.js";

const $ = (s) => document.querySelector(s);
let config, state, unsubscribe, classId, teamId;

async function init() {
  try {
    await signInAnonymously(auth);
    config = (await getDoc(projectRef())).data();

    $("#pageTitle").textContent = config.title + " (학생)";
    $("#classSelect").innerHTML = config.classes
      .map((c) => `<option value="${c.id}">${c.name}</option>`).join("");

    fillTeams();
  } catch (e) {
    $("#msg").textContent = e.message;
    $("#msg").className = "notice error";
  }
}

function fillTeams() {
  const current = config.classes.find((x) => x.id === $("#classSelect").value);

  $("#teamSelect").innerHTML = Array.from(
    {length:current.teamCount},
    (_,i) => `<option value="team${i+1}">팀${i+1}</option>`
  ).join("");
}

$("#classSelect").onchange = fillTeams;

$("#connect").onclick = () => {
  classId = $("#classSelect").value;
  teamId = $("#teamSelect").value;

  if (unsubscribe) unsubscribe();

  unsubscribe = onSnapshot(teamRef(classId, teamId), (snap) => {
    state = snap.data();
    render();
  });
};

function render() {
  const currentClass = config.classes.find((x) => x.id === classId);

  $("#panel").classList.remove("hidden");
  $("#teamTitle").textContent =
    currentClass.name + " · 팀" + teamId.replace("team","");
  $("#msg").textContent = "실시간 연결되었습니다.";
  $("#msg").className = "notice success";

  $("#steps").innerHTML = config.steps.map((step, i) => {
    let css = "locked";
    let label = "잠김";

    if (state.finished || i < state.currentStep) {
      css = "done";
      label = "완료";
    } else if (i === state.currentStep) {
      if (state.requestStatus === "pending") {
        css = "pending";
        label = "승인 대기";
      } else {
        css = "current";
        label = state.requestStatus === "rejected"
          ? "반려 · 다시 요청"
          : "진행 가능";
      }
    }

    return `
      <div class="student-step ${css}">
        <div class="circle">${css === "done" ? "✓" : i+1}</div>
        <div>
          <strong>${step}</strong>
          <div class="small">${
            css === "done" ? "교사 승인 완료" :
            css === "pending" ? "교사 확인 중" :
            css === "current" ? "완료 후 요청 버튼을 누르세요" :
            "앞 단계 승인 후 열립니다"
          }</div>
        </div>
        <span class="pill pill-${
          css === "done" ? "complete" :
          css === "pending" ? "pending" :
          css === "current" ? "active" : "none"
        }">${label}</span>
      </div>`;
  }).join("");

  $("#request").disabled =
    state.finished || state.requestStatus === "pending";

  $("#request").textContent =
    state.finished ? "모든 활동 완료" :
    state.requestStatus === "pending" ? "교사 승인 대기 중" :
    "현재 단계 완료 요청";
}

$("#request").onclick = async () => {
  if (!confirm("현재 단계 완료 승인을 요청할까요?")) return;

  await updateDoc(teamRef(classId, teamId), {
    requestStatus:"pending",
    requestedAt:serverTimestamp()
  });
};

init();
