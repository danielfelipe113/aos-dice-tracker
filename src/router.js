import { createRouter, createWebHashHistory } from 'vue-router'
import SetupView from './views/SetupView.vue'
import MatchView from './views/MatchView.vue'
import SummaryView from './views/SummaryView.vue'
import HistoryView from './views/HistoryView.vue'
import DiceSetView from './views/DiceSetView.vue'

export default createRouter({
  history: createWebHashHistory(),
  routes: [
    { path: '/', component: SetupView },
    { path: '/match', component: MatchView },
    { path: '/summary', component: SummaryView },
    { path: '/history', component: HistoryView },
    { path: '/diceset/:name', component: DiceSetView },
  ],
})
