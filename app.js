const STORAGE_KEY = 'study-saga-state-v1';
const subjects = ['Mathématiques', 'Physique-Chimie', 'SVT', 'Français', 'Histoire-Géographie', 'Anglais'];

function todayKey() {
  return new Date().toISOString().slice(0, 10);
}

function createDefaultState() {
  return {
    profile: {
      name: 'Kael',
      xp: 0,
      streak: 0
    },
    activeMinutes: 0,
    todayXp: 0,
    activeMissionId: null,
    lastActiveDate: todayKey(),
    missions: [
      {
        id: 'humanites',
        slot: 'Dimanche matin',
        title: 'Humanités et langues',
        description: 'Dates, cartes, construction de plans et vocabulaire anglais.',
        subject: 'Histoire-Géographie',
        duration: 60,
        xp: 100,
        completed: false
      },
      {
        id: 'mathematiques',
        slot: 'Dimanche soir',
        title: 'Mathématiques — Série sans cahier',
        description: 'Résoudre une série d’exercices sans regarder le cahier.',
        subject: 'Mathématiques',
        duration: 60,
        xp: 100,
        completed: false
      }
    ],
    revisions: []
  };
}

function loadState() {
  const fallback = createDefaultState();

  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));

    if (!saved) {
      return fallback;
    }

    const merged = {
      ...fallback,
      ...saved,
      profile: {
        ...fallback.profile,
        ...saved.profile
      }
    };

    if (!Array.isArray(merged.missions)) {
      merged.missions = fallback.missions;
    }

    if (!Array.isArray(merged.revisions)) {
      merged.revisions = [];
    }

    if (saved.lastActiveDate !== fallback.lastActiveDate) {
      merged.activeMinutes = 0;
      merged.todayXp = 0;
      merged.activeMissionId = null;
      merged.lastActiveDate = fallback.lastActiveDate;
      merged.missions = fallback.missions.map((mission) => ({ ...mission, completed: false }));
    }

    return merged;
  } catch {
    return fallback;
  }
}

let state = loadState();
let toastTimer;

const elements = {
  profileName: document.querySelector('#profile-name'),
  profileNameCard: document.querySelector('#profile-name-card'),
  rankLabel: document.querySelector('#rank-label'),
  todayXp: document.querySelector('#today-xp'),
  xpLabel: document.querySelector('#xp-label'),
  xpProgress: document.querySelector('#xp-progress'),
  nextLevelLabel: document.querySelector('#next-level-label'),
  activeTime: document.querySelector('#active-time'),
  missionsCount: document.querySelector('#missions-count'),
  streakLabel: document.querySelector('#streak-label'),
  revisionsCount: document.querySelector('#revisions-count'),
  missionList: document.querySelector('#mission-list'),
  revisionBadge: document.querySelector('#revision-badge'),
  revisionForm: document.querySelector('#revision-form'),
  revisionName: document.querySelector('#revision-name'),
  revisionSubject: document.querySelector('#revision-subject'),
  revisionList: document.querySelector('#revision-list'),
  subjectProgress: document.querySelector('#subject-progress'),
  resetButton: document.querySelector('#reset-button'),
  toast: document.querySelector('#toast')
};

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function createElement(tag, className, text) {
  const element = document.createElement(tag);

  if (className) {
    element.className = className;
  }

  if (text !== undefined) {
    element.textContent = text;
  }

  return element;
}

function showToast(message) {
  elements.toast.textContent = message;
  elements.toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => elements.toast.classList.remove('show'), 3000);
}

function getLevel() {
  return Math.floor(state.profile.xp / 100) + 1;
}

function getRank(level) {
  const ranks = ['E', 'D', 'C', 'B', 'A'];
  return ranks[Math.min(ranks.length - 1, Math.floor((level - 1) / 2))];
}

function handleMission(missionId) {
  const mission = state.missions.find((item) => item.id === missionId);

  if (!mission || mission.completed) {
    return;
  }

  if (state.activeMissionId !== mission.id) {
    state.activeMissionId = mission.id;
    saveState();
    render();
    showToast(`Mission démarrée : ${mission.title}`);
    return;
  }

  mission.completed = true;
  state.activeMinutes += mission.duration;
  state.todayXp += mission.xp;
  state.profile.xp += mission.xp;
  state.profile.streak = Math.max(1, state.profile.streak);
  state.activeMissionId = null;
  saveState();
  render();
  showToast(`+${mission.xp} XP · Mission terminée !`);
}

function renderMissions() {
  elements.missionList.replaceChildren();

  state.missions.forEach((mission) => {
    const card = createElement('article', 'card mission-card');
    const topline = createElement('div', 'mission-topline');
    const isActive = state.activeMissionId === mission.id;
    const buttonLabel = mission.completed ? 'Mission terminée ✓' : isActive ? 'Marquer comme terminée' : 'Démarrer la mission';
    const button = createElement('button', mission.completed || isActive ? 'secondary-button' : 'primary-button', buttonLabel);

    topline.append(
      createElement('span', 'mission-slot', mission.slot),
      createElement('span', 'mission-xp', `+${mission.xp} XP`)
    );

    const meta = createElement('div', 'mission-meta');
    meta.append(
      createElement('span', '', `${mission.duration} min`),
      createElement('span', '', mission.subject),
      createElement('span', '', 'Essentielle'),
      createElement('span', '', 'Normal')
    );

    button.type = 'button';
    button.disabled = mission.completed;
    button.addEventListener('click', () => handleMission(mission.id));

    card.append(
      topline,
      createElement('h3', '', mission.title),
      createElement('p', 'muted', mission.description),
      meta,
      button
    );

    elements.missionList.append(card);
  });
}

function renderRevisions() {
  elements.revisionList.replaceChildren();

  if (state.revisions.length === 0) {
    elements.revisionList.append(
      createElement('p', 'revision-empty', 'Ajoutez un chapitre pour démarrer votre cycle de révisions.')
    );
    return;
  }

  state.revisions.forEach((revision) => {
    const item = createElement('div', `revision-item${revision.done ? ' done' : ''}`);
    const info = createElement('div');
    const button = createElement('button', revision.done ? 'secondary-button' : 'primary-button', revision.done ? 'Acquis ✓' : 'Marquer comme acquis');

    info.append(
      createElement('strong', '', revision.name),
      createElement('small', '', `${revision.subject} · ${revision.done ? 'Acquis' : 'À consolider'}`)
    );

    button.type = 'button';
    button.disabled = revision.done;
    button.addEventListener('click', () => {
      revision.done = true;
      saveState();
      render();
      showToast('Révision marquée comme acquise.');
    });

    item.append(info, button);
    elements.revisionList.append(item);
  });
}

function renderSubjects() {
  elements.subjectProgress.replaceChildren();

  subjects.forEach((subject) => {
    const completedMissions = state.missions.filter((mission) => mission.subject === subject && mission.completed).length;
    const masteredRevisions = state.revisions.filter((revision) => revision.subject === subject && revision.done).length;
    const percentage = Math.min(100, completedMissions * 40 + masteredRevisions * 20);
    const row = createElement('div', 'subject-row');
    const label = createElement('div', 'subject-label');
    const track = createElement('div', 'subject-track');
    const bar = createElement('span');

    label.append(
      createElement('strong', '', subject),
      createElement('span', '', `${percentage} %`)
    );

    bar.style.width = `${percentage}%`;
    track.append(bar);
    row.append(label, track);
    elements.subjectProgress.append(row);
  });
}

function render() {
  const level = getLevel();
  const xpInLevel = state.profile.xp % 100;
  const completedMissions = state.missions.filter((mission) => mission.completed).length;
  const pendingRevisions = state.revisions.filter((revision) => !revision.done).length;
  const rank = getRank(level);

  elements.profileName.textContent = state.profile.name;
  elements.profileNameCard.textContent = state.profile.name;
  elements.rankLabel.textContent = `Rang ${rank} · ${level === 1 ? 'Recrue' : 'Apprenti'} · Niveau ${level}`;
  elements.todayXp.textContent = state.todayXp;
  elements.xpLabel.textContent = `${xpInLevel} / 100 XP`;
  elements.xpProgress.style.width = `${xpInLevel}%`;
  elements.nextLevelLabel.textContent = `Prochaine évolution · niveau ${level + 1}`;
  elements.activeTime.textContent = `${state.activeMinutes} min`;
  elements.missionsCount.textContent = `${completedMissions}/${state.missions.length}`;
  elements.streakLabel.textContent = `Série de ${state.profile.streak} jour${state.profile.streak > 1 ? 's' : ''}`;
  elements.revisionsCount.textContent = pendingRevisions;
  elements.revisionBadge.textContent = `${pendingRevisions} à effectuer`;

  renderMissions();
  renderRevisions();
  renderSubjects();
}

elements.revisionForm.addEventListener('submit', (event) => {
  event.preventDefault();
  const name = elements.revisionName.value.trim();

  if (!name) {
    return;
  }

  state.revisions.push({
    id: Date.now().toString(),
    name,
    subject: elements.revisionSubject.value,
    done: false
  });

  elements.revisionForm.reset();
  saveState();
  render();
  showToast('Chapitre ajouté au centre des révisions.');
});

elements.resetButton.addEventListener('click', () => {
  if (!window.confirm('Réinitialiser toute la progression et les révisions ?')) {
    return;
  }

  state = createDefaultState();
  saveState();
  render();
  showToast('Tableau de bord réinitialisé.');
});

render();
