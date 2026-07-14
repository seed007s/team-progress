import {
  auth, db, APP, projectRef, teamRef, teamsRef,
  getDoc, setDoc, updateDoc, getDocs, writeBatch, serverTimestamp,
  signInWithEmailAndPassword, onAuthStateChanged, signOut
} from "./firebase-app.js";

const $ = (s) => document.querySelector(s);
let config = null;

const defaults = {
  title: "EduFlow 프로젝트 진행 현황",
  steps: ["문제 선정","AI 조사","자료 수집","실험·활동","결과 분석","HTML 제작","발표 준비","최종 발표"],
  classes: [
    {id:"class1",name:"1교실",teamCount:8},
    {id:"class2",name:"2교실",teamCount:8},
    {id:"class3",name:"3교실",teamCount:8}
  ]
};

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
    await load();
  } else {
    $("#loginBox").classList.remove("hidden");
    $("#app").classList.add("hidden");
    $("#logout").classList.add("hidden");
    if (user) $("#msg").textContent = "허용된 교사 계정이 아닙니다.";
  }
});

async function load() {
  let snap = await getDoc(projectRef());
  if (!snap.exists()) {
    await setDoc(projectRef(), defaults);
    for (const c of defaults.classes) await rebuild(c.id, c.teamCount);
  }
  config = (await getDoc(projectRef())).data();
  render();
}

function render() {
  $("#titleInput").value = config.title;

  $("#steps").innerHTML = config.steps.map((x, i) => `
    <div class="step-row">
      <span class="circle">${i+1}</span>
      <input class="stepInput" value="${x}">
      <button class="btn-red delStep" data-i="${i}">삭제</button>
    </div>`).join("");

  document.querySelectorAll(".delStep").forEach((b) => {
    b.onclick = () => {
      if (config.steps.length <= 1) return alert("최소 1단계가 필요합니다.");
      config.steps.splice(Number(b.dataset.i), 1);
      render();
    };
  });

  $("#classes").innerHTML = config.classes.map((c, i) => `
    <div class="class-row">
      <span class="circle">${i+1}</span>
      <div class="controls">
        <input class="className" data-i="${i}" value="${c.name}">
        <label>팀 <input class="teamCount" data-i="${i}" type="number" min="1" max="20" value="${c.teamCount}" style="width:75px"></label>
      </div>
      <button class="btn-red delClass" data-i="${i}">삭제</button>
    </div>`).join("");

  document.querySelectorAll(".delClass").forEach((b) => {
    b.onclick = () => {
      if (config.classes.length <= 1) return alert("최소 1개 교실이 필요합니다.");
      config.classes.splice(Number(b.dataset.i), 1);
      render();
    };
  });
}

$("#addStep").onclick = () => {
  config.steps.push("새 활동");
  render();
};

$("#addClass").onclick = () => {
  const n = config.classes.length + 1;
  config.classes.push({id:"class" + Date.now(), name:n + "교실", teamCount:8});
  render();
};

$("#saveTitle").onclick = async () => {
  config.title = $("#titleInput").value.trim() || defaults.title;
  await updateDoc(projectRef(), {title:config.title});
  alert("제목 저장 완료");
};

$("#saveSteps").onclick = async () => {
  config.steps = [...document.querySelectorAll(".stepInput")]
    .map((x) => x.value.trim()).filter(Boolean);
  await updateDoc(projectRef(), {steps:config.steps});
  alert("활동 저장 완료");
};

$("#saveClasses").onclick = async () => {
  const oldClasses = ((await getDoc(projectRef())).data().classes || []);

  document.querySelectorAll(".className").forEach((x) => {
    config.classes[Number(x.dataset.i)].name =
      x.value.trim() || config.classes[Number(x.dataset.i)].name;
  });

  document.querySelectorAll(".teamCount").forEach((x) => {
    config.classes[Number(x.dataset.i)].teamCount =
      Math.max(1, Math.min(20, Number(x.value) || 1));
  });

  if (!confirm("교실 설정을 저장할까요? 팀 수가 변경된 교실은 진행 기록이 초기화됩니다.")) return;

  for (const c of config.classes) {
    const previous = oldClasses.find((x) => x.id === c.id);
    if (!previous || previous.teamCount !== c.teamCount) {
      await rebuild(c.id, c.teamCount);
    }
  }

  await updateDoc(projectRef(), {classes:config.classes});
  alert("교실 설정 저장 완료");
  render();
};

async function rebuild(classId, count) {
  const batch = writeBatch(db);
  const old = await getDocs(teamsRef(classId));
  old.forEach((x) => batch.delete(x.ref));

  for (let i=1; i<=count; i++) {
    batch.set(teamRef(classId, "team" + i), {
      currentStep:0,
      requestStatus:"none",
      finished:false,
      updatedAt:serverTimestamp()
    });
  }
  await batch.commit();
}
