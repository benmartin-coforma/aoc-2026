(function(input) {
	/** A MinHeap-based Queue. Lower-priority items are dequeued first. */
	class PriorityQueue extends Array {
		constructor(items) {
			super();
			for (const [priority, item] of items) {
				this.enqueue(priority, item);
			}
		}
		swap(i, j) {
			const temp = this[j];
			this[j] = this[i];
			this[i] = temp;
		}
		enqueue(priority, item) {
			let i = this.length;
			this.push([priority, item]);

			while (i > 0) {
				// If the parent has a worse priority, swap
				const j = Math.floor((i - 1) / 2);
				if (this[j][0] > this[i][0]) {
					this.swap(i, j);
					i = j;
				} else {
					break;
				}
			}
		}
		dequeue() {
			this.swap(0, this.length - 1);
			const item = this.pop()[1];

			let i = 0;
			while (true) {
				// If either child has a better priority, swap with the lesser child
				let j = i * 2 + 1;
				let k = i * 2 + 2;
				const canSwapJ = j < this.length && this[j][0] < this[i][0];
				const canSwapK = k < this.length && this[k][0] < this[i][0];
				if (canSwapK && (!canSwapJ || this[k][0] < this[j][0])) {
					this.swap(i, k);
					i = k;
				} else if (canSwapJ) {
					this.swap(i, j);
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
	 *   end: TNode;
	 *   heuristic: (node: TNode) => number;
	 *   hash: (node: TNode) => string | number;
	 *   neighbors: (node: TNode) => [TNode, number][];
	 * }} config
	 * @returns {number | undefined}
	 */
	function search (config) {
		const { start, end , heuristic, neighbors, hash } = config;
		const costs = new Map([[hash(start), 0]]);
		const queue = new PriorityQueue([[heuristic(start), start]]);
		const endHash = hash(end);
		while (queue.length > 0) {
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

	/** Convert the input into Room objects */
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

	/** Analyze the mundane rooms, reducing them to a set of 0-6 connections */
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

	/**
	 * Expand each room.
	 *
	 * This means taking the previous set of edges and costs,
	 * and appending new edges and new costs based on the recursive schematic.
	 */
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
			let neighborMap = new Map();
			for (const a of points) {
				const neighbors = [];
				neighborMap.set(JSON.stringify(a), neighbors);
				for (const b of points) {
					if (a === b) continue;
					if (
						(a[0] === b[0] && a[1] + 1 === b[1]) ||
						(a[0] === b[0] && a[1] - 1 === b[1]) ||
						(a[0] + 1 === b[0] && a[1] === b[1]) ||
						(a[0] - 1 === b[0] && a[1] === b[1])
					) {
						neighbors.push([b, 1]);
						continue;
					}
					const weight = weights.get(JSON.stringify([a, b]));
					if (weight !== undefined) {
						neighbors.push([b, weight]);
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
					heuristic([i, j]) { return Math.abs(end[0]) - i + Math.abs(end[1] - j); },
					neighbors(location) { return neighborMap.get(JSON.stringify(location)); },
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

	const rooms = parse(input);
	setInitialCosts(rooms);
	for (let i = 0; i < 9; i += 1) {
		setNextCosts(rooms);
	}
	const finalSize = rooms.T.mundane.length ** 10;
	const minStepCount = Object.entries(rooms.T.weights.at(-1))
		.filter(([key, _cost]) => {
			const [start, end] = JSON.parse(key);
			return start[1] === 0 && end[1] === finalSize - 1
		})
		.map(([_key, cost]) => cost)
		.reduce((min, x) => min < x ? min : x, Infinity);
	
	return minStepCount;
})(document.body.innerText.trim());
