(function (input) {
	const ids = input.split("\n").slice(0, -1).map(Number);
	const groups = Object.groupBy(ids, id => id);
	const counts = Object.entries(groups).map(([id, ids]) => [id, ids.length]);
	const sorted = counts.sort((a, b) => a[1] - b[1]).map(([id, count]) => id);
	const product = arr => arr.reduce((p, x) => p * x, 1);
	return {
		part1: product(sorted.slice(-3)),
		part2: product(sorted.slice(0, 3)),
	};
})(document.body.innerText.trim())
