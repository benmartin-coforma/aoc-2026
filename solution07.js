(function(input) {
  const MAP = {}; // Record<string, [number, number]>
	const instructions = (function parseInput() {
		return input.split("\n").map((line, id) => {
      let match;
      if (match = /^(\w+) is at (\d+),(\d+)$/.exec(line)) {
				return {
          id,
          type: "direct",
          a: match[1],
          location: [Number(match[2]), Number(match[3])],
        };
      } else if (match = /^(\w+) is (.\d+),(.\d+) from (\w+)$/.exec(line)) {
         return {
          id,
					type: "offset",
          a: match[1],
          b: match[4],
          offset: [Number(match[2]), Number(match[3])]
        };
      } else if (match = /^(\w+) is between (\w+) and (\w+)$/.exec(line)) {
				return {
          id,
          type: "between",
          a: match[1],
          b: match[2],
          c: match[3],
        };
      } else {
        throw new Error("Could not parse line " + line);
      }
    });
	})();
	
	makeDirectPlacements();
	function makeDirectPlacements() {
    for (let i = instructions.length - 1; i >= 0; i -= 1) {
			const { type, a, location } = instructions[i];
      if (type === "direct") {
        MAP[a] = location;
        instructions.splice(i, 1);
      }
    }
  }

  makeSimpleDeductions();
  function makeSimpleDeductions() {
    let instructionCount = instructions.length;
    while (instructionCount > 0) {
      for (let i = instructions.length - 1; i >= 0; i -= 1) {
        const { type, a, b, c, offset } = instructions[i];
        if (type === "offset") {
          if (!MAP[a] && MAP[b]) {
            MAP[a] = [MAP[b][0] + offset[0], MAP[b][1] + offset[1]];
            instructions.splice(i, 1);
          } else if (MAP[a] && !MAP[b]) {
            MAP[b] = [MAP[a][0] + offset[0], MAP[a][1] + offset[1]];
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

	return {
		partOne: MAP.SHOVEL?.join(","),
		partTwo: "TODO",
	}
})(document.body.innerText.trim())
