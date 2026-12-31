// One plain correction of the reader's own model as a Python program that stands alone. It needs only `math`, and does the same sums as
// `method: 'gradient'` in shared-model.js. Rows of words that are not in the line would not change, so the program leaves them out.
import { LONGEST, SIZE, encode, unknown } from './shared-model.js';
import { inputLimit } from './sandbox.js';
import { numbers } from './tiny.js';

// Words can come from the reader. They only ever stand inside a quoted string, and JSON quotes them in a way that Python reads too.
const text = (word) => JSON.stringify(word.toWellFormed());

// `digits` shortens the weights to that many places after the point, for a cell with a size limit. Without it they are exact.
export function pythonStep(model, { text: line, target }, rate = 0.01, { digits, onlySay } = {}) {
  const seen = encode(line).slice(1 - LONGEST), strange = unknown(model, [...seen, target]);
  if (!seen.length) throw new Error('There is no word to go on from.');
  if (strange.length) throw new Error(`The model doesn’t know: ${strange.join(', ')}`);
  if (!Number.isFinite(rate) || rate <= 0) throw new Error('The step size must be a number above zero.');
  const w = model.weights, V = model.words.length, ids = numbers(seen, model.words), used = [...new Set(ids)];
  const single = onlySay !== undefined;
  if (single && (!Number.isSafeInteger(onlySay) || onlySay < 0 || onlySay >= w.say.length || onlySay % V !== model.words.indexOf(target))) {
    throw new Error('Choose a weight for the word in the training line.');
  }
  const number = (x) => String(digits === undefined ? x : Number(x.toFixed(digits)));
  const row = (table, i, columns = SIZE) => `[${Array.from(table.subarray(i * columns, (i + 1) * columns), number).join(',')}]`;
  const table = (name, rows, columns) => `${name.toUpperCase()} = [\n${Array.from({ length: rows }, (_, i) => row(w[name], i, columns)).join(',\n')}]`;
  const names = model.words.map((word) => text(Object.hasOwn(model.labels ?? {}, word) ? model.labels[word] : word));
  return `# One training step on your own model. Run it, then change RATE and run it again.
import math
${digits === undefined ? '' : 'import gc\n\ngc.disable()  # the Python on the page has room for one run without clearing up\n'}
RATE = ${rate}  # how far one step goes

# The word list. The model knows a word only by its number: the first word is 0.
WORDS = [${names.join(', ')}]
LINE = [${ids.join(', ')}]  # the words that the model reads
TARGET = ${numbers([target], model.words)[0]}  # the word that should come next
SIZE = ${SIZE}  # how many numbers stand for one word

# The weights of your model${digits === undefined ? '' : `, rounded to ${digits} places to keep this short`}.
# WORD: what a word means. Only the words in the line are here. No other row would change.
WORD = {
${used.map((id) => `${id}: ${row(w.word, id)}`).join(',\n')}}
# PLACE: where a word stands in the line.
${table('place', seen.length, SIZE)}
# ASK, OFFER and GIVE: how the last word looks back at the words before it.
${table('ask', SIZE, SIZE)}
${table('offer', SIZE, SIZE)}
${table('give', SIZE, SIZE)}
# SAY: from the meaning to a score for every word in the list.
${table('say', SIZE, V)}

LAST = len(LINE) - 1
BACK = list(range(LAST)) or [0]  # the words that the last word can look at


def dot(a, b):
    total = 0.0
    for i in range(len(a)):
        total += a[i] * b[i]
    return total


def through(row, table):
    out = [0.0] * len(table[0])
    for k in range(SIZE):
        x, line = row[k], table[k]
        for j in range(len(line)):
            out[j] += x * line[j]
    return out


def across(rows):
    # Turn columns into rows.
    return [[rows[j][k] for j in BACK] for k in range(SIZE)]


def chances(scores):
    top = max(scores)
    parts = [math.exp(s - top) for s in scores]
    total = sum(parts)
    return [p / total for p in parts]


def read():
    x = [[a + b for a, b in zip(WORD[w], PLACE[i])] for i, w in enumerate(LINE)]
    ask = through(x[LAST], ASK)
    offer = {j: through(x[j], OFFER) for j in BACK}
    give = {j: through(x[j], GIVE) for j in BACK}
    looks = dict(zip(BACK, chances([dot(ask, offer[j]) / math.sqrt(SIZE) for j in BACK])))
    mixed = [x[LAST][k] + dot([looks[j] for j in BACK], [give[j][k] for j in BACK]) for k in range(SIZE)]
    return x, ask, offer, give, looks, mixed


def result(mixed):
    # The loss is small when the target has a high chance.
    scores = through(mixed, SAY)
    top = max(scores)
    loss = math.log(sum([math.exp(s - top) for s in scores])) - (scores[TARGET] - top)
    return chances(scores)[TARGET], loss


def slopes(x, ask, offer, give, looks, mixed):
    # Go backwards, from the guess to every weight that had a part in it.
    miss = chances(through(mixed, SAY))
    miss[TARGET] -= 1
    d_mixed = [dot(miss, SAY[k]) for k in range(SIZE)]
    pull = {j: dot(d_mixed, give[j]) for j in BACK}
    middle = sum([looks[j] * pull[j] for j in BACK])
    d_look = {j: looks[j] * (pull[j] - middle) / math.sqrt(SIZE) for j in BACK}
    d_ask = [sum([d_look[j] * offer[j][k] for j in BACK]) for k in range(SIZE)]
    d_offer = {j: [d_look[j] * a for a in ask] for j in BACK}
    d_give = {j: [looks[j] * d for d in d_mixed] for j in BACK}

    d_x = [[0.0] * SIZE for _ in LINE]
    for k in range(SIZE):
        d_x[LAST][k] += d_mixed[k] + dot(ASK[k], d_ask)
        for j in BACK:
            d_x[j][k] += dot(OFFER[k], d_offer[j]) + dot(GIVE[k], d_give[j])
    word = {w: [0.0] * SIZE for w in WORD}
    for i, w in enumerate(LINE):
        word[w] = [a + b for a, b in zip(word[w], d_x[i])]
    parts = across(x)
    return {
        "word": word,
        "place": d_x,
        "ask": [[x[LAST][k] * d for d in d_ask] for k in range(SIZE)],
        "offer": [[dot(p, d) for d in across(d_offer)] for p in parts],
        "give": [[dot(p, d) for d in across(d_give)] for p in parts],
        "say": [[mixed[k] * m for m in miss] for k in range(SIZE)],
    }


parts = read()
mixed = parts[-1]
chance, loss = result(mixed)
print("Line:", " ".join([WORDS[w] for w in LINE]))
print("Target:", WORDS[TARGET])
print("Before: chance {:.2f}%, loss {:.4f}".format(100 * chance, loss))

# Pick one weight in SAY and work out its slope in two ways.
slope = slopes(*parts)
k = ${single ? Math.floor(onlySay / V) : 'max(range(SIZE), key=lambda i: abs(slope["say"][i][TARGET]))'}
old, nudge = SAY[k][TARGET], 0.0001
SAY[k][TARGET] = old + nudge
up = result(mixed)[1]
SAY[k][TARGET] = old - nudge
down = result(mixed)[1]
SAY[k][TARGET] = old
print("One weight: SAY[{}][{}] = {:.4f}".format(k, TARGET, old))
print("  slope, worked out backwards: {:.5f}".format(slope["say"][k][TARGET]))
print("  slope, measured by nudging:  {:.5f}".format((up - down) / (2 * nudge)))

${single ? `# Only the one weight tested on the chart can move.
SAY[k][TARGET] -= RATE * slope["say"][k][TARGET]` : `# The step: every weight moves against its slope.
for name, table in (("word", WORD), ("place", PLACE), ("ask", ASK), ("offer", OFFER), ("give", GIVE), ("say", SAY)):
    for i in (table if name == "word" else range(len(table))):
        for j in range(len(table[i])):
            table[i][j] -= RATE * slope[name][i][j]`}
print("  after the step: {:.4f} - {} * {:.5f} = {:.4f}".format(old, RATE, slope["say"][k][TARGET], SAY[k][TARGET]))

chance, loss = result(read()[-1])
print("After: chance {:.2f}%, loss {:.4f}".format(100 * chance, loss))
`;
}

// The same program for the cell on the page, with as many digits as fit in there. It is null when the word list is too long, or the line:
// that Python has 1 MB, and its clearing up can throw away numbers that are still in use. Seven words always fit without it.
export function pythonCell(model, probe, rate) {
  if (encode(probe.text).length > 7) return null;
  for (const digits of [4, 3, 2]) {
    const code = pythonStep(model, probe, rate, { digits });
    if (new TextEncoder().encode(code).length <= inputLimit) return code;
  }
  return null;
}
