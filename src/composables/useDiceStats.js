// Pure statistical functions derived from an array of roll objects.
// Each roll: { dice: [int,...], round: int, timestamp: int }

export function useDiceStats(rolls) {
  const allDice = rolls.flatMap(r => r.dice)
  const total = allDice.length

  // --- Face distribution ---
  const faceCounts = [0, 0, 0, 0, 0, 0]
  for (const d of allDice) faceCounts[d - 1]++
  const facePercents = faceCounts.map(c => total ? (c / total) * 100 : 0)
  const expectedPercent = 100 / 6

  // --- Fairness deviations ---
  const faceDeviations = facePercents.map(p => p - expectedPercent)

  // --- Chi-square test ---
  const expectedCount = total / 6
  let chiSquare = 0
  if (expectedCount > 0) {
    for (const c of faceCounts) chiSquare += Math.pow(c - expectedCount, 2) / expectedCount
  }
  // df=5, p<0.05 critical value = 11.07, p<0.01 = 15.09
  const chiVerdict = total < 30
    ? 'Not enough rolls for statistical analysis'
    : chiSquare > 15.09
      ? 'Suspicious bias detected (p < 0.01)'
      : chiSquare > 11.07
        ? 'Possible bias detected (p < 0.05)'
        : 'Dice appear statistically fair'

  // --- Basic metrics ---
  const mean = total ? allDice.reduce((a, b) => a + b, 0) / total : 0
  const variance = total
    ? allDice.reduce((s, d) => s + Math.pow(d - mean, 2), 0) / total
    : 0
  const stdDev = Math.sqrt(variance)
  const coefficientOfVariation = mean ? stdDev / mean : 0
  const pipEfficiency = mean / 6
  const critHitRate = total ? (faceCounts[5] / total) * 100 : 0
  const critFailRate = total ? (faceCounts[0] / total) * 100 : 0
  const wrathOfSigmar = faceCounts[0] > faceCounts[5]

  // --- Per-roll averages ---
  const rollAverages = rolls.map(r => r.dice.length
    ? r.dice.reduce((a, b) => a + b, 0) / r.dice.length
    : 0)

  // --- Running average (momentum) ---
  let runningSum = 0
  let runningCount = 0
  const momentum = rolls.map((r, i) => {
    runningSum += r.dice.reduce((a, b) => a + b, 0)
    runningCount += r.dice.length
    return runningCount ? runningSum / runningCount : 0
  })

  // --- Streaks (lucky = avg ≥ 4, unlucky = avg ≤ 3) ---
  let longestLucky = 0, curLucky = 0
  let longestUnlucky = 0, curUnlucky = 0
  for (const avg of rollAverages) {
    if (avg >= 4) { curLucky++; longestLucky = Math.max(longestLucky, curLucky); curUnlucky = 0 }
    else if (avg <= 3) { curUnlucky++; longestUnlucky = Math.max(longestUnlucky, curUnlucky); curLucky = 0 }
    else { curLucky = 0; curUnlucky = 0 }
  }

  // --- Best / worst single rolls ---
  let bestRoll = null, worstRoll = null
  rolls.forEach((r, i) => {
    if (!r.dice.length) return
    if (bestRoll === null || rollAverages[i] > rollAverages[bestRoll]) bestRoll = i
    if (worstRoll === null || rollAverages[i] < rollAverages[worstRoll]) worstRoll = i
  })

  // --- Per-round aggregation ---
  const roundMap = {}
  for (const r of rolls) {
    if (!roundMap[r.round]) roundMap[r.round] = []
    roundMap[r.round].push(...r.dice)
  }
  const roundStats = Object.entries(roundMap).map(([round, dice]) => ({
    round: Number(round),
    count: dice.length,
    avg: dice.length ? dice.reduce((a, b) => a + b, 0) / dice.length : 0,
  })).sort((a, b) => a.round - b.round)

  const bestRound = roundStats.length ? roundStats.reduce((best, r) => r.avg > best.avg ? r : best) : null
  const worstRound = roundStats.length ? roundStats.reduce((worst, r) => r.avg < worst.avg ? r : worst) : null

  // --- Hot hand analysis (what comes after a 6) ---
  const afterSix = []
  for (let i = 0; i < allDice.length - 1; i++) {
    if (allDice[i] === 6) afterSix.push(allDice[i + 1])
  }
  const afterSixAvg = afterSix.length ? afterSix.reduce((a, b) => a + b, 0) / afterSix.length : null

  return {
    total,
    faceCounts,
    facePercents,
    faceDeviations,
    expectedPercent,
    chiSquare,
    chiVerdict,
    mean,
    stdDev,
    coefficientOfVariation,
    pipEfficiency,
    critHitRate,
    critFailRate,
    wrathOfSigmar,
    rollAverages,
    momentum,
    longestLucky,
    longestUnlucky,
    bestRoll,
    worstRoll,
    roundStats,
    bestRound,
    worstRound,
    afterSix,
    afterSixAvg,
  }
}

// Running average of the last N dice (for hot/cold sound detection)
export function runningAvg(rolls) {
  const all = rolls.flatMap(r => r.dice)
  return all.length ? all.reduce((a, b) => a + b, 0) / all.length : 3.5
}
