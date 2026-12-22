(function(input) {
	Object.defineProperties(Array.prototype, {
		max: { value: function() { return this.reduce((m, x) => m > x ? m : x, -Infinity); } },
		min: { value: function() { return this.reduce((m, x) => m < x ? m : x, Infinity); } },
		sum: { value: function() { return this.reduce((s, x) => s + x, 0); } },
		product: { value: function() { return this.reduce((p, x) => p * x, 1); } },
		toJson: { value: function() { return JSON.stringify(this); } },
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
		enqueue: { value: function (item) {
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
		}},
		dequeue: { value: function() {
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
		}},
	});

	function parse(input) {
		return Object.fromEntries(
			input.split("\n\n\n")
				.map(block => {
					const [nameStr, ...maps] = block.split("\n\n");
					const name = /^Room "(.)":$/.exec(nameStr)[1];
					const [recursive, mundane] = maps
						.map(grid => grid.split("\n")
							.map(line => line.split("")));
					return [name, { recursive, mundane }];
				})
		);
	}

	function setInitialCosts(rooms) {
		const size = rooms.T.mundane.length;
		const max = size - 1;
		for (const room of Object.values(rooms)) {
			const grid = room.mundane;
			let ends = [];
			for (let i = 0; i < size; i += 1) {
				if (grid[i][0] === ".") ends.push([i, 0]);
				if (grid[0][i] === ".") ends.push([0, i]);
				if (grid[i][size-1] === ".") ends.push([i, size-1]);
				if (grid[size-1][i] === ".") ends.push([size-1, i]);
			}
			room.weights = [{}];
			room.edges = [[]];
			const paths = ends.flatMap((a, i) => ends.slice(i+1).map((b) => [a, b]));
			nextPath: for (const path of paths) {
				const [ start, end ] = path;
				const estimate = ([i, j]) => Math.abs(end[0]) - i + Math.abs(end[1] - j);
				const costs = new Map([[start.toJson(), 0]]);
				const queue = [[estimate(start), start]];
				while (queue.length > 0) {
					const [_oldPriority, location] = queue.dequeue();
					const cost = 1 + costs.get(location.toJson());
					nextDirection: for (let [di, dj] of [[-1,0], [1,0], [0,-1], [0,1]]) {
						const newLocation = [location[0] + di, location[1] + dj]
						const [i, j] = newLocation;
						if (i >= 0 && i <= max && j >= 0 && j <= max && grid[i][j] !== "#") {
							if (i === end[0] && j === end[1]) {
								room.weights[0][path.toJson()] = cost;
								room.weights[0][path.reverse().toJson()] = cost;
								room.edges[0].push(start, end);
								continue nextPath;
							}
							const key = newLocation.toJson();
							if (costs.get(key) <= cost) {
								continue nextDirection;
							} else {
								costs.set(key, cost);
								queue.enqueue([cost + estimate(newLocation), newLocation]);
							}
						}
					}
				}
			}
			room.edges[0] = room.edges[0].filter(
				(x, i, a) => i === a.findIndex(y => y[0] === x[0] && y[1] === x[1])
			);
		}
	}

	function setNextCosts(rooms) {
		const level = rooms.T.weights.length;
		const size = rooms.T.mundane.length ** (level + 1);
		const miniSize = rooms.T.mundane.length ** (level);
		for (const room of Object.values(rooms)) {
			const grid = room.recursive;
			const points = [];
			const weights = new Map();
			for (let i = 0; i < grid.length; i += 1) {
				for (let j = 0; j < grid.length; j += 1) {
					const miniRoom = rooms[grid[i][j]];
					points.push(...miniRoom.edges[level - 1].map(
						([k, l]) => [k + miniSize * i, l + miniSize * j]
					));
					for (const [key, weight] of Object.entries(miniRoom.weights[level - 1])) {
						const newKey = JSON.parse(key).map(([k, l]) => [k + miniSize * i, l + miniSize * j]).toJson();
						weights.set(newKey, weight);
					}
				}
			}
			const edges = points.filter(([i, j]) => i === 0 || j === 0 || i === size - 1 || j === size - 1);
			// console.log({ level, size, points, weights, edges });
			room.weights.push({});
			const paths = edges.flatMap((a, i) => edges.slice(i + 1).map((b) => [a, b]));
			nextPath: for (const path of paths) {
				const [ start, end ] = path;
				const estimate = ([i, j]) => Math.abs(end[0]) - i + Math.abs(end[1] - j);
				const costs = new Map([[start.toJson(), 0]]);
				const queue = [[estimate(start), start]];
				while (queue.length > 0) {
					const [_oldPriority, location] = queue.dequeue();
					// Step from this sub-room's edge to another's, cost 1
					nextDirection: for (let [di, dj] of [[-1,0], [1,0], [0,-1], [0,1]]) {
						const cost = 1 + costs.get(location.toJson());
						const newLocation = [location[0] + di, location[1] + dj]
						const [i, j] = newLocation;
						if (points.some(([k, l]) => k === i && l === j)) {
							if (i === end[0] && j === end[1]) {
								room.weights[level][path.toJson()] = cost;
								room.weights[level][path.reverse().toJson()] = cost;
								continue nextPath;
							}
							const key = newLocation.toJson();
							if (costs.get(key) <= cost) {
								continue nextDirection;
							} else {
								costs.set(key, cost);
								queue.enqueue([cost + estimate(newLocation), newLocation]);
							}
						}
					}
					// Step from one edge to another in this sub-room, cost as indicated
					nextNode: for (const newLocation of points) {
						const cost = weights.get([location, newLocation].toJson()) + costs.get(location.toJson());
						if (!isNaN(cost)) {
							const [i, j] = newLocation;
							if (i === end[0] && j === end[1]) {
								room.weights[level][path.toJson()] = cost;
								room.weights[level][path.reverse().toJson()] = cost;
								continue nextPath;
							}
							const key = newLocation.toJson();
							if (costs.get(key) <= cost) {
								continue nextNode;
							}
							costs.set(key, cost);
							queue.enqueue([cost + estimate(newLocation), newLocation]);
						}
					}
				}
			}
			room.edges.push(
				Object.keys(room.weights[level])
					.map(k => JSON.parse(k)[0])
					.filter((x, i, a) => i === a.findIndex(y => y[0] === x[0] && y[1] === x[1]))
			);
		}
	}

	function stripMaps(rooms) {
		const clone = structuredClone(rooms);
		for (let obj of Object.values(clone)) {
			delete obj.recursive;
			delete obj.mundane;
		}
		return clone;
	}

	console.log(new Date(), "starting")
	const rooms = parse(input);
	setInitialCosts(rooms);
	for (let i = 0; i < 9; i += 1) {
		console.log(new Date(), "expansion " + (i+1))
		setNextCosts(rooms);
	}
	console.log(new Date(), "expanded");
	console.log(
		Object.entries(rooms.T.weights.at(-1))
			.filter(([key, _cost]) => JSON.parse(key)[0][1] === 0 || JSON.parse(key)[1][0] === rooms.T.mundane.length ** 9 - 1)
			.map(([_key, cost]) => cost)
			.min()
	)
	// console.dir(stripMaps(rooms), { depth: 4 });
})(
	// require("node:fs").readFileSync("input12-test.txt", { encoding: "utf8" })
	require("node:fs").readFileSync("input12.txt", { encoding: "utf8" })
	// document.body.innerText.trim()
);