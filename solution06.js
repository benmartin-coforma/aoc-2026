(function(input) {
	// Parse input
	function parseInput(input) {
		const cxns = {};
		for (let line of input.split("\n")) {
			const [id, ...neighbors] = line.split(/\D/).map(Number);
			cxns[id] = [...(cxns[id] ?? []), ...neighbors];
			for (let nId of neighbors) {
				cxns[nId] = [...(cxns[nId] ?? []), id];
			}
		}
		return cxns;
	}
	
	function buildGrid(cxns, size) {
		const grid = [...new Array(size)].map(() => [...new Array(size)]);

		// Arbitrarily populate the three values in the top-left corner
		const anchor = Object.entries(cxns).find(([_, ns]) => ns.length === 2);
		grid[0][0] = Number(anchor[0]);
		grid[1][0] = anchor[1][0];
		grid[0][1] = anchor[1][1];

		// Populate top row
		for (let j = 2; j < size; j += 1) {
			grid[0][j] = cxns[grid[0][j-1]]
				.find(id => id !== grid[0][j-2] && cxns[id].length < 4);
		}
		
		// Populate left edge
		for (let i = 2; i < size; i += 1) {
			grid[i][0] = cxns[grid[i-1][0]]
				.find(id => id !== grid[i-2][0] && cxns[id].length < 4);
		}
		
		// Populate the rest of the grid
		for (let i = 1; i < size; i += 1) {
			for (let j = 1; j < size; j += 1) {
				grid[i][j] = cxns[grid[i-1][j]]
					.find(id => id !== grid[i-1][j-1] && cxns[grid[i][j-1]].includes(id))
			}
		}
		return grid;
	}

	// All possible reflections and rotations of the grid.
	// One of these will be correct, although it may still need an offset
	function getTransformations(grid) {
		function rotate (g) {
			return [...new Array(size)]
				.map((_, i) => [...new Array(size)]
						.map((_, j) => g[j][size-i]));
		}

		return [
			grid,
			rotate(grid),
			rotate(rotate(grid)),
			rotate(rotate(rotate(grid))),
			grid.reverse(),
			rotate(grid.reverse()),
			rotate(rotate(grid.reverse())),
			rotate(rotate(rotate(grid.reverse()))),
		];
	}

	function findValue(grid, value) {
		for (let i = 0; i < size; i += 1) {
			for (let j = 0; j < size; j += 1) {
				if (grid[i][j] === value) {
					return [i, j];
				}
			}
		}
	}
	
	function determine2026Coordinates(grid) {
		for (let g of getTransformations(grid)) {
			// The light with ID 1 goes at coordinates 47,30.
			// Use this to find the offset.
			const coords1 = findValue(g, 1);
			const di = 47 - coords1[0];
			const dj = 30 - coords1[1];
			// The light with ID 2 goes at coordinates 29,59.
			// The light with ID 3 goes at coordinates 56,35.
			// If this is the correct transformation, both will line up.
			const coords2 = findValue(g, 2);
			if (coords2[0] + di !== 29 || coords2[1] + dj !== 59) {
				continue;
			}
			const coords3 = findValue(g, 3);
			if (coords3[0] + di !== 56 || coords3[1] + dj !== 35) {
				continue;
			}
			const coords2026 = findValue(g, 2026);
			coords2026[0] += di;
			coords2026[1] += dj;
			return coords2026;
		}
	}

	const cxns = parseInput(input);
	const size = Math.sqrt(Object.keys(cxns).length);
	const grid = buildGrid(cxns, size);
	const centerId = grid[(size-1)/2][(size-1)/2];
	const coords2026 = determine2026Coordinates(grid)
	
	return {
		partOne: centerId,
		partTwo: coords2026.join(","),
	}
})(document.body.innerText.trim())
