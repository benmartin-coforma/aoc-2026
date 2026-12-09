(function (input) {
	/** Given a cell in the grid, which symbols could be placed there?
	 *
	 * If there are no valid options, returns an empty array
	 */
	function possibleSymbols(grid, i, j) {
		const disallowed = [];
		if (i === 0 || ["#", "-", "L", "J"].includes(grid[i-1][j])) {
			disallowed.push("|", "L", "J"); // Can't go up
		}
		if (i > 0 && ["|", "F", "7"].includes(grid[i-1][j])) {
			disallowed.push("-", "F", "7"); // Must go up
		}
		if (j === 0 || ["#", "|", "7", "J"].includes(grid[i][j-1])) {
			disallowed.push("-", "7", "J"); // Can't go left
		}
		if (j > 0 && ["-", "F", "L"].includes(grid[i][j-1])) {
			disallowed.push("|", "F", "L"); // Must go left
		}
		if (i === grid.length - 1 || ["#", "-", "F", "7"].includes(grid[i+1][j])) {
			disallowed.push("|", "F", "7"); // Can't go down
		}
		if (i < grid.length - 1 && ["|", "L", "J"].includes(grid[i+1][j])) {
			disallowed.push("-", "L", "J"); // Must go down
		}
		if (j === grid[i].length - 1 || ["#", "|", "F", "L"].includes(grid[i][j+1])) {
			disallowed.push("-", "F", "L"); // Can't go right
		}
		if (j < grid[i].length - 1 && ["-", "7", "J"].includes(grid[i][j+1])) {
			disallowed.push("|", "7", "J"); // Must go right
		}

		const possibilities = ["|", "-", "F", "7", "L", "J"];
		return possibilities.filter(symbol => !disallowed.includes(symbol));
	}

	/** Modify the given grid, filling in all cells that can be analyzed locally.
	 *
	 * This includes deductions like "the top-left corner must be F"
	 * and "between two dashes, we must place another dash".
	 */
	function makeSimpleDeductionsInPlace (grid) {
		let makingProgress = true;
		while (makingProgress) {
			makingProgress = false;

			for (let i = 0; i < grid.length; i += 1) {
				for (let j = 0; j < grid[i].length; j += 1) {
					const symbol = grid[i][j]
					if (symbol !== ".") {
						continue;
					}
					const possibilities = possibleSymbols(grid, i, j);
					if (possibilities.length === 1) {
						grid[i][j] = possibilities[0];
						makingProgress = true;
					}
				}
			}
		}
	}

	/** The coordinates of the "next" cell which needs a path symbol.
	 *
	 * The order is arbitrary; the solution algorithm would work just as well
	 * if we selected a random unfilled cell.
	 */
	function nextUnfilledCell(grid) {
		for (let i = 0; i < grid.length; i += 1) {
			for (let j = 0; j < grid[i].length; j += 1) {
				if (grid[i][j] === ".") {
					return [i, j];
				}
			}
		}
	}

	/** Are there any empty cells we can't put a valid path symbol into? */
	function hasUnfillableCell(grid) {
		return grid.some((row, i) => row.some((x, j) =>
			i === "." && possibleSymbols(grid, i, j).length === 0
		));
	}

	/** Are there any loops (which don't occupy the entire grid)? */
	function hasInvalidLoop(inputGrid) {
		// This function destructively modifies the grid in place, so make a copy.
		const grid = structuredClone(inputGrid);
		for (let i = 0; i < grid.length; i += 1) {
			for (let j = 0; j < grid.length; j += 1) {
				const symbol = grid[i][j];
				if (symbol === "." || symbol === "#") {
					continue;
				}

				let dir;
				if (symbol === "F" || symbol === "L" || symbol === "-") {
					dir = ">"
				} else if (symbol === "7" || symbol === "J") {
					dir = "<"
				} else {
					dir = "v";
				}

				const path = [];
				const isLoop = followPath(i, j, dir, path);
				if (isLoop) {
					// A valid loop includes every (non-obstacle) cell in the grid.
					const expectedLength = grid.flat().filter(c => c !== "#").length;
					return path.length < expectedLength;
				}
				for (let [ii, jj] of path) {
					// Wipe the grid cells behind us.
					// This prevents re-walking the path from a different entry point.
					grid[ii][jj] = ".";
				}
			}
		}

		/** Step along the path, recording visited cells into the `path` array. */
		function followPath (startI, startJ, dir, path) {
			path.push([startI, startJ]);
			let [i, j] = [startI, startJ];
			let safety = 0;
			while (true) {
				safety += 1;
				if (safety > grid.length * grid[0].length) {
					throw new Error("loop in followpath");
				}
				switch(dir) {
					case "^": i -= 1; break;
					case ">": j += 1; break;
					case "v": i += 1; break;
					case "<": j -= 1; break;
				}
				path.push([i, j]);
				if (i === startI && j === startJ) {
					return true;
				}
				const symbol = grid[i][j];
				if (symbol === ".") {
					return false;
				}
				switch (dir + symbol) {
					case "^|": dir = "^"; break;
					case "^7": dir = "<"; break;
					case "^F": dir = ">"; break;

					case ">-": dir = ">"; break;
					case ">7": dir = "v"; break;
					case ">J": dir = "^"; break;

					case "v|": dir = "v"; break;
					case "vJ": dir = "<"; break;
					case "vL": dir = ">"; break;

					case "<-": dir = "<"; break;
					case "<L": dir = "^"; break;
					case "<F": dir = "v"; break;
				}
			}
		}
	}

	function hasProblems(grid) {
		return hasUnfillableCell(grid) || hasInvalidLoop(grid);
	}

	function solve(grid) {
		return iterateSolutions(grid).next().value;

		// Recursive generator function.
		// The stack depth is the number of guesses we've made so far.
		// If the input is valid, this will yield exactly one result.
		function * iterateSolutions (grid) {
			const nextCell = nextUnfilledCell(grid);
			if (!nextCell) {
				// The whole grid is filled, so it must be solved
				yield grid;
				return;
			}
			const [i, j] = nextCell;
			for (let symbol of possibleSymbols(grid, i, j)) {
				// Since this is a guess, make a copy
				const newGrid = structuredClone(grid);
				newGrid[i][j] = symbol;
				makeSimpleDeductionsInPlace(newGrid);
				if (!hasProblems(newGrid)) {
					yield* iterateSolutions(newGrid);
				}
			}
		}
	}

	function computePrintCost(grid) {
		const baseCosts = { "|": 2, "-": 3, "F": 5, "7": 7, "L": 11, "J": 13 };
		return grid
			.flatMap((row, i) => row
				.map((symbol,j) => (1 + i + 1000 * j) * (baseCosts[symbol] ?? 0)))
			.reduce((sum, x) => sum + x);
	}

	const initialGrid = input.split("\n").map(line => [...line]);
	makeSimpleDeductionsInPlace(initialGrid);
	const fullySolvedGrid = solve(initialGrid);
	return {
		partOne: computePrintCost(initialGrid),
		partTwo: computePrintCost(fullySolvedGrid),
	};
})(document.body.innerText.trim())
