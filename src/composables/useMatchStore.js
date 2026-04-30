import { reactive, watch } from 'vue'

const STORAGE_KEY = 'aos-dice-tracker'

function newMatch() {
  return {
    id: (crypto.randomUUID?.() ?? Math.random().toString(36).slice(2) + Date.now().toString(36)),
    date: new Date().toISOString(),
    round: 1,
    confirmed: false,
    trayHue: null,
    p1: { name: '', army: '', diceSetName: '', diceColor: '', hue: null, pipHue: null, symbolFaceValue: null, rolls: [] },
    p2: { name: '', army: '', diceSetName: '', diceColor: '', hue: null, pipHue: null, symbolFaceValue: null, rolls: [] },
  }
}

function load() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    return JSON.parse(raw)
  } catch {
    return null
  }
}

const saved = load()

const state = reactive({
  currentMatch: saved?.currentMatch ?? newMatch(),
  history: saved?.history ?? [],
  diceSets: saved?.diceSets ?? {},
})

watch(state, () => {
  localStorage.setItem(STORAGE_KEY, JSON.stringify({
    currentMatch: state.currentMatch,
    history: state.history,
    diceSets: state.diceSets,
  }))
}, { deep: true })

export function useMatchStore() {
  function startNewMatch() {
    state.currentMatch = newMatch()
  }

  function addRoll(player, dice, mode = 'auto') {
    const sorted = [...dice].sort((a, b) => a - b)
    const roll = { dice: sorted, round: state.currentMatch.round, timestamp: Date.now(), mode }
    state.currentMatch[player].rolls.push(roll)
  }

  function undoLastRoll() {
    const p1Rolls = state.currentMatch.p1.rolls
    const p2Rolls = state.currentMatch.p2.rolls
    const p1Last = p1Rolls.at(-1)
    const p2Last = p2Rolls.at(-1)
    if (!p1Last && !p2Last) return
    if (!p1Last) { p2Rolls.pop(); return }
    if (!p2Last) { p1Rolls.pop(); return }
    if (p1Last.timestamp > p2Last.timestamp) p1Rolls.pop()
    else p2Rolls.pop()
  }

  function nextRound() {
    state.currentMatch.round++
  }

  function confirmMatch() {
    state.currentMatch.confirmed = true
    state.history.unshift({ ...state.currentMatch })

    // index dice sets
    for (const p of ['p1', 'p2']) {
      const name = state.currentMatch[p].diceSetName?.trim()
      if (!name) continue
      if (!state.diceSets[name]) state.diceSets[name] = { matches: [] }
      state.diceSets[name].matches.push(state.currentMatch.id)
    }
  }

  function getMatchById(id) {
    return state.history.find(m => m.id === id) ?? null
  }

  function deleteMatch(id) {
    const idx = state.history.findIndex(m => m.id === id)
    if (idx !== -1) state.history.splice(idx, 1)
  }

  return { state, startNewMatch, addRoll, undoLastRoll, nextRound, confirmMatch, getMatchById, deleteMatch }
}
