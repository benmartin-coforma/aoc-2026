(function(input) {
	Object.defineProperties(Array.prototype, {
		max: {
			configurable: true,
			value: function() { return this.reduce((m, x) => m > x ? m : x, -Infinity); }
		},
		sum: {
			configurable: true,
			value: function() { return this.reduce((s, x) => s + x, 0); }
		},
		product: {
			configurable: true,
			value: function() { return this.reduce((p, x) => p * x, 1); }
		},
		toJson: {
			configurable: true,
			value: function() { return JSON.stringify(this); }
		},
		/**
		 * The enqueue and dequeue operations let us treat any array as a min heap.
		 * We expect each element of the array to itself be an array,
		 * with it first element indicating priority.
		 * @example
		 * const queue = [];
		 * queue.enqueue([2, "B"]);
		 * queue.enqueue([1, "A"]);
		 * queue.enqueue([3, "C"]);
		 * console.log(queue.dequeue()[1]); // A
		 * console.log(queue.dequeue()[1]); // B
		 * console.log(queue.dequeue()[1]); // C
		 */
		enqueue: {
			configurable: true,
			value: function (item) {
				let i = this.length;
				this.push(item);

				while (i > 0) {
					// If the parent has a worse priority, swap
					const j = Math.floor((i - 1)/2);
					if (this[j][0] > this[i][0]) {
						const temp = this[j]; this[j] = this[i]; this[i] = temp;
						i = j;
					} else {
						break;
					}
				}
			}
		},
		dequeue: {
			configurable: true,
			value: function() {
				const value = this[0];

				this[0] = this[this.length - 1];
				this.length -= 1;
				let i = 0;
				while (true) {
					// If either child has a better priority, swap with the lesser child
					let j = i * 2 + 1;
					let k = i * 2 + 2;
					const canSwapJ = j < this.length && this[j][0] < this[i][0];
					const canSwapK = k < this.length && this[k][0] < this[i][0];
					if (canSwapK && (!canSwapJ || this[k][0] < this[j][0])) {
						const temp = this[k]; this[k] = this[i]; this[i] = temp;
						i = k;
					} else if (canSwapJ) {
						const temp = this[j]; this[j] = this[i]; this[i] = temp;
						i = j;
					} else {
						break;
					}
				}

				return value;
			}
		}
	});

	function sumIndividualSolutionCosts(grid) {
		const distances = getShelterDistances(grid);
		return findRobots(grid).map(([i, j]) => distances[i][j]).sum();
	}

	function combinedSolutionCost(grid) {
		const distances = getShelterDistances(grid);
		
		// About how many instructions will it take to get the robots
		// from these locations to their shelters?
		const estimatedDistance = function(bots) {
			return bots.map(([i, j]) => distances[i][j]).sum() / bots.length;
		}
		const initialRobots = findRobots(grid);

		// How many instructions did it take to get the robots to these locations?
		const costs = new Map([[initialRobots.toJson(), 0]]);

		// Queue prioritized by cost so far + estimated remaining
		const queue = [[estimatedDistance(initialRobots), initialRobots]];

		// The solution space (every possible combination of robot locations)
		// is enormous, so we perform an A* search.
		while (queue.length > 0) {
			const [_, robots] = queue.dequeue();
			const newCost = 1 + costs.get(robots.toJson());
			for (let [di, dj] of [[1,0], [0,1], [-1,0], [0,-1]]) {
				const newRobots = structuredClone(robots);
				for (let loc of newRobots) {
					const [i, j] = [loc[0] + di, loc[1] + dj];
					if (grid[i][j] !== "#") {
						loc[0] = i;
						loc[1] = j;
					}
				}
				const knownCost = costs.get(newRobots.toJson());
				if (knownCost <= newCost) { continue; }
				const newEstimate = estimatedDistance(newRobots);
				if (newEstimate === 0) {
					return newCost;
				}
				costs.set(newRobots.toJson(), newCost);
				queue.enqueue([newCost + newEstimate, newRobots]);
			}
		}
	}
	
	/** Create a map of how far each grid cell is from the nearest shelter */
	function getShelterDistances(grid) {
		const distances = [...new Array(grid.length)]
			.map(() => [...new Array(grid[0].length)]
				.map(() => Infinity));

		// We want a complete map, so we do a complete breadth-first exploration,
		// starting from each shelter location.
		for (const [initialI, initialJ] of findShelters(grid)) {
			distances[initialI][initialJ] = 0;
			const queue = [[initialI, initialJ]];
			while (queue.length > 0) {
				const [i, j] = queue.shift();
				const newDistance = 1 + distances[i][j];
				for (let [di, dj] of [[1,0], [0,1], [-1,0], [0,-1]]) {
					const [newI, newJ] = [i + di, j + dj];
					if (grid[i][j] !== "#" && distances[newI][newJ] > newDistance) {
						distances[newI][newJ] = newDistance;
						queue.push([newI, newJ]);
					}
				}
			}
		}
		return distances;
	}

	function findRobots(grid) { return findLocations(grid, "@"); }
	function findShelters(grid) { return findLocations(grid, "S"); }
	function findLocations(grid, char) {
		let locations = [];
		for (let i = 0; i < grid.length; i += 1) {
			for (let j = 0; j < grid[i].length; j += 1) {
				if (grid[i][j] === char) {
					locations.push([i, j]);
				}
			}
		}
		return locations;
	}

	const regions = input.split("\n\n")
		.map(block => block.split("\n")
			.map(line => line.split("")));

	return {
		partOne: regions.map(sumIndividualSolutionCosts).product(),
		partTwo: regions.map(combinedSolutionCost).product(),
	};
})(document.body.innerText.trim())
