(function(input) {
	/** A MinHeap-based Queue. Lower-priority items are dequeued first. */
	class PriorityQueue {
		#items = [];
		constructor(items) {
			for (const [priority, item] of items) {
				this.enqueue(priority, item);
			}
		}
		get size() { return this.#items.length; }
		#swap(i, j) {
			const temp = this.#items[j];
			this.#items[j] = this.#items[i];
			this.#items[i] = temp;
		}
		enqueue(priority, item) {
			const items = this.#items;
			let i = items.length;
			items.push([priority, item]);

			while (i > 0) {
				// If the parent has a worse priority, swap
				const j = Math.floor((i - 1) / 2);
				if (items[j][0] > items[i][0]) {
					this.#swap(i, j);
					i = j;
				} else {
					break;
				}
			}
		}
		dequeue() {
			const items = this.#items;
			this.#swap(0, items.length - 1);
			const item = items.pop()[1];

			let i = 0;
			while (true) {
				// If either child has a better priority, swap with the lesser child
				let j = i * 2 + 1;
				let k = i * 2 + 2;
				const canSwapJ = j < items.length && items[j][0] < items[i][0];
				const canSwapK = k < items.length && items[k][0] < items[i][0];
				if (canSwapK && (!canSwapJ || items[k][0] < items[j][0])) {
					this.#swap(i, k);
					i = k;
				} else if (canSwapJ) {
					this.#swap(i, j);
					i = j;
				} else {
					break;
				}
			}

			return item;
		}
	}

	/**
	 * Perform an A* search
	 * @template TNode
	 * @param {{
	 *   start: TNode;
	 *   heuristic: (node: TNode) => number;
	 *   hash: (node: TNode) => string | number;
	 *   neighbors: (node: TNode) => [TNode, number][];
	 *   end: TNode;
	 * }} config
	*/
	function search (config) {
		const { start, heuristic, neighbors, hash, end } = config;
		const costs = new Map([[hash(start), 0]]);
		const queue = new PriorityQueue([[heuristic(start), start]]);
		const endHash = hash(end);
		let safety = 0;
		while (queue.size > 0) {
			safety += 1; if (safety > 1000) {
				console.log({ config, costs, queue });
				throw new Error("Looping!");
			}
			const node = queue.dequeue();
			const cost = costs.get(hash(node));
			for (const [nextNode, weight] of neighbors(node)) {
				const newCost = weight + cost;
				const newHash = hash(nextNode);
				if (newHash === endHash) {
					return newCost;
				}
				if (!(costs.get(newHash) <= newCost)) {
					costs.set(newHash, newCost);
					queue.enqueue(newCost + heuristic(nextNode), nextNode);
				}
			}
		}
	}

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
			for (const path of paths) {
				const [ start, end ] = path;
				const cost = search({
					start,
					end,
					heuristic([i, j]) { return Math.abs(end[0]) - i + Math.abs(end[1] - j) },
					hash: JSON.stringify,
					neighbors: function*([i0, j0]) {
						for (let [di, dj] of [[-1,0], [1,0], [0,-1], [0,1]]) {
							const i = i0 + di; const j = j0 + dj;
							if (i >= 0 && i <= max && j >= 0 && j <= max && grid[i][j] !== "#") {
								yield [[i, j], 1];
							}
						}
					},
				});
				if (cost !== undefined) {
					room.weights[0][JSON.stringify(path)] = cost;
					room.weights[0][JSON.stringify(path.reverse())] = cost;
					room.edges[0].push(start, end);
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
						const newKey = JSON.stringify(JSON.parse(key).map(([k, l]) => [k + miniSize * i, l + miniSize * j]));
						weights.set(newKey, weight);
					}
				}
			}
			const edges = points.filter(([i, j]) => i === 0 || j === 0 || i === size - 1 || j === size - 1);
			room.weights.push({});
			const paths = edges.flatMap((a, i) => edges.slice(i + 1).map((b) => [a, b]));
			for (const path of paths) {
				const [ start, end ] = path;
				const cost = search({
					start,
					end,
					heuristic([i, j]) { return Math.abs(end[0]) - i + Math.abs(end[1] - j) },
					neighbors: function*([i0, j0]) {
						// Step across the border between rooms
						for (const [di, dj] of [[-1,0], [1,0], [0,-1], [0,1]]) {
							const i = i0 + di; const j = j0 + dj;
							if (points.some(p => p[0] === i && p[1] === j)) {
								yield [[i, j], 1]
							}
						}
						// Skip from one edge of a room to another edge
						for (const [key, weight] of weights.entries()) {
							const [from, to] = JSON.parse(key);
							if (from[0] === i0 && from[1] === j0) {
								yield [to, weight];
							}
						}
					},
					hash: JSON.stringify,
				});
				if (cost !== undefined) {
					room.weights[level][JSON.stringify(path)] = cost;
					room.weights[level][JSON.stringify(path.reverse())] = cost;
				}
			}
			room.edges.push(
				Object.keys(room.weights[level])
					.map(k => JSON.parse(k)[0])
					.filter((x, i, a) => i === a.findIndex(y => y[0] === x[0] && y[1] === x[1]))
			);
		}
	}

	const startTime = performance.now();
	console.log(new Date(), "starting")
	const rooms = parse(input);
	setInitialCosts(rooms);
	for (let i = 0; i < 9; i += 1) {
		console.log(new Date(), "expansion " + (i+1))
		setNextCosts(rooms);
	}
	console.log(new Date(), "expanded");
	// console.dir(rooms, { depth: 5 });
	const finalSize = rooms.T.mundane.length ** 10;
	const minStepCount = Object.entries(rooms.T.weights.at(-1))
		.filter(([key, _cost]) => {
			const [start, end] = JSON.parse(key);
			return start[1] === 0 && end[1] === finalSize - 1
		})
		.map(([_key, cost]) => cost)
		.reduce((min, x) => min < x ? min : x);
	console.log(minStepCount);
	console.log(Math.round((performance.now() - startTime) / 10) / 100);
})(
	// 0.34 seconds
	require("node:fs").readFileSync("input12-test.txt", { encoding: "utf8" })
	
	// 205 seconds
	// require("node:fs").readFileSync("input12.txt", { encoding: "utf8" })
	
	// document.body.innerText.trim()
);