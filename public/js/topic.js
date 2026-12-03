// Numbers carry a topic line, so only fan numbers are bold — never the round number.
export function topicParts(text) {
  return text.split(/((?<!round )\d+(?:[.,]\d+)*%?)/)
    .map((t, i) => ({ text: t, bold: i % 2 === 1 }))
    .filter((p) => p.text !== '');
}
