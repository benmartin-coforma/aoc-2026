(function(input) {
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
	
	function makeDirectPlacements(MAP, instructions) {
    for (let i = instructions.length - 1; i >= 0; i -= 1) {
			const { type, a, location } = instructions[i];
      if (type === "direct") {
        MAP[a] = location;
        instructions.splice(i, 1);
      }
    }
  }

  function makeSimpleDeductions(MAP, instructions) {
    let instructionCount = instructions.length;
    while (instructionCount > 0) {
      for (let i = instructions.length - 1; i >= 0; i -= 1) {
        const { type, a, b, c, offset } = instructions[i];
        if (type === "offset") {
          if (!MAP[a] && MAP[b]) {
            MAP[a] = [MAP[b][0] + offset[0], MAP[b][1] + offset[1]];
            instructions.splice(i, 1);
          } else if (MAP[a] && !MAP[b]) {
            MAP[b] = [MAP[a][0] - offset[0], MAP[a][1] - offset[1]];
            instructions.splice(i, 1);
          }
        } else {
          if (!MAP[a] && MAP[b] && MAP[c]) {
            MAP[a] = [
              (MAP[b][0] + MAP[c][0])/2,
              (MAP[b][1] + MAP[c][1])/2,
            ];
            instructions.splice(i, 1);
          } else if (MAP[a] && !MAP[b] && MAP[c]) {
            MAP[b] = [
              2 * MAP[a][0] - MAP[c][0],
              2 * MAP[a][1] - MAP[c][1],
            ];
            instructions.splice(i, 1);
          } else if (MAP[a] && MAP[b] && !MAP[c]) {
            MAP[c] = [
              2 * MAP[a][0] - MAP[b][0],
              2 * MAP[a][1] - MAP[b][1],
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
  
  function solveUsingAssumptions(MAP, instructions) {
    let unknownLocations;
    findNextAssumption: while (true) {
      const unknowns = instructions.flatMap(
        ({ a, b, c }) => [a, b, c].filter(id => !!id && !MAP[id])
      );
      for (let unknown of unknowns) {
        const tempMap1 = { ...MAP, [unknown]: [3000, 4000] };
        const tempInstructions1 = [...instructions];
        makeSimpleDeductions(tempMap1, tempInstructions1);

        const tempMap2 = { ...MAP, [unknown]: [5000, 6000] };
        const tempInstructions2 = [...instructions];
        makeSimpleDeductions(tempMap2, tempInstructions2);
        
        const sharedNewLocations = Object.entries(tempMap1)
        	.filter(([id, loc]) => !(id in MAP))
					.filter(([id, loc]) => tempMap2[id][0] === loc[0] && tempMap2[id][1] === loc[1]);
        
        if (sharedNewLocations.length > 0) {
          for (let [id, loc] of sharedNewLocations) {
            MAP[id] = loc;
          }
          // WARNING: I'm not certain if this is OK to do.
          // But I'm like 95% sure, given the nature of the puzzle.
          for (let i = instructions.length - 1; i >= 0; i -= 1) {
            if (tempInstructions1.indexOf(instructions[i]) === -1) {
              instructions.splice(i, 1);
            }
          }
          continue findNextAssumption;
        }
      }
      break;
    }
  }
  
  let MAP = {};
	let instructions = parseInput(input);
  makeDirectPlacements(MAP, instructions);
  makeSimpleDeductions(MAP, instructions);
  solveUsingAssumptions(MAP, instructions);
  
	return {
		partOne: MAP.SHOVEL?.join(","),
		partTwo: MAP.X?.join(","),
	}
})(document.body.innerText.trim())
