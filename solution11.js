(function(input) {
	/* Six instruction formats:
	 *   acc = acc + x
	 *   acc = acc + x if acc < y
	 *   acc = acc + x if acc > y
	 *   acc = x - acc
	 *   acc = x - acc if acc < y
	 *   acc = x - acc if acc > y
	 */
	/*
	 * type Program = Instruction[];
	 * type Instruction = 
	 *   | { add: true, sub: false, x: number, comp?: "<" | "<", y?: Number }
	 *   | { add: false, sub: true, x: number, comp?: "<" | "<", y?: Number }
	 * type Range = {
	 *   count: number; // How many inputs can output each member of this range
	 *   min: number;   // The left end of this range (inclusive)
	 *   max: number;   // The right end of this range (inclusive)
	 * }
	 */
	const pattern = /^acc = ((?<add>acc \+ (?<x>-?\d+))|(?<sub>(?<x>-?\d+) - acc))( if acc (?<comp>[<>]) (?<y>\-?\d+))?$/mg;
	const program = [...input.matchAll(pattern)].map(match => {
		const { add, sub, comp, x, y } = match.groups;
		return { add: !!add, sub: !!sub, comp, x: Number(x), y: Number(y) };
	});

	/** Run the program forward for a single input number */
	function executeProgram(initialValue) {
		let acc = initialValue;
		for (let { add, sub, comp, x, y } of program) {
			if (comp === "<" && acc >= y) continue;
			if (comp === ">" && acc <= y) continue;
			if (add) acc = acc + x;
			if (sub) acc = x - acc;
		}
		return acc;
	}

	/**
	 * How many input numbers could result in the given output number?
	 *
	 * The obvious approach is to run the program backwards from the output,
	 * deriving all of the valid inputs and counting them.
	 * But the final count can easily be too large for this to be feasible.
	 *
	 * We instead run the program forward, on ranges rather than single numbers.
	 * This keeps information we need (the number of ways to reach a value),
	 * and discards information we don't (which specific inputs yield a value).
	 */
	function countInputsToGet(finalValue) {
		// The initial range is all integers
		let ranges = [{ count: 1, min: -Infinity, max: Infinity }];

		for (let instruction of program) {
			const newRanges = [];
			for (let range of ranges) {
				const { affected, unaffected } = determineSplit(instruction, range);
				if (affected) {
					newRanges.push(applyInstruction(instruction, affected));
				}
				if (unaffected) {
					newRanges.push(unaffected);
				}
			}
			ranges = mergeOverlapping(newRanges);
		}

		// Since ranges do not overlap, only one range contains the output.
		return ranges.find(r => r.min <= finalValue && finalValue <= r.max).count;
	}

	/**
	 * Find the portion of the range that this instruction applies to, if any.
	 * @returns {{ affected?: Range, unaffected?: Range }}
	 * @example
	 * // "acc = acc + 10 if acc < 5"
	 * const inst = { comp: "<", y: 5 }
	 * const range = { min: 1, max: 9, count: 3 }
	 * determinEffect(inst, range);
	 * // {
	 * //    affected: { min: 1, max: 4, count: 3 }
	 * //    unaffected: { min: 5, max: 9, count: 3 }
	 * // }
	 */
	function determineSplit(instruction, range) {
		const { comp, y } = instruction;
		const { count, min, max } = range;
		if (!comp || (comp === "<" && max < y) || comp === ">" && min > y ) {
			return {
				// Entire range moves
				affected: range,
			};
		} else if ((comp === "<" && min >= y) || (comp === ">" && max <= y)) {
			return {
				// Entire range stays
				unaffected: range,
			}
		} else if (comp === "<") {
			return {
				affected: { count, min, max: y - 1 },
				unaffected: { count, min: y, max },
			}
		} else if (comp === ">") {
			return {
				affected: { count, min: y + 1, max },
				unaffected: { count, min, max: y },
			}
		} else {
			throw new Error("Could not determine split");
		}		
	}

	/**
	 * Execute this instruction against this range.
	 * @example
	 * // "acc = 10 - acc"
	 * const inst = { sub: true, x: 10 };
	 * const range = { min: 1, max: 3, count: 22 };
	 * applyInstruction(inst, range);
	 * // { min: 7, max: 9, count: 22 }
	 */
	function applyInstruction(instruction, range) {
		const { add, sub, x } = instruction;
		const { count, min, max } = range;
		if (add) {
			return { count, min: min + x, max: max + x };
		} else if (sub) {
			return { count, min: x - max, max: x - min };
		} else {
			throw new Error("Could not apply instruction to range");
		}
	}

	/**
	 * Refine the given list of ranges to ensure none overlap.
	 * Overlapping portions of input ranges are split off, combining counts.
	 *
	 * Note that this can also _reduce_ the number of ranges under consideration,
	 * if several ranges have endpoints in common.
	 * In fact, this is crucial to our overall algorithm's performance.
	 * @param {Range[]} inputs 
	 * @returns {Range[]}
	 * @example
	 * const inputs = [
	 *   { min: 1, max: 6, count: 3 },
	 *   { min: 3, max: 9, count: 4 },
	 * ];
	 * mergeOverlapping(inputs);
	 * // [
	 * //   { min: 1, max: 2, count: 3 },
	 * //   { min: 3, max: 6, count: 7 },
	 * //   { min: 7, max: 9, count: 4 },
	 * // ]
	 */
	function mergeOverlapping(inputs) {
		function getNextRange() {
			// We sort every time we draw, because the merge algorithm
			// sometimes defers ranges by pushing them back into the input.
			return inputs.sort((a, b) => a.min - b.min || a.max - b.max).shift();
		}
		
		// Accumulator. The range with the smallest min, which may overlap another.
		let prev = getNextRange();
		const outputs = [];
		while (inputs.length > 0) {
			let next = getNextRange();
			if (prev.max < next.min) {
				// Case 1: No overlap. We are done with this prev.
				outputs.push(prev);
				prev = next;
				continue;
			}

			if (prev.min < next.min) {
				// Case 2: We are done with the left end of the prev
				outputs.push({ count: prev.count, min: prev.min, max: next.min - 1 });
				prev = { count: prev.count, min: next.min, max: prev.max };
				// Do NOT continue; we consider overlap below
			}
			// At this point, prev and next definitely have the same min.

			if (prev.max < next.max) {
				// Case 3a: Defer a portion of the next range
				inputs.push({ count: next.count, min: prev.max + 1, max: next.max });
				prev.count += next.count;
			} else if (prev.max === next.max) {
				// Case 3b: Absorb the next range cleanly
				prev.count += next.count;
			} else if (prev.max > next.max) {
				// Case 3c: Defer a portion of the prev range
				inputs.push({ count: prev.count, min: next.max + 1, max: prev.max });
				prev.count += next.count;
				prev.max = next.max;
			}
		}
		outputs.push(prev);
		return outputs;
	}

	return {
		partOne: executeProgram(2026),
		partTwo: countInputsToGet(2026),
	}
})(document.body.innerText.trim())