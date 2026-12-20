(function(input) {
	/** Convert input text to instruction objects */
	function parseInput(input) {
		return input.split("\n").map((line, id) => {
			let match;
			if (match = /^(\w+) is at (\d+),(\d+)$/.exec(line)) {
				return {
					type: "direct",
					a: match[1],
					location: [Number(match[2]), Number(match[3])],
				};
			} else if (match = /^(\w+) is (.\d+),(.\d+) from (\w+)$/.exec(line)) {
				return {
					type: "offset",
					a: match[1],
					b: match[4],
					offset: [Number(match[2]), Number(match[3])]
				};
			} else if (match = /^(\w+) is between (\w+) and (\w+)$/.exec(line)) {
				return {
					type: "between",
					a: match[1],
					b: match[2],
					c: match[3],
				};
			}
		});
	}

	/**
	 * Consume all "A is at X,Y" instructions, placing them on the map.
	 * The map and instruction list are modified in-place.
	 */
	function makeDirectPlacements(map, instructions) {
		for (let i = instructions.length - 1; i >= 0; i -= 1) {
			const { type, a, location } = instructions[i];
			if (type === "direct") {
				map[a] = location;
				instructions.splice(i, 1);
			}
		}
	}

	/** 
	 * Consume all "A is X,Y from B" and "A is between B and C" instructions
	 * which can be definitely placed on the map.
	 * The map and instruction list are modified in-place.
	 */
	function makeSimpleDeductions(map, instructions) {
		let instructionCount = instructions.length;
		while (instructionCount > 0) {
			for (let i = instructions.length - 1; i >= 0; i -= 1) {
				const { type, a, b, c, offset } = instructions[i];
				if (type === "offset") {
					if (!map[a] && map[b]) {
						map[a] = [map[b][0] + offset[0], map[b][1] + offset[1]];
						instructions.splice(i, 1);
					} else if (map[a] && !map[b]) {
						map[b] = [map[a][0] - offset[0], map[a][1] - offset[1]];
						instructions.splice(i, 1);
					}
				} else {
					if (!map[a] && map[b] && map[c]) {
						map[a] = [
							(map[b][0] + map[c][0])/2,
							(map[b][1] + map[c][1])/2,
						];
						instructions.splice(i, 1);
					} else if (map[a] && !map[b] && map[c]) {
						map[b] = [
							2 * map[a][0] - map[c][0],
							2 * map[a][1] - map[c][1],
						];
						instructions.splice(i, 1);
					} else if (map[a] && map[b] && !map[c]) {
						map[c] = [
							2 * map[a][0] - map[b][0],
							2 * map[a][1] - map[b][1],
						];
						instructions.splice(i, 1);
					}
				}
			}
			if (instructions.length === instructionCount) {
				break;
			}
			instructionCount = instructions.length;
		}
	}

	/** 
	 * Consume instructions which, taken together, can place a point on the map.
	 *
	 * There are many ways instructions can combine. For example, suppose:
	 * - A is at 0,0
	 * - A is between B and C
	 * - D is +10,+10 from B
	 * - E is +10,+10 from C
	 * - F is between D and E
	 * These points form a parallellogram. We can't say where B, C, D, or E are,
	 * but taking all 5 instructions together, we know that F is at 10,10.
	 *
	 * I chose to write "make assumptions" code over "find parallelograms" code.
	 * We start with this map: { A:0,0 }
	 * If we arbitrarily assume B is at 30,40, then we can derive this map:
	 * { A:0,0; B:30,40; C:-30,-40; D:40,50; E:-20,-30; F:10,10 }
	 * And if we arbitrarily move B to 50,60, we can derive this map:
	 * { A:0,0; B:50,60; C:-50,-60; D:60,70; E:-40,-50; F:10,10 }
	 * Since F has the same location in both maps, regardless of B's location,
	 * we discard the assumptive maps and move forward with { A:0,0; F:10,10 }
	 *
	 * The map and instruction list are modified in-place.
	 */
	function solveUsingAssumptions(map, instructions) {
		let working = true;
		while (working) {
			working = false;
			const unknowns = instructions.flatMap(
				({ a, b, c }) => [a, b, c].filter(id => !!id && !map[id])
			);
			for (let unknown of unknowns) {
				if (unknown in map) {
					continue;
				}

				const tempMap1 = { ...map, [unknown]: [3000, 4000] };
				const tempInstructions1 = [...instructions];
				makeSimpleDeductions(tempMap1, tempInstructions1);

				const tempMap2 = { ...map, [unknown]: [5000, 6000] };
				const tempInstructions2 = [...instructions];
				makeSimpleDeductions(tempMap2, tempInstructions2);

				const sharedNewLocations = Object.entries(tempMap1)
					.filter(([id, loc]) =>
						!(id in map) &&
						tempMap2[id][0] === loc[0] &&
						tempMap2[id][1] === loc[1]
					);

				if (sharedNewLocations.length > 0) {
					for (let [id, loc] of sharedNewLocations) {
						map[id] = loc;
					}
					// Previously-fruitless unknowns are worth retrying now
					working = true;
					// Instructions used to make this deduction are probably useless now
					for (let i = instructions.length - 1; i >= 0; i -= 1) {
						if (tempInstructions1.indexOf(instructions[i]) === -1) {
							instructions.splice(i, 1);
						}
					}
				}
			}
		}
	}

	let map = {};
	let instructions = parseInput(input);
	makeDirectPlacements(map, instructions);
	makeSimpleDeductions(map, instructions);
	solveUsingAssumptions(map, instructions);

	return {
		partOne: map.SHOVEL?.join(","),
		partTwo: map.X?.join(","),
	};
})(document.body.innerText.trim())
