// Turns a finished result into a small set of ranked, actionable tips.

export function analyze(result) {
  const tips = [];
  const weak = result.weakChars || [];

  if (weak.length) {
    const list = weak.slice(0, 4).map((w) => `'${w.ch}'`).join(", ");
    tips.push({
      icon: "⌨",
      title: "Practice your tough keys",
      text: `${list} caused the most errors. The focused drill below builds words around them.`,
    });
  }

  const worstConfusion = Object.entries(result.confusion || {})
    .sort((a, b) => b[1] - a[1])[0];
  if (worstConfusion && worstConfusion[1] >= 2) {
    const [expected, typed] = worstConfusion[0].split(">");
    tips.push({
      icon: "⇄",
      title: "Watch your substitutions",
      text: `You typed '${typed}' when you meant '${expected}' ${worstConfusion[1]} times. Slow down on that pair until it feels automatic.`,
    });
  }

  if (result.accuracy < 90) {
    tips.push({
      icon: "◎",
      title: "Accuracy before speed",
      text: `At ${result.accuracy}% accuracy, errors are costing you more than slow fingers. Aim for 95%+ before pushing the pace.`,
    });
  } else if (result.accuracy < 96) {
    tips.push({
      icon: "◎",
      title: "Tighten up the details",
      text: `${result.accuracy}% is solid — push it above 96% and your net speed will climb on its own.`,
    });
  } else {
    tips.push({
      icon: "↯",
      title: "Push the pace",
      text: `Excellent accuracy at ${result.accuracy}%. Try typing 5–10% faster; your precision can handle it.`,
    });
  }

  if (result.backspaceRate > 0.12) {
    tips.push({
      icon: "↩",
      title: "Trust your fingers",
      text: `You hit backspace on ${Math.round(result.backspaceRate * 100)}% of keystrokes. Resist correcting every slip — rhythm matters more than a perfect line.`,
    });
  }

  if (result.consistency > 0 && result.consistency < 65) {
    tips.push({
      icon: "≋",
      title: "Find a steady rhythm",
      text: `Your pace swung a lot (${result.consistency}% consistency). Aim for one even speed instead of bursts and pauses.`,
    });
  }

  const gap = result.rawWpm - result.wpm;
  if (gap >= 8) {
    tips.push({
      icon: "∑",
      title: `You lost ${gap} WPM to errors`,
      text: `Raw speed was ${result.rawWpm} WPM but net was ${result.wpm}. Cleaner typing is the fastest upgrade available to you.`,
    });
  }

  const worstBigram = Object.entries(result.bigramErrors || {})
    .sort((a, b) => b[1] - a[1])[0];
  if (worstBigram && worstBigram[1] >= 2) {
    tips.push({
      icon: "⋈",
      title: `Tricky pair: '${worstBigram[0]}'`,
      text: `The '${worstBigram[0]}' sequence showed up in ${worstBigram[1]} errors. Drill words that contain it.`,
    });
  }

  return {
    tips: tips.slice(0, 5),
    weakChars: weak.map((w) => w.ch),
  };
}
